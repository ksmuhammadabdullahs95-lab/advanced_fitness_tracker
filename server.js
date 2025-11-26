const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const workoutsRouter = require("./routes/workouts");
const errorHandler = require("./middlewares/error");

dotenv.config();

const app = express();
app.use(express.json());

const allowedOrigins = process.env.ALLOWED_ORIGINS || "*";
app.use(cors({
  origin: allowedOrigins === "*" ? "*" : allowedOrigins.split(",").map(s => s.trim()),
  credentials: true
}));

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "Advanced Fitness Tracker API" });
});

app.use("/api/workouts", workoutsRouter);

// 404
app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

// error handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
