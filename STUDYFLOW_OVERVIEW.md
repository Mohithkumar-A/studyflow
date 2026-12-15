# StudyFlow 2.0 — Complete Project Overview & Technical Reference

> **Project Name:** StudyFlow — Academic Command Center  
> **Version:** `2.0.0`  
> **Target Audience:** Students of **PSG College of Technology**  
> **Workspace Root:** `D:\Projects\studyflow-main`  
> **Cloud Supabase Project:** `studyflow` (`kibqsjaywbgqehuogxwd`)  
> **Repository:** `https://github.com/Mohithkumar-A/studyflow.git`

---

## 1. Project Goal & Purpose

**StudyFlow** is a full-stack academic management, productivity tracking, and intelligent decision-support platform designed specifically for **PSG College of Technology** students.

It unifies:
1. **Automated eCampus Synchronization** — Pulls timetable, CA marks, enrolled subjects, CA test timetable, dynamic ongoing-semester credits, and historical semester results from PSG Tech's eCampus portals (`/studzone` and legacy `/studzone2/`).
2. **PSG Tech–Accurate Grading & Planning** — Implements the exact institutional theory (`40:60`), laboratory (`60:40`), and zero-credit completion grading rules, including **incomplete CA/Tutorial SGPA prediction** and a **Target GPA → color-coded eCampus CA Marks Matrix**.
3. **Personal Productivity Command Center** — Manages tasks, habits & timezone-aware streaks (`Asia/Kolkata`), study sessions & focus timer, distractions, procrastination detection, SWOT analysis, motivational quotes, and sticky notes — all persisted in Supabase PostgreSQL across devices.
4. **AI/ML-Ready Foundation** — Reserves a clean, typed integration boundary (`services/intelligence/`) for a future independent Python + FastAPI academic intelligence service without burdening the core app today.

---

## 2. Technology Stack & Frameworks

### Monorepo & Tooling
- **Package Manager / Workspaces:** `pnpm` (`pnpm@10.0.0`, `pnpm-workspace.yaml`)
- **Runtime:** Node.js `>= 22.0.0` (verified on `v24.14.0`)
- **Language:** Strict TypeScript (`^5.8.2`, `tsconfig.base.json`)
- **Linting & Formatting:** ESLint `^9.22.0` (`typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`), Prettier `^3.5.3` (tab indentation)
- **Testing:** Vitest `^3.0.9` (unit tests), Playwright `^1.66.0` (E2E browser tests)
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

