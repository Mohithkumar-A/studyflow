# StudyFlow 2.0 — Security Architecture

## 1. Portal Credential Encryption (Fixed)

- **Historical Vulnerability:** StudyFlow 1.0 used a single static `ENCRYPT_IV` from `.env` with AES-256-GCM.
- **StudyFlow 2.0 Implementation (`apps/api/src/security/encrypt.ts` & `apps/worker/src/security/decrypt.ts`):**
  - Uses **AES-256-GCM** with a **cryptographically random 96-bit (12-byte) nonce** generated via `crypto.randomBytes(12)` on every encryption call.
  - Versioned payload format: `v1:<nonceHex>:<authTagHex>:<ciphertextHex>`.
  - Authentication tag verification rejects any tampered ciphertext.
  - Stored in `public.portal_accounts`, which has **no client RLS policies** (accessible only via `service_role`).

## 2. Authentication & Row Level Security (RLS)

- **Supabase Auth:** Replaces custom `bcryptjs` + `jsonwebtoken` routes. Supports signup, login, session refresh, and password reset (`resetPasswordForEmail`).
- **Fastify Verification:** `createAuthHook` validates `Authorization: Bearer <jwt>` against `supabaseAdmin.auth.getUser(token)` and sets `request.userId`. Client-supplied `userId` values are never trusted.
- **RLS Enforcement (`supabase/migrations/20261211000002_rls_and_functions.sql`):**
  - Every table has `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
  - Student-owned tables enforce `auth.uid() = user_id` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
  - `timetable_entries`, `exam_schedules`, and `subjects` restrict `DELETE` (and `UPDATE` where applicable) to `source = 'manual'`.
  - `semester_results`, `subject_results`, `portal_snapshots`, `sync_jobs`, and `sync_history` are read-only (`SELECT`) for students and written exclusively by `service_role`.

## 3. API & Logging Hardening

- **Headers & Rate Limiting:** `@fastify/helmet`, strict `CORS` (`FRONTEND_URL`), and `@fastify/rate-limit` (120 req/min global, 10 req/10min on `/api/portal/connect`, 15 req/10min on `/api/portal/sync`).
- **Log Redaction:** Pino redacts `req.headers.authorization`, `*.password`, `*.encrypted_password`, and `*.sessionCookie`.
- **Production Demo Account Removal:** Auto-seeding of `demo@studyflow.app` / `Demo@1234` from `server.js` has been completely eliminated.

