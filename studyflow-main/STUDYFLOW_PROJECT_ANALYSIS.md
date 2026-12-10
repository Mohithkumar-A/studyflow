# StudyFlow — Project Analysis & Technical Documentation

> **Project:** StudyFlow (Academic Command Center)  
> **Components:** `studyflow-client` (React + Vite) & `studyflow-server` (Node.js + Express + MongoDB)

---

## 1. Executive Summary

**StudyFlow** is a full-stack student productivity and academic tracking web application tailored for PSG Tech's eCampus portal (`ecampus.psgtech.ac.in`). It combines personal productivity tools (tasks, habits, study hours, distractions, exam countdowns, motivation notes) with automated eCampus scraping (timetable, CA marks, subjects, exam schedule, past semester results).

### Completion Snapshot

| Layer | Estimated Completion | Current State |
| :--- | :---: | :--- |
| **Backend (`studyflow-server`)** | **~80%** | Express server, JWT auth, 14 Mongoose models, 13 route modules, AES-256-GCM credential encryption, 4-hour `node-cron` sync, and 5 working Cheerio scrapers are implemented. SWOT, ML grade prediction, attendance scraping, and forgot-password are stubbed or missing. |
| **Frontend (`studyflow-client`)** | **~70%** | Auth, Layout, Dashboard, Tasks, Habits, Timetable, Distractions, Exams, Productivity, Portal, and Past Results have polished UIs. However, 3 major pages (`GradesPage`, `AnalyticsPage`, `SwotPage`) are currently "coming soon" placeholders, and `QuotesPage` is unrouted. |
| **Full-Stack Integration** | **~30%** | Only **Auth**, **eCampus Portal**, and **Past Results** persist to/from MongoDB. All personal tracking modules (Tasks, Habits, Grades, Distractions, Manual Exams, Notes, Productivity) currently store data in browser `localStorage` only. |

---

## 2. Tech Stack

### Frontend (`studyflow-client`)
- **Framework & Build:** React `^18.3.1`, Vite `^6.0.5`, React Router DOM `^6.28.0` (plain JS, no TypeScript)
- **Styling & UI:** Tailwind CSS `^3.4.17` (forced dark mode via `ThemeContext.jsx`), Headless UI `^2.2.0`, Heroicons `^2.2.0`, Framer Motion `^11.15.0`, `react-hot-toast` `^2.4.1`
- **Charts & Utilities:** Chart.js `^4.4.7` + `react-chartjs-2` `^5.2.0`, `date-fns` `^3.6.0`, Axios `^1.7.9`

### Backend (`studyflow-server`)
- **Runtime & Framework:** Node.js, Express `^4.18.2`
- **Database:** MongoDB with Mongoose `^8.0.3`
- **Security & Auth:** `helmet`, `cors`, `express-rate-limit`, `express-validator`, `bcryptjs`, `jsonwebtoken` (JWT), Node `crypto` (AES-256-GCM in `utils/encrypt.js`)
- **Scraper & Scheduling:** `axios`, `tough-cookie` + `axios-cookiejar-support`, `cheerio`, `node-cron`
- **Logging:** `winston` (`logs/combined.log`, `logs/error.log`, `logs/scraper.log`) + `morgan`

---

## 3. Architecture Overview

```text
studyflow-main/
├── studyflow-client/          # React 18 + Vite SPA (http://localhost:5173)
│   └── src/
│       ├── components/        # Feature folders (dashboard, tasks, habits, grades, analytics, etc.)
│       ├── context/           # AuthContext, DataContext, NotifContext, ThemeContext
│       ├── hooks/             # useTasks, useHabits, useGrades, usePortal, useProductivity, etc.
│       ├── services/          # api.js (Axios + JWT interceptor), authService.js, portalService.js
│       └── utils/             # gradeCalc, cgpaCalc, productivityCalc, swotEngine, procrastDetector
├── studyflow-server/          # Express + MongoDB API (http://localhost:5000)
│   ├── config/                # db.js, constants.js (grade scale, mark maxes, eCampus URLs)
│   ├── middleware/            # auth.js (JWT), validate.js, errorHandler.js
│   ├── models/                # 14 Mongoose schemas
│   ├── routes/                # 13 Express route files (all user-scoped via req.userId)
│   ├── scraper/               # portalAuth.js + 6 page scrapers + orchestrator (index.js)
│   ├── scheduler/             # cron.js (auto-scrape every 4 hours)
│   └── utils/                 # encrypt.js, gradeCalc.js, cgpaCalc.js, gradePrediction.js, logger.js
└── archives/                  # Older zip backups & partial snapshots
```