### Frontend (`apps/web`)
- **Framework & Bundler:** React `^19.0.0`, Vite `^6.2.1`, React Router DOM `^7.3.0`
- **Styling & UI:** Tailwind CSS `^4.0.12` (`@tailwindcss/vite`), Radix UI (`dialog`, `select`, `tabs`, `tooltip`), `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `react-hot-toast` (dark-first theme)
- **State Management:**
  - **Server state:** TanStack Query `^5.67.1` + selective Supabase Realtime invalidation
  - **Client UI state:** Zustand `^5.0.3` (strictly for sidebar toggle, selected semester, and live study timer)
- **Forms & Validation:** React Hook Form `^7.54.2` + `@hookform/resolvers` + Zod `^3.24.2`
- **Data Visualization:** Apache ECharts `^5.6.0` (via custom `EChart.tsx` with `ResizeObserver` & `.dispose()`)
- **Data Access:** `@supabase/supabase-js` `^2.49.1` (direct RLS-protected student CRUD) + Axios `^1.8.1` (Fastify API calls with Supabase Bearer JWT)

### Backend API (`apps/api`)
- **Framework:** Fastify `^5.2.1`
- **Security & Middleware:** `@fastify/helmet` `^13.0.1`, `@fastify/cors` `^10.0.2`, `@fastify/rate-limit` `^10.2.2`
- **Validation:** Zod `^3.24.2` (shared via `@studyflow/validation`)
- **Logging:** Pino `^9.6.0` (structured JSON with sensitive-field redaction)
- **Encryption:** Node.js `crypto` AES-256-GCM with unique random 96-bit nonces (`v1:<nonce>:<tag>:<cipher>`)
- **Dev Runtime:** `tsx` `^4.19.3`

### Background Scraping Worker (`apps/worker`)
- **Architecture:** Independent Node.js process consuming a PostgreSQL-backed durable queue (`sync_jobs`)
- **Scraping Stack:** Axios `^1.8.1`, `tough-cookie` `^5.1.2`, `axios-cookiejar-support` `^6.0.5`, Cheerio `^1.0.0`
- **Logging & Health:** Pino `^9.6.0` + built-in HTTP `/health` endpoint on port `5001`

### Database, Auth & Scheduling (`supabase/`)
- **Database:** Supabase PostgreSQL (cloud-hosted)
- **Authentication:** Supabase Auth (email/password, session refresh, password reset)
- **Authorization:** PostgreSQL Row Level Security (RLS) on every table
- **Real-time:** Supabase Realtime (`postgres_changes`)
- **Scheduling & Queues:** `pg_cron` (4-hour staggered schedule) + `sync_jobs` table (`FOR UPDATE SKIP LOCKED`)

---

## 3. Monorepo Directory Structure

```text
studyflow-main/
├── apps/
│   ├── web/                          # React 19 + Vite + Tailwind CSS 4 SPA (:5173)
│   │   ├── src/
│   │   │   ├── app/App.tsx           # Router, lazy-loaded pages, QueryClient, AuthProvider
│   │   │   ├── components/
│   │   │   │   ├── layout/           # AppLayout, Sidebar, ErrorBoundary
│   │   │   │   └── ui/               # Button, Card, Input, Badge, Dialog, Tabs, EChart, EmptyState
│   │   │   ├── features/
│   │   │   │   ├── auth/             # AuthContext, ProtectedRoute, Login, Signup, ForgotPassword
│   │   │   │   ├── dashboard/        # DashboardPage + Hero, Activity & Insight widgets
│   │   │   │   ├── academics/        # GradesPage (Ongoing-Sem Predictor + CA Target Matrix)
│   │   │   │   ├── analytics/        # AnalyticsPage (Apache ECharts)
│   │   │   │   ├── swot/             # SwotPage (evidence-based quadrants)
│   │   │   │   ├── tasks/            # TasksPage (CRUD, priorities, toggle)
│   │   │   │   ├── habits/           # HabitsPage (streaks, frequencies, daily toggle)
│   │   │   │   ├── timetable/        # TimetablePage (portal + manual, lab continuations)
│   │   │   │   ├── examinations/     # ExamsPage (portal CA tests + manual countdowns)
│   │   │   │   ├── productivity/     # ProductivityPage (focus timer, study logs, procrastination)
│   │   │   │   ├── distractions/     # DistractionsPage (CRUD + ECharts donut)
│   │   │   │   ├── notes/            # QuotesPage (daily quote + sticky notes CRUD)
│   │   │   │   ├── portal/           # PortalPage (connect/disconnect/sync + history)
│   │   │   │   └── results/          # ResultsPage (past semester results & CGPA)
│   │   │   ├── hooks/                # useSupabaseRealtime
│   │   │   ├── lib/                  # supabase, api, queryKeys, utils, legacyMigration
│   │   │   ├── stores/               # useUiStore (Zustand)
│   │   │   └── styles/index.css      # Tailwind CSS 4 @theme tokens
│   │   ├── vercel.json
│   │   └── vite.config.ts
│   │
│   ├── api/                          # Fastify 5 API (:5000)
│   │   ├── src/
│   │   │   ├── config/env.ts         # Zod-validated env config
│   │   │   ├── middleware/auth.ts    # Supabase JWT verification hook
│   │   │   ├── modules/              # health, auth, portal, academics, analytics
│   │   │   ├── security/encrypt.ts   # AES-256-GCM random 96-bit nonce encryption
│   │   │   ├── app.ts                # Fastify assembly, plugins, error handler
│   │   │   └── server.ts             # Entry point & graceful shutdown
│   │   └── Dockerfile
│   │
│   └── worker/                       # Independent Scraping Worker (:5001)
│       ├── src/
│       │   ├── config/env.ts         # Zod-validated worker env
│       │   ├── jobs/syncJobProcessor.ts
│       │   ├── parsers/              # marks, subjects, timetable, exam, results, legacyCourse
│       │   ├── scrapers/portalAuth.ts # login() (/studzone) & loginLegacy() (/studzone2/)
│       │   ├── security/decrypt.ts   # AES-256-GCM v1 decryption
│       │   ├── services/syncPersister.ts
│       │   └── worker.ts             # Polling loop, concurrency, /health server
│       └── Dockerfile
│
├── packages/
│   ├── config/                       # Grade scales, mark maxes, eCampus URLs, constants
│   ├── types/                        # Shared TypeScript domain interfaces
│   ├── validation/                   # Shared Zod schemas
│   ├── database/                     # Generated/typed Supabase Database schema + clients
│   └── academic-engine/              # Centralized PSG Tech grading, SGPA, optimizer, SWOT, streaks
│
├── supabase/
│   ├── config.toml
│   ├── seed.sql
│   └── migrations/
│       ├── 20261211000001_initial_schema.sql
│       ├── 20261211000002_rls_and_functions.sql
│       ├── 20261211000003_cron_scheduling.sql
│       └── 20261212000001_psg_grading_and_legacy_portal.sql
│
├── services/intelligence/README.md   # Future Python + FastAPI AI/ML service boundary
├── tests/e2e/studyflow.spec.ts       # Playwright E2E smoke tests
├── docs/                             # Detailed architecture, security, DB, API, test & setup docs
├── .github/workflows/ci.yml
├── start-studyflow.cmd               # Windows convenience launcher
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── tsconfig.base.json
├── eslint.config.js
└── README.md
```

---

## 4. System Architecture & Data Flow

```mermaid
flowchart TB
	Student["Student Browser"] -->|"React 19 + TypeScript + Tailwind 4"| Web["apps/web (Vite SPA :5173)"]
	Web -->|"Direct Authorized CRUD + RLS + Realtime"| Supabase["Supabase Cloud (PostgreSQL + Auth + Realtime)"]
	Web -->|"Privileged Ops (Bearer JWT)"| Api["apps/api (Fastify 5 :5000)"]
	Api -->|"Service Role + Auth Verification"| Supabase
	Supabase -->|"pg_cron (every 4h, staggered) + sync_jobs"| Worker["apps/worker (Node.js :5001)"]
	Worker -->|"Axios + tough-cookie + Cheerio"| Portal["PSG Tech eCampus (/studzone & /studzone2/)"]
	Intel["services/intelligence (Future Python + FastAPI)"] -.->|"JWT / Read-only"| Supabase
