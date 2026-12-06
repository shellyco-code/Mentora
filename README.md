# Mentora

A career planning and skill-gap web app built with React, Vite, Express, Firebase, and Groq (`llama-3.3-70b-versatile`). Upload a PDF resume, check how well it fits a specific job description before applying, benchmark your knowledge with server-graded quizzes, and track a multi-phase study roadmap.

- **Live App:** https://mentora-liard-omega.vercel.app
- **Demo Account:** `<DEMO_EMAIL_PENDING>` / `<DEMO_PASSWORD_PENDING>` *(Create a dedicated Firebase Email/Password account with a sample profile and uploaded PDF resume before sharing publicly.)*

> [!NOTE]
> Free-tier API hosting sleeps after inactivity. The client displays a non-blocking *"Waking up the server…"* toast if the first request takes longer than 8 seconds and clears it once the server responds.

---

## Why I built it

When preparing for software and cloud engineering roles, it is hard to tell which gaps in a job posting actually matter relative to what you already have on your resume. Most AI career tools either wrap a generic chat prompt or invent impressive-sounding bullet points you never did. I built Mentora so the scoring and skill-gap extraction stay deterministic in plain code, quizzes are graded on the server instead of trusting the browser, and any AI writing advice is restricted to rephrasing experience you actually wrote down.

---

## Features

- **Job Fit Analyzer (`/job-fit`):** Paste a job description (`200–8,000` characters) to run deterministic keyword and alias matching against your uploaded resume text and saved skills, rank missing requirements by frequency, and get AI bullet-rephrasing advice strictly from existing experience (saves last 10 checks in Firestore).
- **PDF Resume Analysis (`/resume`):** Upload a PDF (up to 5 MB and 5 pages, parsed with `pdf-parse`, stored privately in Firebase Storage with 7-day signed URLs) for skill extraction, proficiency bars, and importance-ranked gaps.
- **Server-Graded Quizzes (`/quiz`):** Multiple-choice quizzes tailored to your target role and previous score (`beginner` / `intermediate` / `advanced`). `correctAnswer` is withheld from the client; grading runs server-side against `quizSessions` by question ID, with collapsible answer review afterward.
- **Phased Roadmaps & Daily Tasks (`/roadmap`, `/progress`):** Multi-phase study roadmaps with optimistic task toggles, daily task checklists drawn from active phases, and a 12-week UTC activity calendar and streak.
- **Job & Learning Recommendations (`/jobs`):** Listings from the Adzuna API scored deterministically against your skills (cached 6h) and YouTube Data API v3 course picks (cached 24h, HTML entities decoded).

---

## Architecture

```mermaid
flowchart LR
  Client["React 18 Client (Vite + Tailwind)"] -->|Firebase ID Token + JSON| API["Express 4 API (server/)"]
  Client -->|Email/Password & Google Auth| Auth["Firebase Authentication"]
  API -->|Verify JWT & Admin Access| Auth
  API --> Firestore["Cloud Firestore"]
  API --> Storage["Firebase Cloud Storage (Private PDFs)"]
  API -->|JSON Prompts & Enrichment| Groq["Groq API (llama-3.3-70b-versatile)"]
  API -->|Role Search| Adzuna["Adzuna Jobs API"]
  API -->|Tutorial Search| YouTube["YouTube Data API v3"]
```

---

## Tech Stack

- **Frontend:** React 18, Vite 5, Tailwind CSS 3, React Router 6, Lucide React, React Hot Toast, Axios, Three.js (lazy-loaded hero wave and 3D scroll journey), Firebase Auth SDK
- **Backend:** Node.js (ESM, `>=18`), Express 4, `firebase-admin` (Auth, Firestore, Storage), Groq API via the `openai` SDK (`llama-3.3-70b-versatile`), `zod`, `pino` + `pino-http`, `helmet`, `express-rate-limit`, `multer`, `pdf-parse`
- **Testing & CI:** Node built-in test runner (`node --test` for helpers, Zod schemas, and mocked-Firebase/Groq Express routes) and GitHub Actions (`.github/workflows/ci.yml`)

---

## Screenshots

These screenshots are present in [`docs/screenshots/`](docs/screenshots):

| Landing Hero (`1440px`) | 3D Scroll Journey (`1440px`) |
| --- | --- |
| ![Landing Hero](docs/screenshots/landing.png) | ![Scroll Journey](docs/screenshots/scroll-journey.png) |

Authenticated workspace screenshots (`docs/screenshots/dashboard.png`, `docs/screenshots/quiz-results.png`, `docs/screenshots/roadmap.png`, and `docs/screenshots/job-fit.png`) still need to be captured while signed in to the deployed app.

---

## How Matching & Scoring Work

- **Job Fit (`POST /api/jobfit/analyze`):**
  1. [`extractJobKeywords`](server/utils/jobFitHelpers.js) scans the job description against a curated skill catalog with word-boundary alias normalization (for example `node` → `Node.js`, `js` → `JavaScript`, `postgres` → `PostgreSQL`, `k8s` → `Kubernetes`).
  2. Each recognized skill receives weight `min(3, mentionCount)` so repeated requirements matter more without letting keyword stuffing break the scale.
  3. `matchScore = round((matchedWeight / totalWeight) * 100)` (`0–100`, or `0` when no catalog skills match).
  4. Groq enriches the result with a summary, grounded strengths, and bullet rephrasing advice. If Groq fails or times out, the endpoint still returns HTTP `200` with `aiUnavailable: true` and the deterministic breakdown.
