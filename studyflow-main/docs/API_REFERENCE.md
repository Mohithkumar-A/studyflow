# StudyFlow 2.0 — Fastify API Reference

Base URL: `http://localhost:5000`  
Authentication: `Authorization: Bearer <supabase_access_token>` (required on all `/api/*` routes).

## Health
- `GET /health` — Checks Fastify & Supabase connectivity. Returns `200` `{ status: "ok", timestamp, version: "2.0.0" }` or `503` if degraded.

## Auth
- `GET /api/auth/me` — Returns authenticated user's `profiles` row.

## eCampus Portal (Rate-Limited)
- `POST /api/portal/connect` — Body `{ username, password }`. Encrypts credentials with AES-256-GCM (random 96-bit nonce), stores in `portal_accounts`, enqueues initial sync job, returns `202` `{ message, jobId, status: "pending" }`.
- `DELETE /api/portal/disconnect` — Removes `portal_accounts`, `portal_snapshots`, and `source = 'portal'` timetable/exam rows; preserves manual records.
- `POST /api/portal/sync` (and `GET /api/portal/sync`) — Enqueues deduplicated sync job, returns `202` `{ message, jobId, status: "pending" }`.
- `GET /api/portal/status` — Returns `{ isConnected, lastSynced, syncStatus, studentInfo, activeJob, recordCounts }`.
- `GET /api/portal/synchistory` — Returns last 15 `sync_history` records.

## Academics
- `GET /api/academics/cgpa?semester=N` — Returns `{ cgpa, totalCredits, subjectCount, semester }`.
- `GET /api/academics/predict?subjectId=<uuid>&expectedFinal=<0-100>` — Returns `{ currentCGPA, predictedCGPA, difference }`.
- `GET /api/academics/required?subjectId=<uuid>&targetGrade=<O|A+|A|B+|B|C>` — Returns `{ subject, targetGrade, targetTotal, rawRequiredMarks, requiredFinalMarks, feasible, achievedAlready, currentTotal }`.
- `POST /api/academics/subjects/:id/recalculate` — Recalculates and persists derived grades for subject `:id`.

## Analytics
- `GET /api/analytics/swot` — Returns deterministic `{ swot: { strengths, weaknesses, opportunities, threats } }`.