```

### Architectural Principles
- **Supabase-First:** Simple student-owned CRUD (`tasks`, `habits`, `study_sessions`, `distractions`, `sticky_notes`, manual `subjects`/`timetable_entries`/`exam_schedules`) talks directly to Supabase PostgreSQL under RLS.
- **Fastify for Privileged Ops:** Credential encryption, portal connect/disconnect, async sync enqueueing (`HTTP 202`), server-side academic endpoints, and health checks go through `apps/api`.
- **Decoupled Background Worker:** Scraping never blocks HTTP requests. Jobs are claimed with `FOR UPDATE SKIP LOCKED`, retried with exponential backoff + jitter, and preserve last-known-good data on partial page failures.
- **Selective Realtime:** `useSupabaseRealtime` subscribes only to `portal_snapshots`, `sync_jobs`, `tasks`, and `habits` filtered by `user_id=eq.${userId}`, invalidating targeted TanStack Query keys.
- **Single Source of Truth for Math:** All grading, SGPA, target optimization, habit streak, productivity, and SWOT calculations live in `@studyflow/academic-engine`.

---

## 5. Application Routes & Features

### Public Routes
- `/` → redirects to `/login`
- `/login` — Supabase Auth email/password sign-in (React Hook Form + Zod)
- `/signup` — Account registration (triggers `handle_new_user` → `profiles`)
- `/forgot-password` — Supabase `resetPasswordForEmail` flow

### Protected Routes (Authenticated + `AppLayout`)
| Route | Page | Core Functionality |
| :--- | :--- | :--- |
| `/dashboard` | `DashboardPage` | Greeting, quote banner, current/next class, today's tasks, habit ring, productivity score, academic snapshot, exam countdown, portal sync badge |
| `/dashboard/tasks` | `TasksPage` | Full CRUD, priority badges (`high`/`medium`/`low`), completion toggles, reminders |
| `/dashboard/timetable` | `TimetablePage` | Weekly grid combining `portal` (read-only, supports multi-period lab continuations) and `manual` entries |
| `/dashboard/habits` | `HabitsPage` | Habit CRUD, `Daily`/`Weekdays`/`Weekends`/`Weekly` frequencies, timezone-aware streaks (`Asia/Kolkata`) |
| `/dashboard/grades` | `GradesPage` | **Ongoing semester only** (no past sem history). Two tabs: (1) Incomplete CA/Tut SGPA Predictor & inline mark editor; (2) Target GPA → Color-Coded eCampus CA Marks Matrix |
| `/dashboard/analytics` | `AnalyticsPage` | Apache ECharts: subject scores bar chart, grade distribution donut (pending excluded from failed), semester GPA trend line |
| `/dashboard/swot` | `SwotPage` | Evidence-based Strengths, Weaknesses, Opportunities, and Threats (never treats missing attendance as `0%`) |
| `/dashboard/distraction` | `DistractionsPage` | Categorized distraction logging (`YouTube`, `Instagram`, `Gaming`, `Social Media`, `Other`) + ECharts donut |
| `/dashboard/productivity` | `ProductivityPage` | Live focus timer (Zustand), manual study session logging, weighted daily score (`40% Tasks + 30% Habits + 30% Study`), recent study hours bar chart, 14-day procrastination detector |
| `/dashboard/exams` | `ExamsPage` | Portal CA test timetable + manual exams with day countdown badges |
| `/dashboard/quotes` | `QuotesPage` | Daily rotating quote banner + Supabase-backed sticky notes board |
| `/dashboard/portal` | `PortalPage` | Encrypted eCampus connect/disconnect, async sync button (`HTTP 202`), record counts, sync history log |
| `/dashboard/results` | `ResultsPage` | Historical semester results, GPA per semester, cumulative CGPA |

---

## 6. Authoritative PSG Tech Academic & Grading Engine (`@studyflow/academic-engine`)

### Course Categories & Weightages
| Course Type | Internal Assessment | Remaining Assessment | Total |
| :--- | :---: | :---: | :---: |
| **Theory** | `40` (scaled from `/50`) | `60` (end-sem `/100 × 0.6`) | `100` |
| **Laboratory** | `60` (`LT1 /30 + LT2 /30`) | `40` (configurable aggregate) | `100` |
| **Completion (`0` credits)** | Course-specific | Course-specific | Excluded from GPA |

### Theory Internal Formula (`gradeCalc.ts`)
- Supports both **raw `/40`** and **eCampus-converted `/30`** CA marks (`ca1_max` / `ca2_max` stored per subject so conversion is never applied twice):
  - `CA1_conv = (CA1 / ca1_max) × 30`, `CA2_conv = (CA2 / ca2_max) × 30`
  - `CA_avg = (CA1_conv + CA2_conv) / 2` (max `30`)
  - `Internal_50 = CA_avg + Tut1(/6) + Tut2(/6) + AP(/8)`
  - `Internal_40 = round(Internal_50 × 0.8)` *(configurable rounding policy)*
- **Missing Marks Handling:** Pending `*` or blank marks are stored as `null` — **never coerced to `0`**.

### Official PSG Tech Grade Scale (`@studyflow/config`)
| Grade | Marks Range | Grade Points |
| :---: | :---: | :---: |
| **O** | `91–100` | `10` |
| **A+** | `81–90` | `9` |
| **A** | `71–80` | `8` |
| **B+** | `61–70` | `7` |
| **B** | `56–60` | `6` |
| **C** | `50–55` | `5` |
| **RA** | `< 50` | `0` |

*(Special statuses `W` and `SA` carry `0` points and are not assigned automatically from numerical marks.)*

### Ongoing-Semester Features (`GradesPage.tsx` & `targetOptimizer.ts`)
1. **Incomplete CA/Tutorial SGPA Predictor (`predictOngoingSemesterGPA`):**
   - Computes **Min Guaranteed SGPA** (if pending = `0`), **Projected SGPA** (extrapolated from current pace or a user-chosen pending % slider under absolute grading), and **Max Attainable SGPA** (if pending = `100%`).
2. **Target GPA → Color-Coded eCampus CA Marks Matrix (`optimizeOngoingSemesterTargets`):**
   - Uses a multiple-choice knapsack dynamic programming optimizer over discrete feasible grade options per credit-bearing course.
   - Displays an eCampus-style CA table with color-coded cells:
     - **Green:** Already obtained marks (`e.g. 24 / 30`)
     - **Amber (dashed):** Exact target marks needed in pending CA / Tutorial / Lab tests (`e.g. Need 25.5 / 30`)
     - **Red:** Unattainable target under current locked marks

### Productivity & Habit Streak Rules
- **Productivity Score:** `0.40 × TasksScore + 0.30 × HabitsScore + 0.30 × min(StudyHours / 5, 1) × 100`
- **Habit Streaks (`habitStreak.ts`):** Preserves active streaks ending yesterday when today is not yet completed, handles `Daily`, `Weekdays`, `Weekends`, and `Weekly` frequencies in `Asia/Kolkata`, and deduplicates completion dates.

---

## 7. eCampus Portal Integration (`apps/worker`)

### Dual-Portal Authentication (`scrapers/portalAuth.ts`)
1. **Modern `/studzone` (ASP.NET MVC):** `loginToPortal()` extracts `__RequestVerificationToken`, posts `rollno` + `password` + `chkterms=on`, manages cookies via `tough-cookie`.
   - Scrapes: `CAMarksView`, `TimeTable`, `courseplan`, `CATestTimeTable`, `StudentResult.aspx`.
2. **Legacy `/studzone2/` (ASP.NET WebForms):** `loginLegacyToPortal()` extracts `__VIEWSTATE`, `__VIEWSTATEGENERATOR`, `__EVENTVALIDATION`, and `abcd3`, posts `rdolst=S`, `txtusercheck`, `txtpwdcheck`.
   - Scrapes: `AttWfStudCourseSelection.aspx` (`<table id="Prettydatagrid3">`) to populate **exact per-student dynamic credits** for ongoing courses (replacing `isLab ? 2 : 3` fallback).

### Queue & Resilience
- `enqueue_portal_sync(p_user_id, p_trigger, p_delay_seconds)` deduplicates active jobs via unique partial index `uq_sync_jobs_active_user`.
- `claim_next_sync_job(p_worker_id, p_visibility_timeout_secs)` claims jobs atomically with `FOR UPDATE SKIP LOCKED` and recovers stale locks.
- `pg_cron` schedules `schedule_connected_portal_syncs()` every 4 hours (`0 */4 * * *`), staggering jobs by 15 seconds per user.
- Partial fetch failures log a warning and preserve last-known-good records; `source = 'manual'` rows are never overwritten.

---

## 8. Database Schema & Migrations (`supabase/migrations/`)

Applied migrations on `kibqsjaywbgqehuogxwd`:
1. `20261211000001_initial_schema.sql` — 21 normalized tables, constraints, `updated_at` triggers, `handle_new_user()` trigger, indexes.
2. `20261211000002_rls_and_functions.sql` — Row Level Security on all tables + `enqueue_portal_sync` & `claim_next_sync_job` RPCs.
3. `20261211000003_cron_scheduling.sql` — `schedule_connected_portal_syncs()` + conditional `pg_cron` registration.
4. `20261212000001_psg_grading_and_legacy_portal.sql` — Additive PSG Tech grading migration: `subjects.course_type`, nullable pending marks in `assessments`, `ca1_max`/`ca2_max`, `lt1`/`lt2`/`lab_remaining`, `official_internal`/`official_grade`, `assessment_status`, and updated default `grading_schemes` scale.

### Tables Summary
- **Identity & Portal:** `profiles`, `portal_accounts` *(no client RLS — `service_role` only)*, `portal_snapshots`, `sync_jobs`, `sync_history`
- **Academics:** `semesters`, `subjects`, `assessments`, `grading_schemes`, `semester_results`, `subject_results`, `timetable_entries`, `exam_schedules`
- **Productivity:** `tasks`, `task_reminders`, `habits`, `habit_completions`, `study_sessions`, `distractions`, `productivity_logs`, `sticky_notes`

---

## 9. Fastify API Endpoints (`apps/api`, Base: `http://localhost:5000`)

