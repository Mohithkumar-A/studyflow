import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';

/**
 * Subscribes selectively to Supabase Realtime updates for portal sync status,
 * tasks, habits, and exam schedules, invalidating TanStack Query caches cleanly.
 */
export function useSupabaseRealtime(userId: string | undefined) {
	const queryClient = useQueryClient();

	useEffect(() => {
		if (!userId) return;

		const channel = supabase
			.channel(`studyflow-user-${userId}`)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'portal_snapshots', filter: `user_id=eq.${userId}` },
				() => {
					void queryClient.invalidateQueries({ queryKey: queryKeys.portalStatus(userId) });
					void queryClient.invalidateQueries({ queryKey: queryKeys.portalSnapshot(userId) });
					void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) });
					void queryClient.invalidateQueries({ queryKey: queryKeys.timetable(userId) });
					void queryClient.invalidateQueries({ queryKey: queryKeys.exams(userId) });
					void queryClient.invalidateQueries({ queryKey: queryKeys.results(userId) });
				},
			)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'sync_jobs', filter: `user_id=eq.${userId}` },
				() => {
					void queryClient.invalidateQueries({ queryKey: queryKeys.portalStatus(userId) });
					void queryClient.invalidateQueries({ queryKey: queryKeys.syncHistory(userId) });
				},
			)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${userId}` },
				() => {
					void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) });
				},
			)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'habits', filter: `user_id=eq.${userId}` },
				() => {
					void queryClient.invalidateQueries({ queryKey: queryKeys.habits(userId) });
				},
			)
			.subscribe();

		return () => {
			void supabase.removeChannel(channel);
		};
	}, [userId, queryClient]);
}