- **Job Recommendations (`GET /api/jobs/recommendations`):**
  Computes `matchScore = min(98, round(45 + overlapRatio * 45 + min(matchedCount, 4) * 2))` from your skills appearing in the listing (`50` baseline if no skills are saved).
- **Dashboard Career Readiness:**
  Weighted summary of your own activity (`40%` latest quiz score + `40%` roadmap task completion + `20%` profile/resume setup), explicitly framed as a progress tracker rather than a hiring prediction.

---

## Rate Limits

Global requests are limited to `100` per `15` minutes per IP. AI endpoints use separate per-user, per-route limiters in [`server/server.js`](server/server.js) with `skipFailedRequests: true` (multiplied by `5x` outside production):

| Endpoint | Production Limit (per 10 min) | Dev Limit (per 10 min) |
| --- | --- | --- |
| `GET /api/quiz/questions` | 20 | 100 |
| `POST /api/quiz/submit` | 20 | 100 |
| `POST /api/jobfit/analyze` | 10 | 50 |
| `POST /api/roadmap/generate` | 8 | 40 |
| `POST /api/progress/generate` | 8 | 40 |
| `POST /api/resume/analyze` | 8 | 40 |
| `POST /api/resume/upload` | 8 | 40 |

---

## Environment Variables

Configure local copies from [`server/.env.example`](server/.env.example) and [`client/.env.example`](client/.env.example).

### Server (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Express port (defaults to `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `LOG_LEVEL` | No | Pino log level (`debug` in dev, `info` in prod by default) |
| `CLIENT_URL` | Prod: Yes | Comma-separated CORS allowlist (required when `NODE_ENV=production`) |
| `FIREBASE_SERVICE_ACCOUNT` | Yes* | Inline Firebase Admin service account JSON |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Yes* | Local path fallback (`./serviceAccountKey.json`) |
| `FIREBASE_STORAGE_BUCKET` | Yes | Firebase Storage bucket name |
| `GROQ_API_KEY` | Yes | Groq API key for `llama-3.3-70b-versatile` |
| `ADZUNA_APP_ID` | Optional | Adzuna application ID (AI fallback when omitted) |
| `ADZUNA_APP_KEY` | Optional | Adzuna application key |
| `ADZUNA_COUNTRY` | Optional | Adzuna country code (default `in`) |
| `YOUTUBE_API_KEY` | Optional | YouTube Data API v3 key (search-link fallback when omitted) |

### Client (`client/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Yes | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Yes | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase app ID |
| `VITE_API_URL` | Yes | Express API base URL (e.g. `http://localhost:5000/api`) |

---

## Running Locally & Testing

```bash
# 1. Server
cd server
npm install
npm run dev

# 2. Client (in a second terminal)
cd client
npm install
npm run dev

# 3. Tests and production build check
cd server && npm test
cd client && npm run build
```

### Deploying Firebase Security Rules

Because all database and storage reads/writes run on the backend via `firebase-admin`, [`firestore.rules`](firestore.rules) and [`storage.rules`](storage.rules) deny all direct client access:

```bash
firebase deploy --only firestore:rules,storage
```

---

## Design Decisions

- **Server-side quiz grading:** Questions generated in `GET /api/quiz/questions` are stored in `quizSessions` without sending `correctAnswer` to the client; `POST /api/quiz/submit` verifies session ownership and grades strictly on the server.
- **No fabricated data fallbacks:** If Groq is unavailable during roadmap or daily-task generation, endpoints return an unsaved preview (`isFallback: true`) instead of saving placeholder plans into Firestore.
- **Schema validation & log redaction:** Write routes validate bodies and query params with `zod` (`{ error, details }` 400 responses). HTTP and app logs use `pino` / `pino-http` with request IDs (`X-Request-Id`) and redaction for authorization headers, tokens, resume text, and full job descriptions.

---

## Limitations and Roadmap

- **Free-tier cold starts and in-memory rate limits:** Render free-tier instances sleep on idle, and `express-rate-limit` keeps counters in process memory (resets on restart; single-instance only). Next: move rate-limit counters to Redis if scaling past one instance.
- **Fixed English skill catalog in Job Fit:** `SKILL_CATALOG` in [`server/utils/jobFitHelpers.js`](server/utils/jobFitHelpers.js) covers ~50 software, cloud, and data terms. Non-English job descriptions or non-tech roles will score low or `0`. Next: support role-selectable skill taxonomies.
- **Fallback behavior when external keys are omitted:** Missing Adzuna or YouTube keys fall back to Groq job suggestions or search links rather than failing the dashboard.
- **Mocked route tests instead of live Firebase integration tests:** `server/tests/` exercises pure helpers, Zod schemas, and real Express routes against in-memory mocked Firestore/Auth/Groq. Next: run end-to-end tests against Firebase Emulators and Playwright in CI.

---

## License

[MIT](LICENSE)
