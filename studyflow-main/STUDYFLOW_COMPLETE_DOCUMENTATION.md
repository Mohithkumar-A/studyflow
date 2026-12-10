# StudyFlow — Complete Project Documentation & Technical Reference

> **Project Name:** StudyFlow (Academic Command Center)  
> **Target Portal:** PSG Tech eCampus (`https://ecampus.psgtech.ac.in`)  
> **Components:** `studyflow-client` (React 18 + Vite SPA) & `studyflow-server` (Node.js + Express + MongoDB API)

---

## 1. Executive Summary

**StudyFlow** is a full-stack student productivity and academic command center tailored for PSG Tech students. It combines personal productivity tracking (tasks, habits, study hours, distractions, exam countdowns, motivation notes, and procrastination detection) with automated scraping of the PSG Tech eCampus ASP.NET portal (timetable, CA marks, enrolled subjects, CA test timetable, and past semester results).

### Completion Snapshot

| Layer | Estimated Completion | Summary |
| :--- | :---: | :--- |
| **Backend (`studyflow-server`)** | **~80%** | Express API, JWT auth, 14 Mongoose models, 13 route modules, AES-256-GCM credential encryption, 4-hour `node-cron` sync, and 5 active Cheerio scrapers are implemented. SWOT (`501`), `/api/grades/cgpa/current` (`501`), attendance scraping, ML grade prediction, and forgot-password are stubbed or missing. |
| **Frontend (`studyflow-client`)** | **~70%** | Auth, Layout, Dashboard (9 widgets), Tasks, Habits, Timetable, Distractions, Exams, Productivity, Portal, and Past Results have full UIs. However, 3 pages (`GradesPage`, `AnalyticsPage`, `SwotPage`) are "coming soon" placeholders, and `QuotesPage` is built but unrouted. |
| **Full-Stack Integration** | **~30%** | Only **Auth**, **eCampus Portal**, and **Past Results** persist to/from MongoDB. Personal tracking modules (Tasks, Habits, Grades, Distractions, Manual Exams, Notes, Productivity, Study Hours) currently read/write browser `localStorage` only. |

---

## 2. Repository Structure

