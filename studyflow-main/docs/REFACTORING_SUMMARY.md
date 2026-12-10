# StudyFlow 2.0 — Refactoring Summary & Acceptance Verification

## 1. Stack Transformation

| Layer | Original (StudyFlow 1.0) | Refactored (StudyFlow 2.0) |
| :--- | :--- | :--- |
| **Repo Structure** | Separate `studyflow-client/` & `studyflow-server/` | `pnpm` workspace monorepo (`apps/*`, `packages/*`) |
| **Language** | Plain JavaScript (`.js`, `.jsx`) | Strict TypeScript (`.ts`, `.tsx`) |
| **Frontend** | React 18, Vite 6, Tailwind 3, Headless UI, Chart.js, Context + `localStorage` | React 19, Vite 6, Tailwind 4, shadcn/ui + Radix UI, Apache ECharts, TanStack Query, Zustand, RHF + Zod |
| **Backend** | Express.js, Winston + Morgan | Fastify 5, Pino (with redaction), Zod |
| **Database & Auth** | MongoDB + Mongoose, custom JWT + `bcryptjs` | Supabase PostgreSQL + RLS + Supabase Auth + Realtime |
| **Background Sync** | In-process `node-cron` | `pg_cron` + durable `sync_jobs` queue + independent `apps/worker` |
| **Testing** | Missing (`jest` configured, no tests) | Vitest (`17/17` passing) + Playwright E2E spec |

## 2. Resolved Security & Logic Bugs
- **Static AES-GCM IV Eliminated:** Replaced with unique random 96-bit nonces (`crypto.randomBytes(12)`) and versioned `v1:` payloads.
- **Habit Streak Bug Fixed:** `calculateHabitStreak()` preserves active streaks ending yesterday and supports `Daily`, `Weekdays`, `Weekends`, and `Weekly` in `Asia/Kolkata`.
- **Target Grade Feasibility Bug Fixed:** `calculateMinimumRequiredFinal()` checks `rawRequired <= 100` before clamping.
- **Mass Assignment & Demo Credentials Eliminated:** Strict Zod validation, explicit RLS policies, and removal of `demo@studyflow.app` auto-seeding.
- **Unfinished Modules Completed:** `GradesPage`, `AnalyticsPage`, `SwotPage`, `QuotesPage` (routed), and `ForgotPasswordPage` (Supabase Auth).

## 3. Acceptance Criteria Verification

- [x] `pnpm` workspace configured (`pnpm-workspace.yaml`, `pnpm-lock.yaml`).
- [x] React 19 + Vite 6 + Tailwind CSS 4 + shadcn/ui + Radix UI + RHF/Zod + Apache ECharts frontend builds cleanly (`pnpm -r build`).
- [x] Strict TypeScript checking passes across all 8 packages/apps (`pnpm typecheck`).
- [x] Fastify backend (`apps/api`) and independent worker (`apps/worker`) compile and pass unit tests.
- [x] Vitest unit tests pass (`17/17` across `academic-engine`, `api`, `worker`, `web`).
- [x] ESLint passes with `0` errors (`pnpm lint`).
- [x] Static AES-GCM nonce eliminated & tested (`apps/api/src/security/encrypt.test.ts`).
- [x] Academic calculation, habit streak, and SWOT missing-attendance bugs resolved & tested.
- [x] Future AI/ML boundary documented (`services/intelligence/README.md`).
- [ ] **Blocked / Unverified in Local Offline Environment:** Live Supabase SQL migration push, live RLS two-user integration test, live `ecampus.psgtech.ac.in` scraping run, and Playwright browser execution (`pnpm test:e2e`) require a running Supabase instance and/or network credentials.
- [ ] **Legacy Directories Retained Safely:** `studyflow-client/`, `studyflow-server/`, and `archives/` remain untouched until production cutover is approved.