All `/api/*` routes require `Authorization: Bearer <supabase_access_token>`.

- **Health:** `GET /health`
- **Auth:** `GET /api/auth/me`
- **Portal:** `POST /api/portal/connect` (`202`), `DELETE /api/portal/disconnect`, `POST|GET /api/portal/sync` (`202`), `GET /api/portal/status`, `GET /api/portal/synchistory`
- **Academics:** `GET /api/academics/cgpa`, `GET /api/academics/ongoing-prediction`, `GET /api/academics/target-plan?targetGpa=X`, `GET /api/academics/predict`, `GET /api/academics/required`, `POST /api/academics/subjects/:id/recalculate`
- **Analytics:** `GET /api/analytics/swot`

---

## 10. Security Summary

- **AES-256-GCM Random Nonces:** Unique 12-byte random nonce per encrypted value (`v1:<nonce>:<tag>:<cipher>`), eliminating the StudyFlow 1.0 static IV flaw.
- **Zero Client Secrets:** `SUPABASE_SERVICE_ROLE_KEY` and `PORTAL_ENCRYPT_KEY` stay strictly in `apps/api/.env` and `apps/worker/.env`. `apps/web/.env` only uses `VITE_SUPABASE_ANON_KEY`.
- **RLS Isolation:** Verified live with two distinct test users — cross-user reads/deletes return `0` rows, `portal_accounts` is inaccessible to clients, and `source = 'portal'` rows are protected from manual client deletion.
- **Pino Redaction & Rate Limiting:** Authorization headers, passwords, encrypted passwords, and session cookies are redacted from logs; portal connect/sync endpoints are rate-limited.
- **No Demo Account Auto-Seeding:** Legacy `demo@studyflow.app` auto-seeding has been removed.