```text
studyflow-main/
├── STUDYFLOW_PROJECT_ANALYSIS.md        # Concise project status & setup summary
├── STUDYFLOW_COMPLETE_DOCUMENTATION.md  # Full technical reference (this file)
├── archives/                            # Older zip backups & snapshots
│   ├── studyflow-3bugfix.zip
│   ├── studyflow-bugfix-complete.zip
│   ├── studyflow-complete.zip
│   ├── studyflow-server.zip
│   └── studyflow-bugfix-complete/       # Extracted snapshot
│
├── studyflow-client/                    # Frontend: React 18 + Vite + Tailwind CSS
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx                      # Router, lazy-loaded pages, providers
│       ├── main.jsx
│       ├── index.css
│       ├── components/
│       │   ├── analytics/               # AnalyticsPage (placeholder) + 6 chart/alert components
│       │   ├── auth/                    # LoginPage, SignupPage, ProtectedRoute
│       │   ├── dashboard/               # DashboardPage + 9 dashboard widgets
│       │   ├── distraction/             # DistractionPage
│       │   ├── exam/                    # ExamPage
│       │   ├── grades/                  # GradesPage (placeholder) + 6 grade/CGPA components
│       │   ├── habits/                  # HabitsPage, HabitCard, HabitHeatmap, HabitModal, StreakIndicator
│       │   ├── layout/                  # AppLayout, Sidebar, Topbar
│       │   ├── portal/                  # PortalPage, PortalConnectForm, PortalDataViewer, SyncHistoryLog
│       │   ├── productivity/            # ProductivityPage, StudyHoursChart
│       │   ├── quotes/                  # QuotesPage (unrouted)
│       │   ├── results/                 # ResultsPage
│       │   ├── swot/                    # SwotPage (placeholder)
│       │   ├── tasks/                   # TasksPage, TaskModal, TaskTable
│       │   ├── timetable/               # TimetablePage, TimetableGrid, PortalTimetableView, SessionModal
│       │   └── ui/                      # Badge, Button, Card, EmptyState, Input, Modal, MotivationPopup, ProgressRing, Skeleton
│       ├── context/                     # AuthContext, DataContext, NotifContext, ThemeContext
│       ├── data/                        # quotes.json (64 motivational quotes)
│       ├── hooks/                       # 9 custom React hooks
│       ├── services/                    # api.js (Axios), authService.js, portalService.js
│       └── utils/                       # cgpaCalc, dateUtils, gradeCalc, procrastDetector, productivityCalc, swotEngine
│
└── studyflow-server/                    # Backend: Node.js + Express + MongoDB
    ├── .env / .env.example
    ├── 2                                # Accidental redirected stdout log file
    ├── package.json
    ├── server.js                        # Express app, middleware, routes, cron, demo seed
    ├── config/
    │   ├── constants.js                 # GRADE_SCALE, MARK_MAXES, ECAMPUS_URLS
    │   └── db.js                        # Mongoose connection
    ├── logs/                            # combined.log, error.log, scraper.log
    ├── middleware/
    │   ├── auth.js                      # JWT Bearer verification (sets req.userId)
    │   ├── errorHandler.js              # Global Express error handler
    │   └── validate.js                  # express-validator result checker
    ├── models/                          # 14 Mongoose schemas
    ├── routes/                          # 13 Express route files
    ├── scheduler/
    │   └── cron.js                      # 4-hour background scrape job
    ├── scraper/
    │   ├── index.js                     # Parallel scrape orchestrator + DB sync
    │   ├── portalAuth.js                # ASP.NET __RequestVerificationToken login + CookieJar
    │   ├── scrapeAttendance.js          # Disabled (returns [])
    │   ├── scrapeExamTimetable.js       # CA test timetable parser
    │   ├── scrapeMarks.js               # CA marks parser
    │   ├── scrapeResults.js             # Past semester results parser
    │   ├── scrapeSubjects.js            # Course plan / subjects parser
    │   └── scrapeTimetable.js           # Timetable & studentInfo parser
    └── utils/
        ├── cgpaCalc.js                  # calculateCGPA, predictCGPA, minimumRequired
        ├── encrypt.js                   # AES-256-GCM encrypt/decrypt
        ├── gradeCalc.js                 # calculateDerived, getGrade
        ├── gradePrediction.js           # Empty placeholder ({})
        └── logger.js                    # Winston logger
```

---

## 3. Tech Stack & Dependencies

### Frontend (`studyflow-client/package.json`)
- **Core:** `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `react-router-dom` (`^6.28.0`), `vite` (`^6.0.5`), `@vitejs/plugin-react` (`^4.3.4`)
- **Styling & UI:** `tailwindcss` (`^3.4.17`), `autoprefixer` (`^10.4.20`), `postcss` (`^8.4.49`), `@headlessui/react` (`^2.2.0`), `@heroicons/react` (`^2.2.0`), `framer-motion` (`^11.15.0`), `react-hot-toast` (`^2.4.1`)
- **Data & Charts:** `axios` (`^1.7.9`), `chart.js` (`^4.4.7`), `react-chartjs-2` (`^5.2.0`), `date-fns` (`^3.6.0`)

### Backend (`studyflow-server/package.json`)
- **Core:** `express` (`^4.18.2`), `mongoose` (`^8.0.3`), `dotenv` (`^16.3.1`)
- **Security & Auth:** `helmet` (`^7.1.0`), `cors` (`^2.8.5`), `express-rate-limit` (`^7.1.5`), `express-validator` (`^7.0.1`), `bcryptjs` (`^2.4.3`), `jsonwebtoken` (`^9.0.2`)
- **Scraping & Scheduling:** `axios` (`^1.6.0`), `axios-cookiejar-support` (`^6.0.5`), `tough-cookie` (`^4.1.3`), `cheerio` (`^1.0.0`), `node-cron` (`^3.0.3`)
- **Logging & Dev:** `winston` (`^3.11.0`), `morgan` (`^1.10.0`), `nodemon` (`^3.0.2`), `jest` (`^29.7.0`)

---

## 4. Architecture & Data Flow

```mermaid
flowchart LR
    User["Student Browser"] -->|"React SPA (localhost:5173)"| Client["studyflow-client"]
    Client -->|"Personal Data (Tasks, Habits, etc.)"| LS["Browser localStorage"]
    Client -->|"REST API + JWT Bearer"| Server["studyflow-server (localhost:5000)"]
    Server -->|"Mongoose ODM"| DB[("MongoDB")]
    Server -->|"AES-256-GCM Credentials + CookieJar"| Scraper["Cheerio Scraper Engine"]
    Cron["node-cron (Every 4h)"] -->|"Auto-sync connected users"| Scraper
    Scraper -->|"HTTPS Form Login + Parallel GETs"| Portal["ecampus.psgtech.ac.in"]
