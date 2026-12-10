# StudyFlow 2.0 — Migration Guide (MongoDB & localStorage -> Supabase)

## 1. Database Schema Migration
Apply the version-controlled SQL migrations under `supabase/migrations/` in order:
1. `20261211000001_initial_schema.sql`
2. `20261211000002_rls_and_functions.sql`
3. `20261211000003_cron_scheduling.sql`

Using Supabase CLI:
```powershell
supabase link --project-ref <your-project-ref>
supabase db push
```

## 2. Legacy `localStorage` Data Preservation
StudyFlow 2.0 includes an idempotent client-side migration (`apps/web/src/lib/legacyMigration.ts`) that runs automatically on first sign-in:
- Reads `studyflow_tasks_{id}` and `studyflow_notes_{id}` if present.
- Inserts valid records into Supabase (`tasks`, `sticky_notes`) scoped to the authenticated `auth.uid()`.
- Removes legacy `localStorage` keys **only after confirmed Supabase insertion** and sets `studyflow_v2_migrated_{userId} = "true"`.

## 3. MongoDB -> PostgreSQL Data Migration Process
Because StudyFlow 1.0 stored eCampus credentials using a static AES-GCM IV (`ENCRYPT_IV`), **do not migrate raw `PortalSession` ciphertexts**. Instead:
1. Export `Users`, `Tasks`, `Habits`, `Subjects`, `Timetable`, `ExamCountdowns`, `Distractions`, `StickyNotes`, `ProductivityLogs`, and `SemesterResults` from MongoDB (`mongodump` / `mongoexport`).
2. Create users in Supabase Auth via Admin API (`supabase.auth.admin.createUser`) preserving email and triggering `profiles` creation.
3. Map MongoDB `ObjectId` `userId` -> Supabase `uuid` and insert normalized rows into PostgreSQL tables in a transaction.
4. Prompt portal-connected students to re-enter their eCampus credentials once in `/dashboard/portal` so `apps/api` re-encrypts them using `v1` AES-256-GCM with unique random 96-bit nonces.

## 4. Rollback Strategy
- `studyflow-client/` and `studyflow-server/` legacy directories and `archives/` are preserved until production cutover is verified.
- Always take a `pg_dump` snapshot before applying new migrations to remote Supabase instances.

