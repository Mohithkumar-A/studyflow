import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
	calculateCGPA,
	calculateProductivityScore,
	toLocalDateKey,
} from '@studyflow/academic-engine';
import { supabase } from '@/lib/supabase';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { timeAgo } from '@/lib/utils';

export function DashboardPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const today = toLocalDateKey();

	const { data: tasks = [] } = useQuery({
		queryKey: queryKeys.tasks(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('tasks')
				.select('*')
				.eq('user_id', userId)
				.order('due_date', { ascending: true });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: habits = [] } = useQuery({
		queryKey: queryKeys.habits(userId),
		queryFn: async () => {
			const { data: hRows, error } = await supabase
				.from('habits')
				.select('*')
				.eq('user_id', userId);
			if (error) throw error;
			const { data: cRows } = await supabase
				.from('habit_completions')
				.select('*')
				.eq('user_id', userId);
			return hRows.map((h) => ({
				...h,
				completions: (cRows ?? []).filter((c) => c.habit_id === h.id),
			}));
		},
		enabled: Boolean(userId),
	});

	const { data: studySessions = [] } = useQuery({
		queryKey: queryKeys.studySessions(userId),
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
		queryKey: queryKeys.exams(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('exam_schedules')
				.select('*')
				.eq('user_id', userId)
				.gte('exam_date', today)
				.order('exam_date', { ascending: true })
				.limit(4);
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: subjects = [] } = useQuery({
		queryKey: queryKeys.subjects(userId),
		queryFn: async () => {
			const [{ data: sRows }, { data: aRows }] = await Promise.all([
				supabase.from('subjects').select('id, credits').eq('user_id', userId),
				supabase.from('assessments').select('subject_id, grade_points').eq('user_id', userId),
			]);
			const aMap = new Map((aRows ?? []).map((a) => [a.subject_id, a]));
			return (sRows ?? []).map((s) => ({
				id: s.id,
				credits: Number(s.credits),
				derived: { grade_points: Number(aMap.get(s.id)?.grade_points ?? 0) },
			}));
		},
		enabled: Boolean(userId),
	});

	const { data: portalStatus } = useQuery({
		queryKey: queryKeys.portalStatus(userId),
		queryFn: async () => {
			const res = await api.get<{ isConnected: boolean; lastSynced: string | null; syncStatus: string }>(
				'/api/portal/status',
			);
			return res.data;
		},
		enabled: Boolean(userId),
	});

	const studyHoursToday =
		studySessions.reduce((sum, s) => sum + Number(s.duration_minutes), 0) / 60;
	const prod = calculateProductivityScore({
		tasks,
		habits,
		studyHoursToday,
		todayKey: today,
	});
	const currentCGPA = calculateCGPA(subjects);
	const todayTasks = tasks.filter((t) => t.due_date === today || !t.completed).slice(0, 5);

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-white">Academic Command Center</h1>
					<p className="text-sm text-gray-400">
						Welcome back, {user?.user_metadata?.name || user?.email}
					</p>
				</div>
				<Link to="/dashboard/portal">
					<Badge variant={portalStatus?.isConnected ? 'green' : 'default'}>
						{portalStatus?.isConnected
							? `eCampus Synced · ${timeAgo(portalStatus.lastSynced)}`
							: 'Connect eCampus Portal'}
					</Badge>
				</Link>
			</div>

			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<Card>
					<p className="text-xs text-gray-400">Productivity Score</p>
					<p className="mt-1 text-3xl font-bold text-blue-400">{prod.totalScore}%</p>
					<p className="mt-1 text-xs text-gray-500">
						Tasks {prod.tasksScore}% · Habits {prod.habitsScore}% · Study {prod.studyScore}%
					</p>
				</Card>
				<Card>
					<p className="text-xs text-gray-400">Estimated CGPA</p>
					<p className="mt-1 text-3xl font-bold text-emerald-400">{currentCGPA.toFixed(2)}</p>
					<p className="mt-1 text-xs text-gray-500">{subjects.length} tracked subjects</p>
				</Card>
				<Card>
					<p className="text-xs text-gray-400">Study Hours Today</p>
					<p className="mt-1 text-3xl font-bold text-purple-400">
						{studyHoursToday.toFixed(1)}h
					</p>
					<p className="mt-1 text-xs text-gray-500">Target: 5.0h daily</p>
				</Card>
				<Card>
					<p className="text-xs text-gray-400">Active Habits</p>
					<p className="mt-1 text-3xl font-bold text-amber-400">{habits.length}</p>
					<p className="mt-1 text-xs text-gray-500">Synced across devices</p>
				</Card>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Priority &amp; Today&apos;s Tasks</CardTitle>
						<Link to="/dashboard/tasks" className="text-xs text-blue-400 hover:underline">
							View all
						</Link>
					</CardHeader>
					{todayTasks.length === 0 ? (
						<p className="text-sm text-gray-500">No pending tasks. Enjoy the clear slate!</p>
					) : (
						<ul className="space-y-2">
							{todayTasks.map((t) => (
								<li
									key={t.id}
									className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-950/60 px-3 py-2 text-sm"
								>
									<span className={t.completed ? 'line-through text-gray-500' : 'text-gray-200'}>
										{t.task_name}
									</span>
									<Badge
										variant={
											t.priority === 'high' ? 'red' : t.priority === 'medium' ? 'amber' : 'default'
										}
									>
										{t.priority}
									</Badge>
								</li>
							))}
						</ul>
					)}
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Upcoming Examinations</CardTitle>
						<Link to="/dashboard/exams" className="text-xs text-blue-400 hover:underline">
							Manage
						</Link>
					</CardHeader>
					{exams.length === 0 ? (
						<p className="text-sm text-gray-500">No upcoming exams scheduled.</p>
					) : (
						<ul className="space-y-2">
							{exams.map((ex) => (
								<li
									key={ex.id}
									className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-950/60 px-3 py-2 text-sm"
								>
									<div>
										<p className="font-medium text-gray-200">{ex.exam_name}</p>
										<p className="text-xs text-gray-500">
											{ex.exam_date} {ex.time_slot && `· ${ex.time_slot}`}
										</p>
									</div>
									<Badge variant={ex.source === 'portal' ? 'purple' : 'blue'}>{ex.source}</Badge>
								</li>
							))}
						</ul>
					)}
				</Card>
			</div>
		</div>
	);
}