```

### Key Architectural Characteristics
1. **User Isolation:** All protected backend routes apply `middleware/auth.js`, which verifies the JWT `Authorization: Bearer <token>` header and attaches `req.userId`. Every MongoDB query filters by `userId: req.userId`.
2. **Dual Storage Split:**
   - **MongoDB-backed on UI:** Authentication (`/api/auth/*`), eCampus Portal (`/api/portal/*`), and Past Results (`/api/results`).
   - **`localStorage`-backed on UI (despite backend routes existing):** Tasks, Habits, Manual Timetable, Distractions, Manual Exams, Productivity/Study Hours, and Sticky Notes.
3. **Demo Seeding:** On server startup (`server.js`), `seedDemoAccount()` automatically creates `demo@studyflow.app` / `Demo@1234` if it does not already exist.

---

## 5. Backend Reference (`studyflow-server`)

### 5.1 Environment Variables (`studyflow-server/.env.example`)

| Variable | Default / Example | Purpose |
| :--- | :--- | :--- |
| `PORT` | `5000` | Express server port |
| `MONGODB_URI` | `mongodb://localhost:27017/studyflow` | MongoDB connection string |
| `JWT_SECRET` | 32+ char secret | Signing key for JWTs |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration duration |
| `ENCRYPT_KEY` | 64-char hex (32 bytes) | AES-256-GCM encryption key |
| `ENCRYPT_IV` | 32-char hex (16 bytes) | Static AES-256-GCM IV |
| `ECAMPUS_BASE_URL` | `https://ecampus.psgtech.ac.in` | Target portal base URL |
| `SCRAPE_INTERVAL_HOURS` | `4` | `node-cron` sync interval |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed CORS origin |
| `DEMO_EMAIL` / `DEMO_PASSWORD` / `DEMO_NAME` | `demo@studyflow.app` / `Demo@1234` / `Demo Student` | Auto-seeded demo user |

### 5.2 Academic Constants (`config/constants.js`)
- **Grade Scale (`GRADE_SCALE`):**
  - `>= 90`: `O` (10 pts)
  - `>= 80`: `A+` (9 pts)
  - `>= 70`: `A` (8 pts)
  - `>= 60`: `B+` (7 pts)
  - `>= 50`: `B` (6 pts)
  - `>= 40`: `C` (5 pts)
  - `< 40`: `F` (0 pts)
- **Mark Maxes (`MARK_MAXES`):** `mid1: 30`, `mid2: 30`, `tut1: 6`, `tut2: 6`, `project: 8`, `finalExam: 100`, `internalTotal: 50`, `internalConverted: 40`, `finalConverted: 60`, `total: 100`.
- **Formula (`utils/gradeCalc.js`):**
  - `internalTotal = mid1 + mid2 + tut1 + tut2 + project`
  - `internalConverted = (internalTotal / 50) * 40`
  - `finalConverted = (finalExam / 100) * 60`
  - `total = internalConverted + finalConverted`

### 5.3 Mongoose Models (`models/`)

| Model | Key Fields | Notes |
| :--- | :--- | :--- |
| **`User`** | `name`, `email` (unique, lowercase), `passwordHash`, `portalConnected`, `createdAt` | Core user account |
| **`PortalSession`** | `userId` (unique), `encryptedUsername`, `encryptedPassword`, `sessionCookie`, `sessionExpiresAt`, `lastLoginAt` | Stores AES-256-GCM encrypted eCampus credentials |
| **`ScrapedData`** | `userId` (unique), `lastSynced`, `syncStatus`, `caMarks[]`, `timetable[]`, `subjects[]`, `examTimetable[]`, `attendance[]`, `studentInfo`, `syncHistory[]` (capped to last 10) | Cached snapshot of all scraped portal data |
| **`SemesterResult`** | `userId`, `scrapedAt`, `cumulativeCGPA`, `semesters[{ semesterIndex, semCGPA, totalCredits, subjects[] }]` | Historical semester grades & CGPA |
| **`Subject`** | `userId`, `semester`, `name`, `code`, `credits`, `faculty`, `marks{ mid1, mid2, tut1, tut2, project, finalExam }`, `derived{ internalTotal, internalConverted, finalConverted, total, grade, points }`, `source` (`manual` \| `portal`) | Current semester subjects & calculated grades |
| **`Timetable`** | `userId`, `day`, `period`, `time`, `subject`, `code`, `classroom`, `faculty`, `isLab`, `isContinuation`, `source` (`portal` \| `manual`) | Weekly class schedule (`isContinuation` marks multi-period lab blocks) |
| **`Task`** | `userId`, `taskName`, `description`, `subject`, `date`, `time`, `reminderFrequency` (`once` \| `daily` \| `weekly` \| `custom` \| `none`), `completed`, `ignored`, `priority` (`high` \| `medium` \| `low`) | Personal tasks & reminders |
| **`Habit`** | `userId`, `name`, `frequency` (`Daily` \| `Weekdays` \| `Weekends` \| `Weekly` \| `daily` \| `weekly`), `streak`, `completionHistory[{ date, completed }]` | Habit tracking & streaks |
| **`Distraction`** | `userId`, `category` (`YouTube` \| `Instagram` \| `Gaming` \| `Social Media` \| `Other`), `minutes` (min 1), `date` | Time-wasted / distraction logs |
| **`ExamCountdown`** | `userId`, `examName`, `subject`, `examDate`, `time`, `venue`, `notes`, `source` (`manual` \| `portal`) | Upcoming exam dates |
| **`ProductivityLog`** | `userId`, `date` (`YYYY-MM-DD`), `tasksScore`, `habitsScore`, `studyScore`, `totalScore` | Unique compound index `{ userId: 1, date: 1 }` |
| **`StickyNote`** | `userId`, `text`, `author`, `category`, `colorIdx` | Motivational sticky notes |
| **`GradingScheme`** | `userId`, `semester`, `components[]`, `gradeScale[]` | *Defined, currently unused by routes* |
| **`FuturePrediction`** | `userId`, `subjectId`, `predictedFinalScore`, `confidencePercent`, `basedOnCAMarks[]`, `generatedAt` | *Defined, currently unused by routes* |

### 5.4 REST API Endpoints (`routes/`)

#### Health Check
- `GET /health` — Returns `{ status: 'ok', timestamp, version: '1.0.0' }`

#### Auth (`/api/auth`, rate-limited: 20 req / 15 min on login & signup)
- `POST /api/auth/signup` — Creates user (`name`, `email`, `password` min 8 chars), returns `{ token, user }`
- `POST /api/auth/login` — Authenticates user, returns `{ token, user }`
- `POST /api/auth/logout` *(auth)* — Stateless confirmation
- `GET /api/auth/me` *(auth)* — Returns `{ user: { id, name, email, portalConnected } }`

#### eCampus Portal (`/api/portal`, all auth; `connect` & `sync` rate-limited: 15 req / 10 min)
- `POST /api/portal/connect` — Encrypts `username` & `password`, runs initial `runFullScrapeWithRetry(userId)`, returns sync summary
- `DELETE /api/portal/disconnect` — Deletes `PortalSession`, `ScrapedData`, portal `Timetable` & `ExamCountdown` entries, sets `portalConnected: false`
- `GET /api/portal/sync` — Triggers manual re-scrape
- `GET /api/portal/status` — Returns `{ isConnected, lastSynced, syncStatus, recordCounts }`
- `GET /api/portal/marks` — Returns `caMarks[]`
- `GET /api/portal/timetable` — Returns `timetable[]`
- `GET /api/portal/subjects` — Returns `subjects[]`
- `GET /api/portal/examtimetable` — Returns `examTimetable[]`
- `GET /api/portal/attendance` — Returns `attendance[]` (currently always `[]`)
- `GET /api/portal/synchistory` — Returns `syncHistory[]`

#### Past Results (`/api/results`, all auth)
- `GET /api/results` — Returns `SemesterResult` document (`semesters`, `cumulativeCGPA`)
- `GET /api/results/cgpa` — Returns `{ cumulativeCGPA, semesterCGPAs[] }`

#### Tasks (`/api/tasks`, all auth)
- `GET /api/tasks` — Query filters: `subject`, `completed`, `from`, `to`
- `POST /api/tasks` — Create task (`taskName` required)
- `PUT /api/tasks/:id` — Update task
- `DELETE /api/tasks/:id` — Delete task
- `PATCH /api/tasks/:id/toggle` — Toggle `completed`

#### Habits (`/api/habits`, all auth)
- `GET /api/habits` — List user habits
- `POST /api/habits` — Create habit (`name` required)
- `PUT /api/habits/:id` — Update habit
- `DELETE /api/habits/:id` — Delete habit
- `PATCH /api/habits/:id/toggle-today` — Toggle today's completion & recalculate `streak`

#### Timetable (`/api/timetable`, all auth)
- `GET /api/timetable` — Returns both `manual` and `portal` sessions
- `POST /api/timetable` — Create manual session (`day`, `time`, `subject` required)
- `PUT /api/timetable/:id` — Update manual session (`403` if `source === 'portal'`)
- `DELETE /api/timetable/:id` — Delete manual session (`403` if `source === 'portal'`)

#### Subjects & Grades (`/api/subjects`, `/api/grades`, all auth)
- `GET /api/subjects?semester=N` — List subjects
- `POST /api/subjects` — Create manual subject (`name`, `credits` required; auto-calculates `derived`)
- `PUT /api/subjects/:id` — Update subject & marks, recalculate `derived`
- `PATCH /api/subjects/:id/mark` — Update single mark field (`mid1`, `mid2`, `tut1`, `tut2`, `project`, `finalExam`)
- `DELETE /api/subjects/:id` — Delete subject
- `GET /api/grades/cgpa?semester=N` — Calculate CGPA & total credits
- `GET /api/grades/predict?subjectId=X&expectedFinal=Y` — Predict CGPA if `finalExam = Y`
- `GET /api/grades/required?subjectId=X&targetGrade=A+` — Compute required final exam marks
- `GET /api/grades/cgpa/current` — **Stub (`501 Not Implemented`)**

#### Distractions, Exams, Notes, Productivity, SWOT (all auth)
- `GET /api/distractions?from=&to=`, `POST /api/distractions`, `DELETE /api/distractions/:id`
- `GET /api/exams`, `POST /api/exams`, `PUT /api/exams/:id`, `DELETE /api/exams/:id`
- `GET /api/notes`, `POST /api/notes`, `PUT /api/notes/:id`, `DELETE /api/notes/:id`
- `GET /api/productivity/today?studyHours=`, `GET /api/productivity/history` (last 14 days), `POST /api/productivity/log`
- `GET /api/swot` — **Stub (`501 Not Implemented`)**

### 5.5 eCampus Scraper & Scheduler (`scraper/`, `scheduler/`)
1. **Authentication (`scraper/portalAuth.js`):**
   - Uses `axios` + `tough-cookie` (`axios-cookiejar-support`).
   - `GET /studzone` -> extracts `__RequestVerificationToken` via Cheerio.
   - `POST /studzone` with `rollno` (uppercased), `password`, `chkterms=on`, and `__RequestVerificationToken`.
2. **Parallel Page Fetching (`scraper/index.js`):**
   - Fetches 5 pages concurrently via `Promise.all`:
     - `/studzone/ContinuousAssessment/CAMarksView` (`scrapeMarks.js`)
     - `/studzone/Attendance/TimeTable` (`scrapeTimetable.js`)
     - `/studzone/Attendance/courseplan` (`scrapeSubjects.js`)
     - `/studzone/ContinuousAssessment/CATestTimeTable` (`scrapeExamTimetable.js`)
     - `/studzone/StudentResult.aspx` (`scrapeResults.js`)
   - `scrapeAttendance.js` is intentionally disabled and returns `[]`.
   - Upserts `ScrapedData`, replaces `portal` entries in `Timetable` and `ExamCountdown`, upserts `Subject` documents, merges CA marks into `Subject.marks` (recalculating `derived`), and updates `SemesterResult`.
3. **Cron Scheduler (`scheduler/cron.js`):**
   - Runs every `SCRAPE_INTERVAL_HOURS` (default `4` hours: `0 */4 * * *`) for all users with `portalConnected: true`.

---

## 6. Frontend Reference (`studyflow-client`)

### 6.1 Routing (`src/App.jsx`)
- **Public:** `/` (redirects to `/login`), `/login`, `/signup`
- **Protected (`ProtectedRoute` -> `AppLayout`):**
  - `/dashboard` -> `DashboardPage` (9 widgets: greeting, quote banner, next class, today's tasks, habit ring, productivity, academic snapshot, exam countdown, portal sync)
  - `/dashboard/tasks` -> `TasksPage`
  - `/dashboard/timetable` -> `TimetablePage`
  - `/dashboard/habits` -> `HabitsPage`
  - `/dashboard/grades` -> `GradesPage` *(currently a placeholder)*
  - `/dashboard/analytics` -> `AnalyticsPage` *(currently a placeholder)*
  - `/dashboard/swot` -> `SwotPage` *(currently a placeholder)*
  - `/dashboard/distraction` -> `DistractionPage`
  - `/dashboard/productivity` -> `ProductivityPage`
  - `/dashboard/exams` -> `ExamPage`
  - `/dashboard/results` -> `ResultsPage`
  - `/dashboard/portal` -> `PortalPage`
- **Unrouted:** `components/quotes/QuotesPage.jsx` exists with 64 quotes (`data/quotes.json`) + sticky notes UI, but is not registered in `App.jsx` or `Sidebar.jsx`.

### 6.2 Contexts, Services & Hooks
- **Contexts (`src/context/`):**
  - `AuthContext.jsx`: Manages `user`, `token`, `login`, `signup`, `logout`, `isAuthenticated` (persisted in `studyflow_auth` in `localStorage` or `sessionStorage`).
  - `DataContext.jsx`: Manages portal data (`caMarks`, `timetable`, `subjects`, `examTimetable`, `lastSynced`, `syncStatus`, `isConnected`, `syncHistory`, `studentInfo`) cached per user in `localStorage` (`studyflow_portal_cache_{userId}`).
  - `NotifContext.jsx` & `ThemeContext.jsx`: Browser notifications and forced dark mode.
- **Services (`src/services/`):**
  - `api.js`: Axios instance targeting `VITE_API_URL` (`http://localhost:5000`), injects `Authorization: Bearer <token>`, redirects to `/login` on `401`.
  - `authService.js`: `login`, `signup`, `forgotPassword` (note: `/api/auth/forgot-password` has no backend route).
  - `portalService.js`: `connect`, `disconnect`, `manualSync`, `getStatus`, `getAttendance`, `getCaMarks`, `getTimetable`, `getSubjects`, `getExamTimetable`.
