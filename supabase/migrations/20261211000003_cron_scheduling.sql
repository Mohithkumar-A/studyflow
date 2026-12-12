-- StudyFlow 2.0 — Supabase Cron Scheduling for Staggered Portal Sync
-- Schedules connected portal accounts every 4 hours, staggering job start times
-- to avoid simultaneous load spikes on ecampus.psgtech.ac.in.

create or replace function public.schedule_connected_portal_syncs()
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
	v_rec record;
	v_offset integer := 0;
	v_count integer := 0;
begin
	for v_rec in
		select user_id from public.portal_accounts order by last_login_at asc nulls first
	loop
		perform public.enqueue_portal_sync(v_rec.user_id, 'scheduled', v_offset);
		v_offset := v_offset + 15; -- Stagger by 15 seconds per user
		v_count := v_count + 1;
	end loop;
	return v_count;
end;
$$;

-- Register pg_cron job if pg_cron extension is available in this Postgres instance
do $$
begin
	if exists (select 1 from pg_extension where extname = 'pg_cron') then
		perform cron.unschedule('studyflow_portal_sync')
		where exists (select 1 from cron.job where jobname = 'studyflow_portal_sync');

		perform cron.schedule(
			'studyflow_portal_sync',
			'0 */4 * * *',
			$cmd$select public.schedule_connected_portal_syncs();$cmd$
		);
	end if;
exception when others then
	raise notice 'pg_cron not available in current environment; worker fallback scheduler will be used.';
end;
$$;

