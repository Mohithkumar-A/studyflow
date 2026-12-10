-- StudyFlow 2.0 — Row Level Security Policies & Atomic Queue Functions

-- ─── Enable RLS on every table ───────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.grading_schemes enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.assessments enable row level security;
alter table public.semester_results enable row level security;
alter table public.subject_results enable row level security;
alter table public.tasks enable row level security;
alter table public.task_reminders enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.study_sessions enable row level security;
alter table public.distractions enable row level security;
alter table public.productivity_logs enable row level security;
alter table public.sticky_notes enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.exam_schedules enable row level security;
alter table public.portal_accounts enable row level security;
alter table public.portal_snapshots enable row level security;
alter table public.sync_jobs enable row level security;
alter table public.sync_history enable row level security;

-- ─── Profiles ────────────────────────────────────────────────────────────────
create policy "profiles_select_own" on public.profiles
	for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
	for update using (auth.uid() = id)
	with check (auth.uid() = id);

-- ─── Standard Student-Owned Tables (Full CRUD scoped to auth.uid()) ──────────
create policy "grading_schemes_own" on public.grading_schemes
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "semesters_own" on public.semesters
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "tasks_own" on public.tasks
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "task_reminders_own" on public.task_reminders
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "habits_own" on public.habits
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "habit_completions_own" on public.habit_completions
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "study_sessions_own" on public.study_sessions
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "distractions_own" on public.distractions
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "productivity_logs_own" on public.productivity_logs
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "sticky_notes_own" on public.sticky_notes
	for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Provenance-Protected Tables (Client cannot mutate portal-sourced rows) ─
create policy "subjects_select_own" on public.subjects
	for select using (auth.uid() = user_id);
create policy "subjects_insert_manual" on public.subjects
	for insert with check (auth.uid() = user_id and source = 'manual');
create policy "subjects_update_manual" on public.subjects
	for update using (auth.uid() = user_id)
	with check (auth.uid() = user_id);
create policy "subjects_delete_manual" on public.subjects
	for delete using (auth.uid() = user_id and source = 'manual');

create policy "assessments_select_own" on public.assessments
	for select using (auth.uid() = user_id);
create policy "assessments_insert_manual" on public.assessments
	for insert with check (auth.uid() = user_id and source = 'manual');
create policy "assessments_update_own" on public.assessments
	for update using (auth.uid() = user_id)
	with check (auth.uid() = user_id);
create policy "assessments_delete_manual" on public.assessments
	for delete using (auth.uid() = user_id and source = 'manual');

create policy "timetable_select_own" on public.timetable_entries
	for select using (auth.uid() = user_id);
create policy "timetable_insert_manual" on public.timetable_entries
	for insert with check (auth.uid() = user_id and source = 'manual');
create policy "timetable_update_manual" on public.timetable_entries
	for update using (auth.uid() = user_id and source = 'manual')
	with check (auth.uid() = user_id and source = 'manual');
create policy "timetable_delete_manual" on public.timetable_entries
	for delete using (auth.uid() = user_id and source = 'manual');

create policy "exams_select_own" on public.exam_schedules
	for select using (auth.uid() = user_id);
create policy "exams_insert_manual" on public.exam_schedules
	for insert with check (auth.uid() = user_id and source = 'manual');
create policy "exams_update_manual" on public.exam_schedules
	for update using (auth.uid() = user_id and source = 'manual')
	with check (auth.uid() = user_id and source = 'manual');
create policy "exams_delete_manual" on public.exam_schedules
	for delete using (auth.uid() = user_id and source = 'manual');

-- ─── Read-Only for Student (Written by Worker / Service Role) ────────────────
create policy "semester_results_select_own" on public.semester_results
	for select using (auth.uid() = user_id);

create policy "subject_results_select_own" on public.subject_results
	for select using (auth.uid() = user_id);

create policy "portal_snapshots_select_own" on public.portal_snapshots
	for select using (auth.uid() = user_id);

create policy "sync_jobs_select_own" on public.sync_jobs
	for select using (auth.uid() = user_id);

create policy "sync_history_select_own" on public.sync_history
	for select using (auth.uid() = user_id);

-- Note: public.portal_accounts intentionally has ZERO client RLS policies.
-- Only service_role (Fastify API & Background Worker) can read/write encrypted credentials.

-- ─── Queue Helper Functions (Service Role) ───────────────────────────────────
create or replace function public.enqueue_portal_sync(
	p_user_id uuid,
	p_trigger text default 'manual',
	p_delay_seconds integer default 0
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
	v_job_id uuid;
begin
	-- Return existing active job if already pending or processing
	select id into v_job_id
	from public.sync_jobs
	where user_id = p_user_id and status in ('pending', 'processing')
	limit 1;

	if v_job_id is not null then
		return v_job_id;
	end if;

	insert into public.sync_jobs (user_id, trigger_type, status, next_run_at)
	values (p_user_id, p_trigger, 'pending', now() + make_interval(secs => p_delay_seconds))
	returning id into v_job_id;

	return v_job_id;
end;
$$;

create or replace function public.claim_next_sync_job(
	p_worker_id text,
	p_visibility_timeout_secs integer default 180
)
returns setof public.sync_jobs
language plpgsql
security definer set search_path = public
as $$
begin
	-- Recover stale locked jobs whose visibility timeout expired
	update public.sync_jobs
	set status = 'pending',
		locked_at = null,
		locked_by = null
	where status = 'processing'
	  and locked_at < now() - make_interval(secs => p_visibility_timeout_secs);

	return query
	with next_job as (
		select id
		from public.sync_jobs
		where status = 'pending'
		  and next_run_at <= now()
		order by next_run_at asc, created_at asc
		limit 1
		for update skip locked
	)
	update public.sync_jobs j
	set status = 'processing',
		locked_at = now(),
		locked_by = p_worker_id,
		started_at = coalesce(j.started_at, now()),
		attempts = j.attempts + 1
	from next_job
	where j.id = next_job.id
	returning j.*;
end;
$$;

