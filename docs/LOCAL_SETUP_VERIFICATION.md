# StudyFlow 2.0 — Local Setup & Runtime Verification Report

> **Verified Project Root:** `D:\Projects\studyflow-main`  
> **Cloud Supabase Project:** `studyflow` (`kibqsjaywbgqehuogxwd`)  
> **Verification Date:** 2026-12-11

---

## A. Setup Status

| Component | Status | Verification Evidence |
| :--- | :---: | :--- |
| **Project Root & Monorepo** | **Operational** | `pnpm-workspace.yaml`, `apps/{web,api,worker}`, `packages/*` verified in `D:\Projects\studyflow-main\studyflow-main` |
| **Dependencies** | **Operational** | `pnpm install --frozen-lockfile` succeeded; `@playwright/test` + Chromium installed |
| **Supabase Cloud Link** | **Operational** | `npx supabase link --project-ref kibqsjaywbgqehuogxwd` linked inside active root |
| **Database Migrations** | **Operational** | `20261211000001`, `20261211000002`, `20261211000003` applied via `npx supabase db push --remote` and verified via `migration list --remote` |
| **Environment Variables** | **Operational** | `apps/web/.env`, `apps/api/.env`, `apps/worker/.env` configured for `kibqsjaywbgqehuogxwd` with shared 256-bit `PORTAL_ENCRYPT_KEY` |
| **TypeScript & Lint** | **Operational** | `pnpm typecheck` (8/8 passed), `pnpm lint` (0 errors, 1 warning) |
| **Unit & E2E Tests** | **Operational** | `pnpm test` (17/17 Vitest passed), `pnpm test:e2e` (3/3 Playwright Chromium passed) |
| **Production Build** | **Operational** | `pnpm build` (8/8 workspace packages/apps built cleanly) |
| **React Frontend (`:5173`)** | **Running** | `http://localhost:5173/` returned HTTP `200` |
| **Fastify API (`:5000`)** | **Running** | `GET http://localhost:5000/health` returned `{"status":"ok","version":"2.0.0"}` |
| **Background Worker (`:5001`)** | **Running** | `GET http://localhost:5001/health` returned `{"status":"ok","activeJobs":0}` |
| **Auth, RLS & Queue** | **Verified Live** | Verified `handle_new_user` trigger, `/api/auth/me` (`401` unauth / `200` auth), cross-user RLS isolation, `portal_accounts` denial, `/api/academics/*`, `/api/analytics/swot`, and `enqueue_portal_sync` deduplication |

---

## B. Issues Resolved

1. **Nested Project Root & Missing Migration Detection:**
   - *Cause:* `supabase link` had been run in the parent folder `D:\Projects\studyflow-main` (which had no `migrations/`), while the actual StudyFlow 2.0 monorepo and `supabase/migrations/` live in `D:\Projects\studyflow-main\studyflow-main`.
   - *Fix:* Linked `D:\Projects\studyflow-main\studyflow-main` to `kibqsjaywbgqehuogxwd` and applied all 3 migrations to the remote production database.
2. **Missing `.env` Files:**
   - *Cause:* Only `.env.example` existed; `apps/web`, `apps/api`, and `apps/worker` lacked `.env` files.
   - *Fix:* Retrieved the project's `anon` and `service_role` keys via Supabase CLI, generated a 256-bit `PORTAL_ENCRYPT_KEY`, and wrote `apps/web/.env`, `apps/api/.env`, and `apps/worker/.env`.
3. **Playwright E2E Readiness:**
   - *Cause:* `@playwright/test` and Chromium binaries were not yet installed.
   - *Fix:* Installed `@playwright/test` (`1.66.0`) and Chromium, and verified `pnpm test:e2e` (`3/3` passed).
4. **Windows One-Command Startup:**
   - *Fix:* Verified `pnpm dev` starts Web, API, and Worker concurrently in Windows PowerShell, and added `start-studyflow.cmd` at the project root.

---

## C. Remaining Limitations

- **Live `ecampus.psgtech.ac.in` Portal Sync:** Not executed with a real student account because no live student credentials were provided; the portal authentication, encryption, queue, and HTML parsers are verified via unit tests and live queue RPC tests, and are ready for manual connection in `/dashboard/portal`.
- **Authenticated Dashboard E2E:** `tests/e2e/studyflow.spec.ts` covers public routing and auth-guard redirects; authenticated CRUD, RLS, and Fastify API integration were verified via an isolated Node.js test script against live Supabase (test users deleted on completion).