- **Hooks (`src/hooks/`):**
  - `usePortal` calls `portalService` + updates `DataContext`.
  - `useTasks`, `useHabits`, `useGrades`, `useProductivity`, `useStudyHours`, `useLocalStorage` store state in `localStorage` keyed by `user.id`.

### 6.3 Client-Side Intelligence Utilities (`src/utils/`)
- **`productivityCalc.js`:** `total = (tasksScore * 0.40) + (habitsScore * 0.30) + (studyScore * 0.30)` where `studyScore = min(studyHoursToday / 5, 1) * 100`.
- **`procrastDetector.js`:** Analyzes the last 14 days of tasks & habits to flag peak procrastination time windows (`> 50%` incomplete, min 3 tasks), weak days of the week (`> 60%` incomplete), and habit drop patterns.
- **`swotEngine.js`:** Rule-based SWOT classification from subject totals & attendance:
  - **Strengths:** `total >= 80`
  - **Weaknesses:** `total < 60` or `attendance < 70%`
  - **Opportunities:** `60 <= total < 80`
  - **Threats:** `total < 50` or `attendance < 65%`

---

## 7. Localhost Setup Guide (Windows PowerShell)

1. **Start MongoDB** (pick one):
   - Docker: `docker run -d --name studyflow-mongo -p 27017:27017 mongo:7`
   - Native Windows: `winget install MongoDB.Server` then `net start MongoDB`
   - Or configure `MONGODB_URI` in `studyflow-server\.env` for MongoDB Atlas.
