# StudyFlow 2.0 — Database Schema (`Supabase PostgreSQL`)

All migrations live in `supabase/migrations/`:
1. `20261211000001_initial_schema.sql` — Normalized tables, constraints, triggers, indexes.
2. `20261211000002_rls_and_functions.sql` — Row Level Security policies + `enqueue_portal_sync` & `claim_next_sync_job`.
3. `20261211000003_cron_scheduling.sql` — `pg_cron` 4-hour staggered scheduler (`schedule_connected_portal_syncs`).

## Tables Overview

| Table | Purpose | Provenance / Ownership |
| :--- | :--- | :--- |
| `profiles` | Student profile & `portal_connected` flag | `id = auth.uid()` |
| `semesters` | Semester metadata | `user_id = auth.uid()` |
| `subjects` | Enrolled & manual courses | `source`: `manual \| portal \| system` |
| `assessments` | Marks (`mid1`, `mid2`, `tut1`, `tut2`, `project`, `final_exam`) & derived grades | 1:1 with `subjects` |
| `grading_schemes` | Configurable internal/final weights & grade bands | `user_id = auth.uid()` |
| `semester_results` | Historical semester GPA & cumulative CGPA | Read-only for student; written by worker |
| `subject_results` | Individual historical subject grades | FK -> `semester_results` |
| `tasks` & `task_reminders` | Personal tasks, priorities & reminders | `user_id = auth.uid()` |
| `habits` & `habit_completions` | Habits & daily completion log (`unique(habit_id, completed_date)`) | `user_id = auth.uid()` |
| `study_sessions` | Focus timer & manual study logs | `user_id = auth.uid()` |
| `distractions` | Categorized distraction minutes | `user_id = auth.uid()` |
| `productivity_logs` | Daily productivity scores (`unique(user_id, log_date)`) | `user_id = auth.uid()` |
| `sticky_notes` | Motivation board notes | `user_id = auth.uid()` |
| `timetable_entries` | Weekly classes (`is_lab`, `is_continuation`) | `source`: `manual \| portal` |
| `exam_schedules` | CA tests & manual exams | `source`: `manual \| portal` |
| `portal_accounts` | Server-only AES-256-GCM encrypted credentials | **No client RLS** (`service_role` only) |
| `portal_snapshots` | Raw JSONB portal cache & `sync_status` | Read-only for student |
| `sync_jobs` | Durable job queue with `uq_sync_jobs_active_user` deduplication | Read-only for student |
| `sync_history` | Historical sync logs & durations | Read-only for student |

