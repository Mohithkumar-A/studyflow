-- StudyFlow 2.0 — Initial Normalized PostgreSQL Schema
-- All student-owned entities use UUID primary keys and reference auth.users(id).

create extension if not exists "pgcrypto";

-- ─── Reusable updated_at trigger ─────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

-- ─── Profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
	id uuid primary key references auth.users(id) on delete cascade,
	name text not null,
	email text not null unique,
	roll_no text default '',
	program text default '',
	current_semester integer default 1 check (current_semester >= 1 and current_semester <= 12),
	portal_connected boolean not null default false,
	timezone text not null default 'Asia/Kolkata',
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
	before update on public.profiles
	for each row execute function public.set_updated_at();

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
	insert into public.profiles (id, name, email)
	values (
		new.id,
		coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
		lower(new.email)
	)
	on conflict (id) do nothing;
	return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
	after insert on auth.users
	for each row execute function public.handle_new_user();

-- ─── Grading Schemes ─────────────────────────────────────────────────────────
create table if not exists public.grading_schemes (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	name text not null default 'PSG Default',
	semester integer not null default 1 check (semester >= 1 and semester <= 12),
	internal_max numeric(5,2) not null default 50.00 check (internal_max > 0),
	internal_weight numeric(5,2) not null default 40.00 check (internal_weight >= 0 and internal_weight <= 100),
	final_max numeric(5,2) not null default 100.00 check (final_max > 0),
	final_weight numeric(5,2) not null default 60.00 check (final_weight >= 0 and final_weight <= 100),
	components jsonb not null default '[]'::jsonb,
	grade_scale jsonb not null default '[{"min":90,"grade":"O","points":10},{"min":80,"grade":"A+","points":9},{"min":70,"grade":"A","points":8},{"min":60,"grade":"B+","points":7},{"min":50,"grade":"B","points":6},{"min":40,"grade":"C","points":5},{"min":0,"grade":"F","points":0}]'::jsonb,
	is_default boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_grading_schemes_user on public.grading_schemes(user_id, semester);
create trigger trg_grading_schemes_updated_at
	before update on public.grading_schemes
	for each row execute function public.set_updated_at();

-- ─── Semesters ───────────────────────────────────────────────────────────────
create table if not exists public.semesters (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	semester_number integer not null check (semester_number >= 1 and semester_number <= 12),
	label text not null default '',
	is_current boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (user_id, semester_number)
);

create trigger trg_semesters_updated_at
	before update on public.semesters
	for each row execute function public.set_updated_at();

-- ─── Subjects ────────────────────────────────────────────────────────────────
create table if not exists public.subjects (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	semester_id uuid references public.semesters(id) on delete set null,
	semester integer not null default 1 check (semester >= 1 and semester <= 12),
	name text not null,
	code text not null default '',
	credits numeric(4,2) not null default 3.0 check (credits >= 0 and credits <= 20),
	faculty text not null default '',
	is_lab boolean not null default false,
	source text not null default 'manual' check (source in ('manual', 'portal', 'system')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_subjects_user_semester on public.subjects(user_id, semester);
create unique index uq_subjects_user_sem_code
	on public.subjects(user_id, semester, code)
	where code <> '';

create trigger trg_subjects_updated_at
	before update on public.subjects
	for each row execute function public.set_updated_at();

-- ─── Assessments (Marks per Subject) ─────────────────────────────────────────
create table if not exists public.assessments (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	subject_id uuid not null references public.subjects(id) on delete cascade,
	mid1 numeric(6,2) not null default 0 check (mid1 >= 0),
	mid2 numeric(6,2) not null default 0 check (mid2 >= 0),
	tut1 numeric(6,2) not null default 0 check (tut1 >= 0),
	tut2 numeric(6,2) not null default 0 check (tut2 >= 0),
	project numeric(6,2) not null default 0 check (project >= 0),
	assignment numeric(6,2) default null,
	presentation numeric(6,2) default null,
	final_exam numeric(6,2) not null default 0 check (final_exam >= 0 and final_exam <= 100),
	internal_total numeric(6,2) not null default 0,
	internal_converted numeric(6,2) not null default 0,
	final_converted numeric(6,2) not null default 0,
	total_score numeric(6,2) not null default 0,
	grade text not null default 'F',
	grade_points numeric(4,2) not null default 0,
	source text not null default 'manual' check (source in ('manual', 'portal', 'system')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (subject_id)
);

create index idx_assessments_user on public.assessments(user_id);
create trigger trg_assessments_updated_at
	before update on public.assessments
	for each row execute function public.set_updated_at();

-- ─── Semester Results & Subject Results (Historical) ─────────────────────────
create table if not exists public.semester_results (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	semester_index integer not null check (semester_index >= 1 and semester_index <= 12),
	sem_cgpa numeric(4,2),
	total_credits numeric(6,2) not null default 0,
	cumulative_cgpa numeric(4,2),
	scraped_at timestamptz not null default now(),
	source text not null default 'portal' check (source in ('manual', 'portal', 'system')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (user_id, semester_index)
);

create trigger trg_semester_results_updated_at
	before update on public.semester_results
	for each row execute function public.set_updated_at();

create table if not exists public.subject_results (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	semester_result_id uuid not null references public.semester_results(id) on delete cascade,
	code text not null default '',
	name text not null,
	credits numeric(4,2) not null default 0,
	grade text,
	grade_points numeric(4,2),
	total numeric(6,2),
	created_at timestamptz not null default now()
);

create index idx_subject_results_sem on public.subject_results(semester_result_id);
create index idx_subject_results_user on public.subject_results(user_id);

-- ─── Tasks & Task Reminders ──────────────────────────────────────────────────
create table if not exists public.tasks (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	task_name text not null,
	description text not null default '',
	subject text not null default '',
	due_date date,
	due_time text not null default '',
	reminder_frequency text not null default 'once' check (reminder_frequency in ('once', 'daily', 'weekly', 'custom', 'none')),
	completed boolean not null default false,
	ignored boolean not null default false,
	priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_tasks_user_due on public.tasks(user_id, due_date, completed);
create trigger trg_tasks_updated_at
	before update on public.tasks
	for each row execute function public.set_updated_at();

create table if not exists public.task_reminders (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	task_id uuid not null references public.tasks(id) on delete cascade,
	remind_at timestamptz not null,
	sent boolean not null default false,
	created_at timestamptz not null default now()
);

create index idx_task_reminders_pending on public.task_reminders(user_id, sent, remind_at);

-- ─── Habits & Habit Completions ──────────────────────────────────────────────
create table if not exists public.habits (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	name text not null,
	frequency text not null default 'Daily' check (frequency in ('Daily', 'Weekdays', 'Weekends', 'Weekly')),
	streak integer not null default 0 check (streak >= 0),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_habits_user on public.habits(user_id);
create trigger trg_habits_updated_at
	before update on public.habits
	for each row execute function public.set_updated_at();

create table if not exists public.habit_completions (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	habit_id uuid not null references public.habits(id) on delete cascade,
	completed_date date not null,
	completed boolean not null default true,
	created_at timestamptz not null default now(),
	unique (habit_id, completed_date)
);

create index idx_habit_completions_user_date on public.habit_completions(user_id, completed_date desc);

-- ─── Study Sessions, Distractions & Productivity Logs ────────────────────────
create table if not exists public.study_sessions (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	subject text not null default '',
	session_date date not null default current_date,
	duration_minutes integer not null check (duration_minutes >= 1 and duration_minutes <= 1440),
	notes text not null default '',
	created_at timestamptz not null default now()
);

create index idx_study_sessions_user_date on public.study_sessions(user_id, session_date desc);

create table if not exists public.distractions (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	category text not null check (category in ('YouTube', 'Instagram', 'Gaming', 'Social Media', 'Other')),
	minutes integer not null check (minutes >= 1 and minutes <= 1440),
	logged_at timestamptz not null default now(),
	created_at timestamptz not null default now()
);

create index idx_distractions_user_date on public.distractions(user_id, logged_at desc);

create table if not exists public.productivity_logs (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	log_date date not null,
	tasks_score integer not null default 0 check (tasks_score >= 0 and tasks_score <= 100),
	habits_score integer not null default 0 check (habits_score >= 0 and habits_score <= 100),
	study_score integer not null default 0 check (study_score >= 0 and study_score <= 100),
	total_score integer not null default 0 check (total_score >= 0 and total_score <= 100),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	unique (user_id, log_date)
);

create trigger trg_productivity_logs_updated_at
	before update on public.productivity_logs
	for each row execute function public.set_updated_at();

-- ─── Sticky Notes ────────────────────────────────────────────────────────────
create table if not exists public.sticky_notes (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	text text not null,
	author text not null default '',
	category text not null default '',
	color_idx integer not null default 0,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_sticky_notes_user on public.sticky_notes(user_id, created_at desc);
create trigger trg_sticky_notes_updated_at
	before update on public.sticky_notes
	for each row execute function public.set_updated_at();

-- ─── Timetable & Exam Schedules ──────────────────────────────────────────────
create table if not exists public.timetable_entries (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	day text not null check (day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
	period integer not null default 0,
	time_slot text not null default '',
	subject text not null,
	code text not null default '',
	classroom text not null default '',
	faculty text not null default '',
	is_lab boolean not null default false,
	is_continuation boolean not null default false,
	source text not null default 'manual' check (source in ('manual', 'portal')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_timetable_user_day on public.timetable_entries(user_id, day, period);
create trigger trg_timetable_entries_updated_at
	before update on public.timetable_entries
	for each row execute function public.set_updated_at();

create table if not exists public.exam_schedules (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	exam_name text not null,
	subject text not null default '',
	code text not null default '',
	exam_date date not null,
	time_slot text not null default '',
	venue text not null default '',
	slot_no text not null default '',
	notes text not null default '',
	source text not null default 'manual' check (source in ('manual', 'portal')),
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index idx_exam_schedules_user_date on public.exam_schedules(user_id, exam_date asc);
create trigger trg_exam_schedules_updated_at
	before update on public.exam_schedules
	for each row execute function public.set_updated_at();

-- ─── Portal Accounts (Server-Only Encrypted Credentials) ──────────────────────
create table if not exists public.portal_accounts (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null unique references auth.users(id) on delete cascade,
	encrypted_username text not null,
	encrypted_password text not null,
	encryption_version integer not null default 1,
	session_cookie text,
	session_expires_at timestamptz,
	last_login_at timestamptz,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create trigger trg_portal_accounts_updated_at
	before update on public.portal_accounts
	for each row execute function public.set_updated_at();

-- ─── Portal Snapshots (Raw Scraped Cache) ────────────────────────────────────
create table if not exists public.portal_snapshots (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null unique references auth.users(id) on delete cascade,
	last_synced timestamptz,
	sync_status text not null default 'idle' check (sync_status in ('idle', 'syncing', 'success', 'error')),
	student_info jsonb not null default '{}'::jsonb,
	ca_marks jsonb not null default '[]'::jsonb,
	raw_subjects jsonb not null default '[]'::jsonb,
	raw_timetable jsonb not null default '[]'::jsonb,
	raw_exams jsonb not null default '[]'::jsonb,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create trigger trg_portal_snapshots_updated_at
	before update on public.portal_snapshots
	for each row execute function public.set_updated_at();

-- ─── Durable Sync Jobs Queue & Sync History ──────────────────────────────────
create table if not exists public.sync_jobs (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	trigger_type text not null default 'manual' check (trigger_type in ('manual', 'scheduled', 'connect')),
	status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
	attempts integer not null default 0,
	max_attempts integer not null default 3,
	next_run_at timestamptz not null default now(),
	locked_at timestamptz,
	locked_by text,
	error_message text,
	records_fetched integer not null default 0,
	started_at timestamptz,
	completed_at timestamptz,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

-- Deduplicate active sync jobs per user
create unique index uq_sync_jobs_active_user
	on public.sync_jobs(user_id)
	where status in ('pending', 'processing');

create index idx_sync_jobs_poll on public.sync_jobs(status, next_run_at)
	where status = 'pending';

create trigger trg_sync_jobs_updated_at
	before update on public.sync_jobs
	for each row execute function public.set_updated_at();

create table if not exists public.sync_history (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references auth.users(id) on delete cascade,
	job_id uuid references public.sync_jobs(id) on delete set null,
	status text not null check (status in ('success', 'error', 'partial')),
	message text not null default '',
	records_fetched integer not null default 0,
	duration_ms integer not null default 0,
	created_at timestamptz not null default now()
);

create index idx_sync_history_user_time on public.sync_history(user_id, created_at desc);