2. **Start Backend (`http://localhost:5000`):**
   ```powershell
   cd D:\Projects\studyflow-main\studyflow-main\studyflow-server
   npm install
   npm run dev
   ```
3. **Start Frontend (`http://localhost:5173`):**
   ```powershell
   cd D:\Projects\studyflow-main\studyflow-main\studyflow-client
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```
4. **Verify & Sign In:**
   - Frontend: `http://localhost:5173`
   - Backend Health: `http://localhost:5000/health`
   - Demo Account: `demo@studyflow.app` / `Demo@1234`

---

## 8. Known Bugs, Security Gaps & Technical Debt

1. **Habit Streak Calculation Bug (`studyflow-server/routes/habits.js`):**
   - `calcStreak()` initializes `cursor` to `today` and breaks if today is not completed, returning `0` instead of preserving an active streak ending yesterday.
2. **Marks Feasibility Bug (`studyflow-server/utils/cgpaCalc.js` & `routes/grades.js`):**
   - `minimumRequired()` clamps the return value to `[0, 100]`, so `const feasible = required <= 100` in `GET /api/grades/required` is always `true`, even when the target grade is mathematically impossible.
3. **Unwhitelisted `PUT` Payloads (`routes/tasks.js`, `routes/habits.js`, `routes/exams.js`, `routes/notes.js`):**
   - `req.body` is passed directly into `findOneAndUpdate` without field whitelisting.