---

## 4. Progress Breakdown by Module

### A. Connected End-to-End (Frontend ↔ Backend ↔ MongoDB)

| Module | Backend | Frontend | Notes |
| :--- | :--- | :--- | :--- |
| **Authentication** | `routes/auth.js`, `models/User.js` | `AuthContext.jsx`, `LoginPage.jsx`, `SignupPage.jsx` | Signup, login, `/me`, stateless logout. Demo user (`demo@studyflow.app` / `Demo@1234`) auto-seeded in `server.js`. |
| **eCampus Portal & Sync** | `routes/portal.js`, `scraper/index.js`, `scheduler/cron.js` | `PortalPage.jsx`, `usePortal.js`, `DataContext.jsx` | Encrypts credentials, logs in with ASP.NET anti-forgery token, scrapes timetable, CA marks, subjects, exam timetable, and results in parallel. |
| **Past Results** | `routes/results.js`, `models/SemesterResult.js` | `ResultsPage.jsx` | Fetches `/api/results` and renders cumulative CGPA + semester accordions. |

---

### B. Built on Both Sides, But Frontend Uses `localStorage` Only

These features have working Mongoose models and Express CRUD routes on the backend, **and** working UIs on the frontend, but the frontend hooks currently read/write `localStorage` (keyed by `user.id`) instead of calling the backend API:

| Module | Backend Route & Model | Frontend Implementation (`localStorage` Key) |
| :--- | :--- | :--- |
| **Tasks** | `routes/tasks.js`, `models/Task.js` | `TasksPage.jsx`, `useTasks.js` (`studyflow_tasks_{userId}`) |
| **Habits** | `routes/habits.js`, `models/Habit.js` | `HabitsPage.jsx`, `useHabits.js` (`studyflow_habits_{userId}`) |
| **Timetable (Manual)** | `routes/timetable.js`, `models/Timetable.js` | `TimetablePage.jsx` (`studyflow_timetable_{userId}`; portal sessions come from `DataContext`) |
| **Distractions** | `routes/distractions.js`, `models/Distraction.js` | `DistractionPage.jsx` (`studyflow_distractions_{userId}`) |
| **Exam Countdown (Manual)** | `routes/exams.js`, `models/ExamCountdown.js` | `ExamPage.jsx` (`studyflow_exams_{userId}`; portal exams come from `DataContext`) |
| **Productivity & Study Hours** | `routes/productivity.js`, `models/ProductivityLog.js` | `ProductivityPage.jsx`, `useProductivity.js`, `useStudyHours.js` |
| **Dashboard** | Aggregates above data | `DashboardPage.jsx` (9 widgets: greeting, quote banner, next class, today's tasks, habit ring, productivity, academic snapshot, exam countdown, portal sync) |

---

### C. Partially Built / Placeholder Pages / Unrouted

1. **Grades & CGPA (`components/grades/GradesPage.jsx`):**
   - Currently an **11-line "coming soon" placeholder**.
   - Supporting pieces already exist: `useGrades.js`, `CGPACard`, `CGPAPredictCard`, `GradeTable`, `GradingSchemeSetup`, `MarksRequiredCard`, `SubjectModal`, plus backend `routes/subjects.js` and `routes/grades.js`.
2. **Analytics (`components/analytics/AnalyticsPage.jsx`):**
   - Currently a **"coming soon" placeholder**.
   - Chart components already exist in `src/components/analytics/` (`AttendanceChart`, `CGPATrendChart`, `GradeDistributionChart`, `SubjectPerformanceChart`, `WeakSubjectAlert`, `WeeklyProductivityChart`).
3. **SWOT Analysis (`components/swot/SwotPage.jsx` & `routes/swot.js`):**
   - `SwotPage.jsx` is a **"coming soon" placeholder**, and `GET /api/swot/` returns `501 Not Implemented`.
   - Client-side rule logic exists in `src/utils/swotEngine.js`.
4. **Motivation Board / Quotes (`components/quotes/QuotesPage.jsx`):**
   - Full UI exists (64 quotes in `quotes.json` + personal sticky notes in `localStorage`) and backend `routes/notes.js` exists, **but `QuotesPage` is not routed in `App.jsx` or linked in `Sidebar.jsx`**.

---

### D. Stubbed, Disabled, or Missing Pieces

- **Attendance Scraping:** `scraper/scrapeAttendance.js` is intentionally disabled and returns `[]`.
- **Grade Prediction Engine:** `utils/gradePrediction.js` is an empty placeholder (`{}`).
- **Unused Mongoose Models:** `models/GradingScheme.js` and `models/FuturePrediction.js` are not referenced by any route.
- **Stub Endpoint:** `GET /api/grades/cgpa/current` in `routes/grades.js` returns `501`.
- **Missing Auth Endpoint:** `services/authService.js` defines `forgotPassword` (`POST /api/auth/forgot-password`), which has no backend route.
- **Missing Scripts/Tests:** `studyflow-server/package.json` defines `"seed": "node seed.js"` and `"test": "jest --testPathPattern=tests/"`, but neither `seed.js` nor `tests/` exists.

---

## 5. Known Bugs & Technical Debt

1. **Habit Streak Bug (`routes/habits.js`):** `calcStreak()` starts from `today`; if today is not yet completed, it breaks immediately and returns `0` instead of counting an active streak ending yesterday.
2. **Marks Feasibility Bug (`routes/grades.js` & `utils/cgpaCalc.js`):** `minimumRequired()` clamps the required score to `[0, 100]`, causing `feasible: required <= 100` in `GET /api/grades/required` to always evaluate to `true` even when a target grade is impossible.
3. **Unwhitelisted `PUT` Payloads:** `routes/tasks.js` and `routes/habits.js` pass `req.body` directly into `findOneAndUpdate` without field whitelisting.
4. **Static Encryption IV (`utils/encrypt.js`):** Uses a single static `ENCRYPT_IV` from `.env` for AES-256-GCM instead of generating a unique random IV per encrypted payload.
5. **Repo Clutter:** `studyflow-server/2` is an accidental redirected stdout log file, and `archives/` holds older zip backups.

---

## 6. Localhost Setup Guide (Windows PowerShell)

### Step 1: Start MongoDB
Pick one of the following:
- **Docker (recommended if Docker Desktop is installed):**
  ```powershell
  docker run -d --name studyflow-mongo -p 27017:27017 mongo:7
  ```
- **Native Windows Install:**
  ```powershell
  winget install MongoDB.Server
  net start MongoDB
  ```
- **MongoDB Atlas:** Update `MONGODB_URI` in `studyflow-server\.env`.

### Step 2: Start Backend (`http://localhost:5000`)
```powershell
cd D:\Projects\studyflow-main\studyflow-main\studyflow-server
npm install
npm run dev
```

### Step 3: Start Frontend (`http://localhost:5173`)
```powershell
cd D:\Projects\studyflow-main\studyflow-main\studyflow-client
Copy-Item .env.example .env
npm install
npm run dev
```

### Step 4: Verify & Sign In
- **App:** `http://localhost:5173`
- **API Health:** `http://localhost:5000/health`
- **Demo Credentials:** `demo@studyflow.app` / `Demo@1234`

---

## 7. Recommended Future Implementations

1. **Wire Frontend Hooks to Backend APIs:** Migrate `useTasks`, `useHabits`, `useGrades`, `DistractionPage`, `ExamPage`, `TimetablePage`, `QuotesPage`, and `useProductivity` from `localStorage` to their corresponding `/api/*` endpoints so user data persists in MongoDB across devices.
2. **Activate Placeholder & Unrouted Pages:**
   - Assemble `GradesPage.jsx` from the existing `grades/` components.
   - Assemble `AnalyticsPage.jsx` from the existing `analytics/` Chart.js components.
   - Wire `SwotPage.jsx` to `swotEngine.js` (and implement `routes/swot.js` if server-side SWOT is needed).
   - Add `/dashboard/quotes` to `App.jsx` and `Sidebar.jsx`.
3. **Fix Core Bugs & Security:** Fix `calcStreak()`, fix `minimumRequired()` feasibility detection, whitelist `PUT` update fields, use per-record random IVs in `encrypt.js`, and clean up `studyflow-server/2` and `archives/`.
4. **Next-Phase Features:**
   - Implement `utils/gradePrediction.js` and connect `FuturePrediction` & `GradingScheme` models.
   - Add `POST /api/auth/forgot-password` email reset flow.
   - Add Jest unit/integration tests under `studyflow-server/tests/` to match `npm test`.

