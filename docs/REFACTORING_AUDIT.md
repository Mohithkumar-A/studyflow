# StudyFlow 2.0 — Technical Audit & Migration Plan

> **Audit Date:** 2026-12-11  
> **Repository Root:** `d:\Projects\studyflow-main\studyflow-main`  
> **Git State:** No `.git` directory present in workspace; `archives/` contains historical zip backups and snapshots.

---

## 1. Current Repository State

### 1.1 Reality Check vs. Prompt Assumptions
- **Database & Auth:** There is **zero Supabase integration** in the current repository. Both `studyflow-client` and `studyflow-server` use **MongoDB + Mongoose (`^8.0.3`)** and **custom JWT (`jsonwebtoken`) + `bcryptjs`**.
- **Frontend:** React `^18.3.1`, Vite `^6.0.5`, plain JavaScript (`.jsx` / `.js`), Tailwind CSS `^3.4.17` (dark mode forced), Headless UI `^2.2.0`, Chart.js `^4.4.7` + `react-chartjs-2`, Axios `^1.7.9`. `studyflow-client/node_modules` is not installed in the current workspace.
- **Backend:** Express `^4.18.2`, plain JavaScript, Winston + Morgan logging, `node-cron` (`^3.0.3`), Axios + `tough-cookie` + Cheerio (`^1.0.0`) scraper.
- **Tests:** `studyflow-server/package.json` defines `"test": "jest --testPathPattern=tests/"` and `"seed": "node seed.js"`, but neither `tests/` nor `seed.js` exists.

---

## 2. Module Classification

| Module | Status | Current Implementation | Target Action |
| :--- | :--- | :--- | :--- |
| **Authentication** | Functional (MongoDB/JWT) | `routes/auth.js`, `AuthContext.jsx`, `LoginPage.jsx`, `SignupPage.jsx` | Migrate to **Supabase Auth** + Fastify token verification + React Hook Form/Zod |
| **Forgot Password** | Missing | `authService.js` calls `/api/auth/forgot-password`; no backend route | Implement via Supabase Auth `resetPasswordForEmail` |
| **eCampus Portal & Sync** | Functional | `routes/portal.js`, `scraper/*`, `scheduler/cron.js`, `PortalPage.jsx` | Extract scraper to `apps/worker`, add durable queue/cron, fix AES-GCM IV |
| **Past Results** | Functional | `routes/results.js`, `SemesterResult.js`, `ResultsPage.jsx` | Normalize into `semester_results` & `subject_results` in Supabase |
| **Attendance Scraping** | Disabled / Stubbed | `scraper/scrapeAttendance.js` returns `[]` | Preserve disabled interface; do not fabricate attendance data |
| **Tasks** | Implemented, Not Integrated | Backend `routes/tasks.js` exists; UI uses `localStorage` (`studyflow_tasks_{id}`) | Migrate UI to Supabase via TanStack Query + one-time `localStorage` import |
| **Habits** | Implemented, Not Integrated + Buggy | Backend `routes/habits.js` exists; UI uses `localStorage`; `calcStreak()` breaks if today incomplete | Migrate to Supabase, fix `calcStreak()` for yesterday-active streaks & frequencies |
| **Timetable** | Partially Integrated | Portal sessions via `DataContext`; manual sessions in `localStorage` | Unify in Supabase `timetable_entries` with `source` provenance & RLS |
| **Exam Countdown** | Partially Integrated | Portal exams via `DataContext`; manual exams in `localStorage` | Unify in Supabase `exam_schedules` with `source` provenance |
| **Distractions** | Implemented, Not Integrated | Backend `routes/distractions.js`; UI uses `localStorage` | Migrate to Supabase `distractions` + ECharts category chart |
| **Productivity & Study Hours** | Implemented, Not Integrated | Backend `routes/productivity.js`; UI uses `localStorage` | Migrate to Supabase `study_sessions` & `productivity_logs` |
| **Sticky Notes & Quotes** | Unrouted | `QuotesPage.jsx` + `quotes.json` (64 quotes) + `routes/notes.js`, but not in `App.jsx` or `Sidebar.jsx` | Route `/dashboard/quotes`, add to Sidebar, persist `sticky_notes` to Supabase |
| **Grades & CGPA** | Placeholder Page | `GradesPage.jsx` is 11-line placeholder; 6 subcomponents & `useGrades` exist | Assemble `GradesPage`, move math to `packages/academic-engine`, fix feasibility bug |
| **Analytics** | Placeholder Page | `AnalyticsPage.jsx` is placeholder; 6 Chart.js components exist | Assemble `AnalyticsPage` using **Apache ECharts** + real Supabase aggregations |
| **SWOT Analysis** | Placeholder / Stub (`501`) | `SwotPage.jsx` placeholder; `GET /api/swot` returns `501`; `swotEngine.js` exists | Complete deterministic SWOT engine (handling missing attendance without treating it as `0%`) |
| **Grade Prediction (ML)** | Empty Stub | `utils/gradePrediction.js` is `{}`; `FuturePrediction.js` unused | Keep deterministic what-if CGPA predictor; document `services/intelligence` for future FastAPI ML |

