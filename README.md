# Mentora

**Mentora** is a full-stack career planning and skill-gap coaching web application. Upload your PDF resume, compare it directly against job descriptions with deterministic scoring, benchmark your knowledge with server-graded quizzes, and track a personalized multi-phase study roadmap.

## Live Demo

- **Web App:** `<LIVE_URL>`
- **Demo Account:** `<DEMO_EMAIL>` / `<DEMO_PASSWORD>`

> [!NOTE]
> The API server may sleep on free-tier hosting after inactivity. The client displays a non-blocking *"Waking up the server…"* notice if the first request takes longer than 8 seconds.

---

## Key Features

- **Job Fit Analyzer:** Paste any real job description (`200–8,000` chars) to run a deterministic skill/alias overlap check against your resume and profile, inspect weighted missing requirements, and receive AI rephrasing suggestions grounded strictly in your existing experience (stores last 10 checks).
- **PDF Resume Analysis:** Upload a PDF resume (up to 5 MB and 5 pages) parsed server-side with `pdf-parse`, stored privately in Firebase Storage (short-lived 7-day signed URLs), and analyzed for proficiency levels and ranked skill gaps.
- **Adaptive Skill Quizzes:** Multiple-choice assessments calibrated to your target role and previous score, stored and graded strictly on the server via `quizSessions`, with collapsible per-question review.
- **Phased Study Roadmaps:** Multi-phase roadmaps tailored to your quiz results and skill gaps with optimistic task checkboxes and completion tracking.
- **Daily Tasks & Activity Streak:** Focused daily study tasks pulled from your active roadmap phases, with a 12-week UTC activity calendar and streak calculation.
- **Job & Learning Recommendations:** Real job listings from the Adzuna API matched against your skills (cached 6h) and curated tutorial videos via YouTube Data API v3 (cached 24h).

---

## Architecture

```mermaid
flowchart LR
  Client["React 18 Client (Vite + Tailwind)"] -->|Firebase ID Token + JSON| API["Express 4 API (server/)"]
  Client -->|Sign In / Sign Up| Auth["Firebase Authentication"]
  API -->|Verify JWT & Admin Reads/Writes| Auth
  API --> Firestore["Cloud Firestore"]
  API --> Storage["Firebase Cloud Storage (Private PDFs)"]
  API -->|Prompts & JSON Enrichment| Groq["Groq API (Llama 3.3 70B)"]
  API -->|Role Search| Adzuna["Adzuna Jobs API"]
  API -->|Learning Videos| YouTube["YouTube Data API v3"]
```

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS 3, React Router 6, Lucide React, React Hot Toast, Axios, Three.js (lazy-loaded hero & journey canvas), Firebase Auth SDK
- **Backend:** Node.js (ESM), Express 4, `firebase-admin` (Firestore + Storage + Auth), Groq API via `openai` SDK (`llama-3.3-70b-versatile`), `zod`, `pino` & `pino-http`, `helmet`, `express-rate-limit`, `multer`, `pdf-parse`
- **Testing & CI:** Node built-in test runner (`node --test`), GitHub Actions CI (server tests, client build, non-blocking `npm audit`)

---

## Environment Variables

Configure environment files locally using [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example). Never commit `.env` or Firebase service account keys.

### Server (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Express port (defaults to `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `LOG_LEVEL` | No | Pino log level (`debug` in dev, `info` in prod by default) |
| `CLIENT_URL` | Prod: Yes | Comma-separated CORS origin allowlist (required when `NODE_ENV=production`) |
| `FIREBASE_SERVICE_ACCOUNT` | Yes* | Inline Firebase Admin service account JSON string |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Yes* | Path to local `serviceAccountKey.json` fallback |
| `FIREBASE_STORAGE_BUCKET` | Yes | Firebase Storage bucket identifier |
| `GROQ_API_KEY` | Yes | Groq API key for Llama 3.3 70B |
| `ADZUNA_APP_ID` | Optional | Adzuna application ID (falls back to AI listings when omitted) |
| `ADZUNA_APP_KEY` | Optional | Adzuna application key |
| `ADZUNA_COUNTRY` | Optional | Adzuna country code (default `in`) |
| `YOUTUBE_API_KEY` | Optional | YouTube Data API v3 key (falls back to search links when omitted) |

### Client (`client/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Yes | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Yes | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase app ID |
| `VITE_API_URL` | Yes | Base URL for the Express API (e.g. `http://localhost:5000/api`) |

---

## Rate Limits

All API endpoints are protected by a global rate limiter (`100` requests per `15` minutes per IP). AI-powered endpoints use separate per-user/per-route buckets with `skipFailedRequests: true` so 4xx/5xx responses never consume quota; limits are multiplied by `5x` outside production:

| Endpoint | Production Limit (per 10 min) | Development Limit (per 10 min) |
| --- | --- | --- |
| `GET /api/quiz/questions` | 20 | 100 |
| `POST /api/quiz/submit` | 20 | 100 |
| `POST /api/jobfit/analyze` | 10 | 50 |
| `POST /api/roadmap/generate` | 8 | 40 |
| `POST /api/progress/generate` | 8 | 40 |
| `POST /api/resume/analyze` | 8 | 40 |
| `POST /api/resume/upload` | 8 | 40 |

---

## How Matching & Scoring Work

- **Job Fit (`POST /api/jobfit/analyze`):**
  1. Extracts canonical tech and role keywords from the job description using word-boundary alias normalization (for example `node` → `Node.js`, `js` → `JavaScript`, `postgres` → `PostgreSQL`, `k8s` → `Kubernetes`).
  2. Assigns each requirement a weight of `min(3, mentions)` so repeated requirements matter more without letting repetition skew the scale.
  3. Computes `matchScore = round((matchedWeight / totalWeight) * 100)` (`0–100`; `0` if zero catalog skills are found).
  4. Sends the deterministic overlap and your resume text to Groq for grounded summary, strengths, and bullet rephrasing advice. If AI is unavailable, HTTP `200` is still returned with `aiUnavailable: true` and the deterministic breakdown intact.
- **Job Recommendations (`GET /api/jobs/recommendations`):**
  Scores each listing against your combined profile + resume skills (`matchScore = min(98, round(45 + overlapRatio * 45 + min(matchedCount, 4) * 2))`, defaulting to `50` when no user skills are saved).
- **Dashboard Career Readiness:**
  Shows `40%` latest quiz score + `40%` roadmap task completion + `20%` setup completeness (`profile + resume`) as an honest summary of your workspace activity, not a prediction of hiring outcomes.

---

## Design Decisions

- **Server-Side Quiz Grading:** Quiz questions generated for an attempt are saved in `quizSessions` without exposing `correctAnswer` to the client; `POST /api/quiz/submit` grades answers strictly on the server by question ID.
- **No Fake Data Fallbacks:** If AI generation fails on roadmap or daily tasks, the backend returns a clearly labeled preview (`isFallback: true`) without writing sample data into Firestore. When Groq fails on Job Fit enrichment, only the deterministic keyword analysis is returned (`aiUnavailable: true`).
- **Response Caching:** Adzuna job results are cached in Firestore for `6 hours` per user/role, and YouTube learning picks for `24 hours` with HTML entity decoding.
- **Strict Validation & Zero Client DB Exposure:** Critical write routes validate bodies and query params with `zod`, returning structured `{ error, details }` 400 responses. Logs use `pino` / `pino-http` with request IDs (`X-Request-Id`) and field redaction for tokens, resume text, and job descriptions. Client Firestore/Storage rules deny all direct access.

---

## Running Locally & Testing

### 1. Install and Run Server
```bash
cd server
npm install
# Copy .env.example -> .env and fill credentials + serviceAccountKey.json
npm run dev
```

### 2. Install and Run Client
```bash
cd client
npm install
# Copy .env.example -> .env and fill Firebase Web config + VITE_API_URL
npm run dev
```

### 3. Run Tests & Production Build
```bash
# Server unit tests (Node test runner)
cd server
npm test

# Client production build check
cd client
npm run build
```

### 4. Deploying Firebase Security Rules
Because all Firestore and Cloud Storage operations are executed through `firebase-admin` on the Express server, [firestore.rules](firestore.rules) and [storage.rules](storage.rules) deny all direct client reads and writes:

```bash
firebase deploy --only firestore:rules,storage
```

---

## Screenshots

| Landing Hero (`1440px`) | 3D Scroll Journey (`1440px`) |
| --- | --- |
| ![Landing Hero](docs/screenshots/landing.png) | ![Scroll Journey](docs/screenshots/scroll-journey.png) |

> **TODO:** Add authenticated `1440px` screenshots once signed into `<DEMO_EMAIL>`:
> - `docs/screenshots/dashboard.png` (`/dashboard` — ReadinessRing, SkillRadar, 12-week activity calendar, Check a job card)
> - `docs/screenshots/quiz-results.png` (`/quiz` — ReadinessRing score card and collapsible answer review)
> - `docs/screenshots/roadmap.png` (`/roadmap` — Overall completion bar, phase stepper, and task list)
> - `docs/screenshots/job-fit.png` (`/job-fit` — Job fit score ring, matched/missing chips, and grounded resume suggestions)