---

## 11. Verification & Test Results (Observed)

- **`pnpm typecheck`:** `8/8` workspace projects passed strict TypeScript checks.
- **`pnpm lint`:** `0` errors (`1` minor `react-refresh/only-export-components` warning in `AuthContext.tsx`).
- **`pnpm test`:** `41/41` Vitest unit tests passed (`packages/academic-engine`: `28`, `apps/worker`: `6`, `apps/web`: `5`, `apps/api`: `2`).
- **`pnpm build`:** `8/8` workspace projects built cleanly.
- **`pnpm test:e2e`:** `7/7` Playwright Chromium smoke & responsive tests passed.
- **Live Cloud Supabase Verification:** Verified Auth signup trigger, `/api/auth/me`, two-user RLS isolation, `portal_accounts` denial, `/api/academics/cgpa`, `/api/academics/required`, `/api/academics/ongoing-prediction`, `/api/academics/target-plan`, `/api/analytics/swot`, and `enqueue_portal_sync` deduplication.

---

## 12. Local Startup (Windows PowerShell)

```powershell
cd D:\Projects\studyflow-main
pnpm dev
```

Or run `start-studyflow.cmd`.

- **Frontend:** `http://localhost:5173`
- **Fastify API:** `http://localhost:5000` (`GET /health`)
- **Background Worker:** `http://localhost:5001/health`