4. **Static Encryption IV (`studyflow-server/utils/encrypt.js`):**
   - Uses a single static `ENCRYPT_IV` from `.env` for all AES-256-GCM encryptions instead of generating a unique random 16-byte IV per encrypted value.
5. **Missing Scripts & Tests (`studyflow-server/package.json`):**
   - `"seed": "node seed.js"` and `"test": "jest --testPathPattern=tests/"` are defined, but neither `seed.js` nor `tests/` exists.
6. **Repo Clutter:**
   - `studyflow-server/2` is an accidental stdout redirect file, and `archives/` contains older zip backups.

---

## 9. Recommended Next Steps

1. **Connect Frontend Hooks to MongoDB APIs:** Migrate `useTasks`, `useHabits`, `useGrades`, `DistractionPage`, `ExamPage`, `TimetablePage`, `QuotesPage`, and `useProductivity` from `localStorage` to `/api/*` endpoints.
2. **Assemble Placeholder & Unrouted Pages:** Wire existing `grades/` components into `GradesPage.jsx`, `analytics/` Chart.js components into `AnalyticsPage.jsx`, `swotEngine.js` into `SwotPage.jsx`, and register `/dashboard/quotes` in `App.jsx` & `Sidebar.jsx`.
3. **Fix Security & Logic Bugs:** Use per-record random IVs in `encrypt.js`, whitelist `PUT` update fields, fix `calcStreak()`, and fix `minimumRequired()` feasibility detection.
4. **Complete Stubbed Features & Tests:** Implement `utils/gradePrediction.js`, `POST /api/auth/forgot-password`, and Jest tests under `studyflow-server/tests/`.

