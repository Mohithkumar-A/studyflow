import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	calculateCGPA,
	calculateHabitStreak,
	calculateProductivityScore,
	toLocalDateKey,
} from '@studyflow/academic-engine';
import type { Database } from '@studyflow/database';
import { supabase } from '@/lib/supabase';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import {
	findCurrentAndNextClass,
	getDayNameInTimezone,
	getMinutesInTimezone,
} from './dashboardHelpers';
import { GreetingCard, QuoteBanner } from './widgets/HeroWidgets';
import { HabitRingWidget, NextClassWidget, TodayTasksWidget } from './widgets/ActivityWidgets';
import {
	AcademicSnapshotWidget,
	ExamCountdownWidget,
	PortalSyncBadge,
	ProductivityWidget,
} from './widgets/InsightWidgets';

type TaskRow = Database['public']['Tables']['tasks']['Row'];
type HabitRow = Database['public']['Tables']['habits']['Row'] & {
	completions: Array<{ completed_date: string; completed: boolean }>;
	computedStreak: number;
};

export function DashboardPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const today = toLocalDateKey();
	const todayDayName = getDayNameInTimezone(new Date(), 'Asia/Kolkata');
	const nowMinutes = getMinutesInTimezone(new Date(), 'Asia/Kolkata');

	const { data: tasks = [] } = useQuery({
		queryKey: queryKeys.tasks(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('tasks')
				.select('*')
				.eq('user_id', userId)
				.order('completed', { ascending: true })
				.order('due_date', { ascending: true });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: habits = [] } = useQuery({
		queryKey: queryKeys.habits(userId),
		queryFn: async () => {
			const [{ data: hRows, error }, { data: cRows }] = await Promise.all([
				supabase.from('habits').select('*').eq('user_id', userId).order('created_at'),
				supabase.from('habit_completions').select('*').eq('user_id', userId),
			]);
			if (error) throw error;
			return (hRows ?? []).map((h) => {
				const completions = (cRows ?? []).filter((c) => c.habit_id === h.id);
				return {
					...h,
					completions,
					computedStreak: calculateHabitStreak(completions, h.frequency, today),
				};
			});
		},
		enabled: Boolean(userId),
	});

	const { data: timetable = [] } = useQuery({
		queryKey: queryKeys.timetable(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('timetable_entries')
				.select('*')
				.eq('user_id', userId)
				.order('period', { ascending: true });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: studySessions = [] } = useQuery({
		queryKey: queryKeys.studySessionsToday(userId, today),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('study_sessions')
				.select('*')
				.eq('user_id', userId)
				.eq('session_date', today);
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: exams = [] } = useQuery({
		queryKey: queryKeys.examsUpcoming(userId, today),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('exam_schedules')
				.select('*')
				.eq('user_id', userId)
				.gte('exam_date', today)
				.order('exam_date', { ascending: true })
				.limit(5);
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: subjectsSummary = [] } = useQuery({
		queryKey: queryKeys.subjectsSummary(userId),
		queryFn: async () => {
			const [{ data: sRows }, { data: aRows }] = await Promise.all([
				supabase.from('subjects').select('id, name, credits').eq('user_id', userId),
				supabase
					.from('assessments')
					.select('subject_id, grade_points, total_score')
					.eq('user_id', userId),
			]);
			const aMap = new Map((aRows ?? []).map((a) => [a.subject_id, a]));
			return (sRows ?? []).map((s) => {
				const a = aMap.get(s.id);
				return {
					id: s.id,
					name: s.name,
					credits: Number(s.credits),
					totalScore: a ? Number(a.total_score) : null,
					derived: { grade_points: Number(a?.grade_points ?? 0) },
				};
			});
		},
		enabled: Boolean(userId),
	});

	const { data: latestResult = null } = useQuery({
		queryKey: queryKeys.resultsLatest(userId),
		queryFn: async () => {
			const { data } = await supabase
				.from('semester_results')
				.select('semester_index, sem_cgpa')
				.eq('user_id', userId)
				.order('semester_index', { ascending: false })
				.limit(1);
			return data?.[0] ?? null;
		},
		enabled: Boolean(userId),
	});

	const { data: notes = [] } = useQuery({
		queryKey: queryKeys.notesLatest(userId),
		queryFn: async () => {
			const { data } = await supabase
				.from('sticky_notes')
				.select('text, author, category')
				.eq('user_id', userId)
				.order('created_at', { ascending: false })
				.limit(1);
			return data ?? [];
		},
		enabled: Boolean(userId),
	});

	const { data: portalStatus } = useQuery({
		queryKey: queryKeys.portalStatus(userId),
		queryFn: async () => {
			const res = await api.get<{
				isConnected: boolean;
				lastSynced: string | null;
				syncStatus: string;
				recordCounts?: { subjects: number; caMarks: number; timetable: number };
			}>('/api/portal/status');
			return res.data;
		},
		enabled: Boolean(userId),
	});

	const toggleTaskMutation = useMutation({
		mutationFn: async (task: TaskRow) => {
			const { error } = await supabase
				.from('tasks')
				.update({ completed: !task.completed })
				.eq('id', task.id)
				.eq('user_id', userId);
			if (error) throw error;
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) }),
	});

	const toggleHabitMutation = useMutation({
		mutationFn: async (habit: HabitRow) => {
			const existing = habit.completions.find((c) => c.completed_date === today);
			const nextCompleted = !(existing?.completed ?? false);

			await supabase.from('habit_completions').upsert(
				{
					user_id: userId,
					habit_id: habit.id,
					completed_date: today,
					completed: nextCompleted,
				},
				{ onConflict: 'habit_id,completed_date' },
			);

			const updatedCompletions = [
				...habit.completions.filter((c) => c.completed_date !== today),
				{ completed_date: today, completed: nextCompleted },
			];
			const nextStreak = calculateHabitStreak(updatedCompletions, habit.frequency, today);
			await supabase.from('habits').update({ streak: nextStreak }).eq('id', habit.id);
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.habits(userId) }),
	});

	const nextClassStatus = findCurrentAndNextClass(timetable, todayDayName, nowMinutes);
	const studyHoursToday =
		studySessions.reduce((sum, s) => sum + Number(s.duration_minutes), 0) / 60;
	const prod = calculateProductivityScore({
		tasks,
		habits,
		studyHoursToday,
		todayKey: today,
	});
	const currentCGPA = calculateCGPA(subjectsSummary);
	const scoredSubjects = subjectsSummary
		.filter((s) => s.totalScore !== null && s.totalScore > 0)
		.sort((a, b) => (b.totalScore ?? 0) - (a.totalScore ?? 0));
	const topSubject = scoredSubjects[0] ?? null;

	const userName =
		(typeof user?.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
		user?.email?.split('@')[0] ||
		'Student';
	const pendingCount = tasks.filter((t) => !t.completed).length;

	return (
		<div className="space-y-4 sm:space-y-5">
			{/* Widget 1: Greeting */}
			<GreetingCard
				userName={userName}
				pendingCount={pendingCount}
				todayClassCount={nextClassStatus.todayCount}
			/>

			{/* Widget 2: Daily Quote Banner */}
			<QuoteBanner pinnedQuote={notes[0] ?? null} />

			{/* Widgets 3, 4, 5: Schedule & Daily Execution */}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
				<NextClassWidget dayName={todayDayName} status={nextClassStatus} />
				<TodayTasksWidget
					tasks={tasks}
					todayKey={today}
					onToggleTask={(t) => toggleTaskMutation.mutate(t)}
				/>
				<div className="sm:col-span-2 xl:col-span-1">
					<HabitRingWidget
						habits={habits}
						todayKey={today}
						onToggleHabit={(h) => toggleHabitMutation.mutate(h)}
					/>
				</div>
			</div>

			{/* Widgets 6, 7, 8: Performance, Academics & Exams */}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
				<ProductivityWidget
					totalScore={prod.totalScore}
					tasksScore={prod.tasksScore}
					habitsScore={prod.habitsScore}
					studyScore={prod.studyScore}
					studyHoursToday={studyHoursToday}
				/>
				<AcademicSnapshotWidget
					currentCGPA={currentCGPA}
					subjectCount={subjectsSummary.length}
					topSubjectName={topSubject?.name ?? null}
					topSubjectScore={topSubject?.totalScore ?? null}
					latestSemGPA={
						latestResult && 'sem_cgpa' in latestResult && latestResult.sem_cgpa !== null
							? Number(latestResult.sem_cgpa)
							: null
					}
				/>
				<div className="sm:col-span-2 xl:col-span-1">
					<ExamCountdownWidget exams={exams} />
				</div>
			</div>

			{/* Widget 9: eCampus Portal Sync */}
			<PortalSyncBadge
				isConnected={Boolean(portalStatus?.isConnected)}
				lastSynced={portalStatus?.lastSynced ?? null}
				syncStatus={portalStatus?.syncStatus ?? 'idle'}
				recordCounts={portalStatus?.recordCounts}
			/>
		</div>
	);
}
