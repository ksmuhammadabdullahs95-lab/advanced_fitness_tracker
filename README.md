# Advanced Fitness Tracker API

A secure, robust backend API for a personal fitness tracker.  
Implements:

- `POST /api/workouts` — add workout (auth required)
- `GET /api/workouts` — list all workouts
- `PUT /api/workouts/:id` — update workout (auth required)
- `DELETE /api/workouts/:id` — delete workout (auth required)

Data persists to `data/workouts.json`.

---

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` using `.env.example`:

```bash
cp .env.example .env
```

3. Run locally:

```bash
npm start
# or for dev hot-reload:
npm run dev
```

Server runs on `http://localhost:3000` by default.

---

## Authentication

Mutating routes (`POST`, `PUT`, `DELETE`) require auth. Choose either:

### Option A: Simple API key
Send headers:

- `x-api-key: <API_KEY from .env>`
- `x-user-id: <your user id>`
- Optional admin flag for delete:
  - `x-admin: true`

Example:

```bash
curl -X POST http://localhost:3000/api/workouts \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_simple_api_key_here" \
  -H "x-user-id: user123" \
  -d '{"date":"2025-11-26","exercise":"Run","duration":30,"caloriesBurned":250}'
```

### Option B: JWT Bearer token
Send header:

- `Authorization: Bearer <token>`

Token should be signed with `JWT_SECRET` and include **either**
`sub` or `userId` and optional `isAdmin`.

Payload example:

```json
{
  "sub": "user123",
  "isAdmin": false
}
```

---

## Endpoint Details

### `POST /api/workouts`
Body:

```json
{
  "date": "YYYY-MM-DD", 
  "exercise": "Running",
  "duration": 45,
  "caloriesBurned": 400,
  "notes": "optional"
}
```

Rules:
- `date`, `exercise`, and `duration` required.
- Generates a unique `id`.
- Rejects duplicates for **same user + same exercise + same date**.
- Persists to `data/workouts.json`.

### `GET /api/workouts`
Returns JSON array of all workouts.
If file is missing/corrupt, returns `[]`.

### `PUT /api/workouts/:id`
Allowed fields to update:
- `duration`
- `caloriesBurned`
- `notes`
- `exercise`

Rules:
- Only the owner can update.
- `id` and `date` remain unchanged.
- If `exercise` changes, duplicate rule is re-checked.

### `DELETE /api/workouts/:id`
Rules:
- Owner or admin can delete.
- Returns success message.

---

## Deployment (Render)

- Ensure `package.json` includes `"start": "node server.js"`.
- Use `process.env.PORT` (already done).
- Set env vars in Render dashboard:
  - `API_KEY`
  - `JWT_SECRET`
  - `ALLOWED_ORIGINS` (optional, `*` by default)
- Deploy as a Web Service from your GitHub repo.

---

## Files Included

- `server.js`
- `routes/workouts.js`
- `middlewares/auth.js`
- `middlewares/error.js`
- `data/workouts.json`
- `package.json`
- `.env.example`
- `README.md`

## API URL:

https://dashboard.render.com/web/srv-d4jda4gdl3ps73edaqj0/deploys/dep-d4jda4odl3ps73edaqu0
