const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const auth = require("../middlewares/auth");

const router = express.Router();
const DATA_FILE = path.join(__dirname, "..", "data", "workouts.json");

async function readWorkouts() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const data = JSON.parse(raw || "[]");
    if (!Array.isArray(data)) return [];
    return data;
  } catch (err) {
    // Missing or corrupted file => return empty list
    return [];
  }
}

async function writeWorkouts(workouts) {
  await fs.writeFile(DATA_FILE, JSON.stringify(workouts, null, 2));
}

/**
 * GET /api/workouts
 * Returns all workouts as a JSON array.
 * Public endpoint (no auth required).
 */
router.get("/", async (req, res, next) => {
  try {
    const workouts = await readWorkouts();
    res.json(workouts);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/workouts
 * Auth required.
 * Body: { date, exercise, duration, caloriesBurned, notes? }
 */
router.post("/", auth, async (req, res, next) => {
  try {
    const { date, exercise, duration, caloriesBurned, notes } = req.body || {};

    if (!date || !exercise || duration === undefined) {
      return res.status(400).json({
        error: "date, exercise, and duration are required."
      });
    }

    const workouts = await readWorkouts();

    // Duplicate check for same user + same exercise + same date
    const dup = workouts.find(
      (w) =>
        w.userId === req.user.id &&
        String(w.exercise).toLowerCase() === String(exercise).toLowerCase() &&
        String(w.date) === String(date)
    );
    if (dup) {
      return res.status(409).json({
        error: "Duplicate workout: same exercise and date for this user."
      });
    }

    const newWorkout = {
      id: uuidv4(),
      userId: req.user.id,
      date,
      exercise,
      duration: Number(duration),
      caloriesBurned: caloriesBurned !== undefined ? Number(caloriesBurned) : undefined,
      notes: notes || ""
    };

    workouts.push(newWorkout);
    await writeWorkouts(workouts);

    res.status(201).json(newWorkout);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/workouts/:id
 * Auth required. Only owner can update.
 * Body can include: duration, caloriesBurned, notes, or exercise.
 * Keeps id and date unchanged.
 */
router.put("/:id", auth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { duration, caloriesBurned, notes, exercise } = req.body || {};

    const workouts = await readWorkouts();
    const idx = workouts.findIndex((w) => w.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: "Workout not found." });
    }

    const workout = workouts[idx];
    if (workout.userId !== req.user.id) {
      return res.status(403).json({ error: "Forbidden: not your workout." });
    }

    // If exercise is being changed, re-check duplicates with same date
    if (exercise && String(exercise).toLowerCase() !== String(workout.exercise).toLowerCase()) {
      const dup = workouts.find(
        (w) =>
          w.id !== id &&
          w.userId === req.user.id &&
          String(w.exercise).toLowerCase() === String(exercise).toLowerCase() &&
          String(w.date) === String(workout.date)
      );
      if (dup) {
        return res.status(409).json({
          error: "Duplicate workout would be created with same exercise and date."
        });
      }
      workout.exercise = exercise;
    }

    if (duration !== undefined) workout.duration = Number(duration);
    if (caloriesBurned !== undefined) workout.caloriesBurned = Number(caloriesBurned);
    if (notes !== undefined) workout.notes = notes;

    workouts[idx] = workout;
    await writeWorkouts(workouts);

    res.json(workout);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/workouts/:id
 * Auth required. Owner or admin can delete.
 */
router.delete("/:id", auth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const workouts = await readWorkouts();
    const idx = workouts.findIndex((w) => w.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: "Workout not found." });
    }

    const workout = workouts[idx];
    if (workout.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: "Forbidden: not allowed to delete this workout." });
    }

    workouts.splice(idx, 1);
    await writeWorkouts(workouts);

    res.json({ message: "Workout deleted successfully." });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