---

## 3. Critical Security & Logic Vulnerabilities Found

1. **Static AES-256-GCM IV (`studyflow-server/utils/encrypt.js`):**
   - Uses a single static `ENCRYPT_IV` from `.env` for all credential encryptions. Reusing a nonce/IV with the same key in AES-GCM catastrophically compromises confidentiality and authenticity.
   - **Fix:** Generate a cryptographically random 96-bit (12-byte) nonce per encryption (`crypto.randomBytes(12)`), prepend/encode it with version tag (`v1:<iv>:<authTag>:<ciphertext>`), and support key/versioned decryption.
2. **Habit Streak Bug (`studyflow-server/routes/habits.js`):**
   - `calcStreak()` starts cursor at `today` and breaks if today is not completed, resetting active streaks ending yesterday to `0`.
   - **Fix:** Allow cursor to start from `today` if completed today, otherwise `yesterday`, and handle `Daily`, `Weekdays`, `Weekends`, `Weekly` frequencies accurately in `Asia/Kolkata`.
3. **Marks Feasibility Bug (`studyflow-server/utils/cgpaCalc.js` & `studyflow-client/src/utils/cgpaCalc.js`):**
   - `minimumRequired()` clamps the result to `[0, 100]` before `routes/grades.js` checks `feasible = required <= 100`, making impossible target grades always report `feasible: true`.
   - **Fix:** Compute unclamped `rawRequired = (targetTotal - internalConverted) / 0.6`, set `feasible = rawRequired <= 100`, and report `achievedAlready = rawRequired <= 0`.
4. **Unwhitelisted `PUT` Payloads (`routes/tasks.js`, `routes/habits.js`, `routes/exams.js`, `routes/notes.js`):**
   - `req.body` is passed directly to `findOneAndUpdate`, allowing mass-assignment (e.g., overwriting `userId` or `source`).
   - **Fix:** Enforce Zod schemas + explicit field whitelisting in Fastify and RLS policies in Supabase.
5. **Production Demo Account Risk (`studyflow-server/server.js`):**
   - `seedDemoAccount()` unconditionally seeds `demo@studyflow.app` / `Demo@1234` on startup.
   - **Fix:** Disable auto-seeding in `production` (`NODE_ENV !== 'production'`).
6. **Grading Formula Ambiguity (`config/constants.js` & `utils/gradeCalc.js`):**
   - `MARK_MAXES` lists `mid1: 30, mid2: 30, tut1: 6, tut2: 6, project: 8` (sum = `80`), while `calculateDerived()` computes `(internalTotal / 50) * 40`.
   - **Fix:** Preserve the existing `(internalTotal / 50) * 40` default behavior in `packages/academic-engine` while making the internal denominator/scheme configurable via `grading_schemes`, and document this ambiguity explicitly.

---

## 4. Target Monorepo & Migration Strategy

We will restructure the repository into a `pnpm` workspace monorepo (`apps/web`, `apps/api`, `apps/worker`, `packages/types`, `packages/validation`, `packages/database`, `packages/academic-engine`, `packages/config`, `supabase/`, `services/intelligence/`, `tests/e2e/`, `docs/`) while preserving `archives/` intact and cleaning up accidental clutter (`studyflow-server/2`) once migration is verified.

Execution proceeds through Phases 2–10 sequentially, verifying `typecheck`, `lint`, `test`, and `build` after each phase.

