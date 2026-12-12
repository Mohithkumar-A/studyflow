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
- Linked cloud Supabase project (`kibqsjaywbgqehuogxwd`)

## Single-Command Local Startup
Run from the project root (`D:\Projects\studyflow-main`):

```powershell
cd D:\Projects\studyflow-main
pnpm dev
```

Or double-click / run `start-studyflow.cmd`.

### Verified Local URLs
- **Frontend (React + Vite):** `http://localhost:5173`
- **Fastify API:** `http://localhost:5000`
- **Backend Health:** `http://localhost:5000/health`
- **Worker Health:** `http://localhost:5001/health`

## Verification Scripts
- `pnpm typecheck` — Strict TypeScript checks across all workspaces
- `pnpm lint` — ESLint across all TypeScript/TSX sources
- `pnpm test` — Vitest unit test suites
- `pnpm build` — Production builds for packages, API, worker, and web SPA
- `pnpm test:e2e` — Playwright end-to-end smoke tests