### Required `.env` Files (already configured locally, never committed)
- `apps/web/.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`
- `apps/api/.env`: `PORT`, `NODE_ENV`, `FRONTEND_URL`, `LOG_LEVEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PORTAL_ENCRYPT_KEY`
- `apps/worker/.env`: `NODE_ENV`, `LOG_LEVEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PORTAL_ENCRYPT_KEY`, `ECAMPUS_BASE_URL`, `WORKER_POLL_INTERVAL_MS`, `WORKER_CONCURRENCY`, `WORKER_HEALTH_PORT`

---

## 13. Known Limitations & Future Roadmap

- **Live eCampus Credentials:** End-to-end live scraping against `ecampus.psgtech.ac.in` awaits manual connection with a real student account at `/dashboard/portal`.
- **Feedback Autofill & `/studzone2/` Completed Results:** Spec documented for porting `Feedback` autofill (`Save_Intermediate` / `Save_EndSem`) and `#PDGCourse` / `#DgResult` historical CGPA parsing from `autoTracc` if desired next.
- **Unconfirmed Institutional Policies (Kept Configurable):** Exact subdivision of lab remaining 40 marks, halfway rounding tie-break policy, independent end-sem pass minimum, `RT/RT1/RT2` rules, and `RA/W/SA` GPA denominator rules.
- **Bundle Optimization:** Switch `EChart.tsx` to selective `echarts/core` imports to reduce the ~1 MB ECharts chunk.
- **Future AI/ML (`services/intelligence/`):** Independent Python + FastAPI service for statistical grade forecasting, personalized study planning, and academic assistance.

---

## 14. Documentation Index (`docs/`)

- `docs/ARCHITECTURE.md` — System architecture & component boundaries
- `docs/DATABASE_SCHEMA.md` — Tables, constraints, and RLS overview
- `docs/API_REFERENCE.md` — Fastify endpoint contracts
- `docs/SECURITY.md` — Encryption, RLS, auth, and logging hardening
- `docs/MIGRATION_GUIDE.md` — Schema migrations & legacy `localStorage` import
- `docs/TESTING.md` — Vitest & Playwright test guide
- `docs/PERFORMANCE_REPORT.md` — Measured Vite bundle sizes & optimizations
- `docs/LOCAL_SETUP_VERIFICATION.md` — Live cloud Supabase setup verification log
- `docs/REFACTORING_AUDIT.md`, `docs/REFACTORING_PROGRESS.md`, `docs/REFACTORING_SUMMARY.md` — StudyFlow 1.0 → 2.0 modernization record
