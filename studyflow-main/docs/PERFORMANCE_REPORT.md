# StudyFlow 2.0 — Performance Report

## 1. Measured Build & Bundle Metrics (Observed)

Measured on `pnpm -r build` (Vite `v6.4.6`, Node `v24.14.0`):

| Metric | Measured Value | Notes |
| :--- | :--- | :--- |
| **Web Production Build Time** | `15.03s` | Includes `tsc -b` + Vite production bundling |
| **CSS Bundle (`index-*.css`)** | `29.88 kB` (`5.95 kB` gzip) | Tailwind CSS 4 |
| **Main App Chunk (`index-*.js`)** | `676.10 kB` (`200.22 kB` gzip) | React 19 + Supabase + RHF + Zod |
| **ECharts Chunk (`echarts-*.js`)** | `1,036.34 kB` (`343.40 kB` gzip) | Isolated in `manualChunks`; loaded only on chart routes |
| **Router Chunk** | `52.09 kB` (`18.37 kB` gzip) | `react-router-dom` |
| **TanStack Query Chunk** | `41.94 kB` (`12.60 kB` gzip) | `@tanstack/react-query` |
| **Lazy Route Chunks** | `2.65 kB` – `8.55 kB` each | Route-based code splitting across all 13 dashboard pages |
| **Unit Test Suite (`pnpm test`)** | `17/17` passed (~1–2s per package) | Vitest `v3.2.7` |

## 2. Architectural Performance Improvements (Not Live-Benchmarked)

The following improvements are architectural and require a live Supabase + eCampus environment to benchmark end-to-end latency:
- **Asynchronous Portal Sync (`HTTP 202`):** Offloads multi-page eCampus scraping from the API request thread to `apps/worker` via `sync_jobs`.
- **Staggered Cron (`15s` offset per user):** Prevents simultaneous thundering-herd requests to `ecampus.psgtech.ac.in`.
- **TanStack Query + Selective Realtime:** Deduplicates requests and invalidates only affected user-scoped query keys.
- **Future Optimization Opportunity:** Replace full `import * as echarts from 'echarts'` in `EChart.tsx` with selective `echarts/core` component registration (`BarChart`, `LineChart`, `PieChart`) to shrink the `1,036.34 kB` ECharts chunk further.

