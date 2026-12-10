# StudyFlow 2.0 — System Architecture

## 1. High-Level Overview

StudyFlow 2.0 is a **Supabase-first modular monorepo** built with `pnpm` workspaces:

```mermaid
flowchart TB
	Student["Student Browser"] -->|"React 19 + TypeScript + Tailwind 4"| Web["apps/web (Vite SPA)"]
	Web -->|"Direct Authorized CRUD + RLS + Realtime"| Supabase["Supabase (PostgreSQL + Auth + Realtime)"]
	Web -->|"Privileged Ops (Portal Connect, Sync, Academics)"| Api["apps/api (Fastify + TypeScript)"]
	Api -->|"Service Role + Auth Verification"| Supabase
	Supabase -->|"pg_cron + sync_jobs Queue"| Worker["apps/worker (Node.js Background Worker)"]
	Worker -->|"Axios + tough-cookie + Cheerio"| Portal["PSG Tech eCampus"]
	Intelligence["services/intelligence (Future Python + FastAPI)"] -.->|"Read-only / JWT Scoped"| Supabase
```

## 2. Component Responsibilities

- **`apps/web` (React 19 + Vite + TypeScript):**
  - Client-side dashboard using TanStack Query for server state, Zustand strictly for transient UI state (sidebar, study timer, selected semester), React Hook Form + Zod for forms, shadcn/ui + Radix UI + Tailwind CSS 4 for UI, and Apache ECharts for visualizations.
  - Communicates directly with Supabase PostgreSQL (protected by RLS) for student-owned productivity CRUD (`tasks`, `habits`, `study_sessions`, `distractions`, `sticky_notes`, manual `timetable_entries` & `exam_schedules`, manual `subjects`).
  - Subscribes selectively to Supabase Realtime (`portal_snapshots`, `sync_jobs`, `tasks`, `habits`) to invalidate TanStack Query caches across devices.
- **`apps/api` (Fastify 5 + TypeScript):**
  - Verifies Supabase JWTs via `supabaseAdmin.auth.getUser(token)` (`middleware/auth.ts`).
  - Handles privileged operations: AES-256-GCM credential encryption (`portal_accounts`), portal connect/disconnect, asynchronous sync job enqueueing (`HTTP 202`), academic calculations, and health checks.
- **`apps/worker` (Independent Node.js Worker):**
  - Polls `claim_next_sync_job()` (`FOR UPDATE SKIP LOCKED` with visibility timeout recovery).
  - Decrypts eCampus credentials in-memory, authenticates with ASP.NET `__RequestVerificationToken`, fetches portal pages in parallel, parses HTML with Cheerio, and idempotently persists normalized data to Supabase while preserving manual records.
- **Shared Packages (`packages/*`):**
  - `@studyflow/config`, `@studyflow/types`, `@studyflow/validation`, `@studyflow/academic-engine`, `@studyflow/database`.

## 3. Security Boundaries

- `portal_accounts` has **zero client RLS policies** — encrypted eCampus credentials never leave the server/worker boundary.
- `SUPABASE_SERVICE_ROLE_KEY` and `PORTAL_ENCRYPT_KEY` are strictly server/worker environment variables.
- Client-side mutations on `timetable_entries`, `exam_schedules`, and `subjects` cannot overwrite or delete `source = 'portal'` rows due to RLS `USING` / `WITH CHECK` policies.

