# Cognitive Training — Backend API

Node.js + Express + PostgreSQL + Prisma  
All responses are JSON. All protected routes require `Authorization: Bearer <token>`.

---

## Setup

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL and JWT_SECRET
npx prisma migrate dev      # run migrations
npx prisma generate         # generate Prisma client
npm run dev                 # start dev server (hot reload)
```

---

## API Reference

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/signup` | ❌ | Register a new user |
| POST | `/auth/login` | ❌ | Login, returns JWT |

**POST /auth/signup**
```json
// Request
{ "name": "Raj Kumar", "email": "raj@example.com", "password": "min8chars" }

// Response 201
{ "user": { "id": "...", "name": "Raj Kumar", "email": "..." }, "token": "<jwt>" }
```

**POST /auth/login**
```json
// Request
{ "email": "raj@example.com", "password": "min8chars" }

// Response 200
{ "user": { "id": "...", "name": "Raj Kumar", "email": "..." }, "token": "<jwt>" }
```

---

### Users

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users/profile` | ✅ | Get profile + onboarding data |
| PUT | `/users/profile` | ✅ | Save / update onboarding data |

**PUT /users/profile**
```json
// Request (all fields optional)
{
  "age": 68,
  "sex": "Female",
  "medicalConditions": "Diabetes, Hypertension",
  "lifestyle": "Retired, daily walks"
}
```

---

### Games

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/games/session` | ✅ | Save a completed game session |
| GET | `/games/scores` | ✅ | Best + last score per game |
| GET | `/games/sessions?limit=20` | ✅ | Recent session history |

**POST /games/session**
```json
// Request
{
  "gameId": "path_finder",       // see Game IDs below
  "level": "Easy",               // "Easy" | "Medium" | "Hard" | "Expert"
  "score": 480,
  "accuracy": 0.85,              // optional, 0.0–1.0
  "durationMs": 45000,           // optional, ms
  "metadata": {                  // optional, game-specific
    "movesUsed": 7,
    "obstaclesAvoided": 3
  }
}
// Response 201 — the saved session object
```

**Game IDs:**
```
market_rush | speedy_current | blink_trail | emotion_meadow
sound_forest | path_finder | dual_task_flow
```

---

### Assessment

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/assessment/submit` | ✅ | Submit questionnaire answers |
| GET | `/assessment/history` | ✅ | Past assessment results |

**POST /assessment/submit**
```json
// Request — 5 domains, each with 5 questions (ADL has up to 6)
// answer: 0=Never, 1=Rarely, 2=Sometimes, 3=Often, 4=Always
{
  "attention": [
    { "questionNo": 1, "answer": 2 },
    { "questionNo": 2, "answer": 3 },
    { "questionNo": 3, "answer": 1 },
    { "questionNo": 4, "answer": 2 },
    { "questionNo": 5, "answer": 0 }
  ],
  "short_term_memory": [ ... ],
  "long_term_memory":  [ ... ],
  "processing_speed":  [ ... ],
  "activities_of_daily_living": [ ... ]
}

// Response 201
{
  "id": "...",
  "attentionScore": 8,
  "shortTermMemScore": 12,
  "longTermMemScore": 6,
  "processingSpeedScore": 9,
  "adlScore": 10,
  "totalScore": 45,
  "severity": "Moderate",   // "Normal" | "Mild" | "Moderate" | "Severe"
  "responses": [ ... ]
}
```

---

### Progress

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/progress/summary` | ✅ | Weekly trends + latest assessment |

**GET /progress/summary**
```json
// Response
{
  "trend": [
    {
      "week": "2026-W10",
      "attention": 72,
      "memory": 85,
      "processingSpeed": 60,
      "planning": 90,
      "dualTask": null
    }
  ],
  "latestAssessment": {
    "severity": "Mild",
    "totalScore": 63,
    ...
  },
  "totalSessions": 24,
  "scores": [ ... ]
}
```

---

### Health Check

**GET /health** → `{ "status": "ok", "timestamp": "..." }`

---

## Error Format

All errors follow this shape:
```json
{ "error": "Human readable message" }

// Validation errors (400):
{
  "error": "Validation failed",
  "details": [{ "field": "email", "message": "Invalid email" }]
}
```

**HTTP status codes used:** 200, 201, 400, 401, 404, 409, 429, 500
