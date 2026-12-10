# StudyFlow 2.0 — Academic Command Center

Modernized full-stack student productivity and academic intelligence platform for **PSG College of Technology** students.

## Tech Stack
- **Monorepo:** `pnpm` workspaces (`apps/*`, `packages/*`)
- **Frontend (`apps/web`):** React 19, TypeScript, Vite 6, Tailwind CSS 4, shadcn/ui + Radix UI, TanStack Query, Zustand, React Hook Form + Zod, Apache ECharts
- **Backend (`apps/api`):** Fastify 5, TypeScript, Pino, Zod, AES-256-GCM (random 96-bit nonce)
- **Worker (`apps/worker`):** Independent Node.js background worker with Axios + `tough-cookie` + Cheerio
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), Supabase Realtime, `pg_cron` + durable `sync_jobs` queue
- **Testing & Quality:** Vitest, Playwright, ESLint, Prettier, strict TypeScript

## Prerequisites
- Node.js `>= 22`
- `pnpm` (`>= 10`)
- Supabase project (local via Supabase CLI or hosted)

## Setup & Local Development
1. **Install dependencies:**
   ```powershell
   pnpm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` (and configure `apps/web/.env`, `apps/api/.env`, `apps/worker/.env` as needed).
3. **Apply Supabase migrations:**
   Run the SQL files in `supabase/migrations/` against your Supabase PostgreSQL instance.
4. **Start all services:**
   ```powershell
   pnpm dev
   ```
   Or individually:
   - `pnpm dev:web` (`http://localhost:5173`)
   - `pnpm dev:api` (`http://localhost:5000`)
   - `pnpm dev:worker` (health check on `http://localhost:5001/health`)

## Verification Scripts
- `pnpm typecheck` — Strict TypeScript checks across all workspaces
- `pnpm lint` — ESLint across all TypeScript/TSX sources
- `pnpm test` — Vitest unit test suites
- `pnpm build` — Production builds for packages, API, worker, and web SPA
- `pnpm test:e2e` — Playwright end-to-end tests

