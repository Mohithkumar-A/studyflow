-- StudyFlow 2.0 — Auth, Profile & Onboarding Metadata (Additive & Backward-Compatible)
-- IMPORTANT: Existing users default to onboarding_completed = true so they are NOT forced
-- through onboarding again. Newly registered users receive onboarding_completed = false
-- via the updated handle_new_user() trigger below.

alter table public.profiles
	add column if not exists onboarding_completed boolean not null default true,
	add column if not exists onboarding_completed_at timestamptz,
	add column if not exists primary_goal text,
	add column if not exists preferred_focus text;

update public.profiles
set onboarding_completed_at = coalesce(onboarding_completed_at, created_at)
where onboarding_completed = true and onboarding_completed_at is null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
	insert into public.profiles (id, name, email, onboarding_completed)
	values (
		new.id,
		coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)),
		lower(new.email),
		false
	)
	on conflict (id) do nothing;
	return new;
end;
$$;
