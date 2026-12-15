import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Play, Pause, RotateCcw, Save } from 'lucide-react';
import {
	analyzeProcrastination,
	calculateProductivityScore,
	toLocalDateKey,
} from '@studyflow/academic-engine';
import { studySessionInputSchema, type StudySessionInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { useUiStore } from '@/stores/useUiStore';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { EChart } from '@/components/ui/EChart';

export function ProductivityPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const today = toLocalDateKey();

	const {
		studyTimerRunning,
		studyTimerSeconds,
		studyTimerSubject,
		startTimer,
		pauseTimer,
		resetTimer,
		tickTimer,
	} = useUiStore();

	useEffect(() => {
		if (!studyTimerRunning) return;
		const id = setInterval(() => tickTimer(), 1000);
		return () => clearInterval(id);
	}, [studyTimerRunning, tickTimer]);

	const { data: sessions = [] } = useQuery({
		queryKey: queryKeys.studySessions(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('study_sessions')
				.select('*')
				.eq('user_id', userId)
				.order('session_date', { ascending: false })
				.limit(30);
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { data: tasks = [] } = useQuery({
		queryKey: queryKeys.tasks(userId),
		queryFn: async () => {
			const { data } = await supabase.from('tasks').select('*').eq('user_id', userId);
			return data ?? [];
		},
		enabled: Boolean(userId),
	});

	const { data: habits = [] } = useQuery({
		queryKey: queryKeys.habits(userId),
		queryFn: async () => {
			const [{ data: h }, { data: c }] = await Promise.all([
				supabase.from('habits').select('*').eq('user_id', userId),
				supabase.from('habit_completions').select('*').eq('user_id', userId),
			]);
			return (h ?? []).map((row) => ({
				...row,
				completions: (c ?? []).filter((x) => x.habit_id === row.id),
			}));
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<StudySessionInput>({
		resolver: zodResolver(studySessionInputSchema),
		defaultValues: { subject: 'General', duration_minutes: 45, notes: '' },
	});

	const logSession = useMutation({
		mutationFn: async (values: StudySessionInput) => {
			const { error } = await supabase.from('study_sessions').insert({
				user_id: userId,
				subject: values.subject,
				duration_minutes: values.duration_minutes,
				session_date: values.session_date || today,
				notes: values.notes ?? '',
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.studySessions(userId) });
			reset();
			toast.success('Study session saved');
		},
	});

	const studyHoursToday =
		sessions
			.filter((s) => s.session_date === today)
			.reduce((sum, s) => sum + s.duration_minutes, 0) / 60;

	const score = calculateProductivityScore({ tasks, habits, studyHoursToday, todayKey: today });
	const insights = analyzeProcrastination(tasks, habits);

	const formattedTimer = `${String(Math.floor(studyTimerSeconds / 3600)).padStart(2, '0')}:${String(
		Math.floor((studyTimerSeconds % 3600) / 60),
	).padStart(2, '0')}:${String(studyTimerSeconds % 60).padStart(2, '0')}`;

	const chartDates = [...new Set(sessions.map((s) => s.session_date))].sort().slice(-7);
	const chartHours = chartDates.map((d) =>
		Number(
			(
				sessions
					.filter((s) => s.session_date === d)
					.reduce((sum, s) => sum + s.duration_minutes, 0) / 60
			).toFixed(2),
		),
	);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-white">Productivity &amp; Study Focus</h1>
				<p className="text-sm text-gray-400">
					Today&apos;s Score: <strong className="text-blue-400">{score.totalScore}%</strong> (40%
					Tasks + 30% Habits + 30% Study)
				</p>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card className="space-y-4">
					<CardHeader>
						<CardTitle>Focus Timer ({studyTimerSubject})</CardTitle>
						<Badge variant="blue">{studyHoursToday.toFixed(1)}h today</Badge>
					</CardHeader>
					<p className="font-mono text-4xl font-bold text-white">{formattedTimer}</p>
					<div className="flex flex-wrap gap-2">
						{!studyTimerRunning ? (
							<Button onClick={() => startTimer(studyTimerSubject)}>
								<Play className="h-4 w-4" />
								Start
							</Button>
						) : (
							<Button variant="secondary" onClick={pauseTimer}>
								<Pause className="h-4 w-4" />
								Pause
							</Button>
						)}
						<Button variant="ghost" onClick={resetTimer}>
							<RotateCcw className="h-4 w-4" />
							Reset
						</Button>
						{studyTimerSeconds >= 60 && (
							<Button
								variant="secondary"
								onClick={() => {
									logSession.mutate({
										subject: studyTimerSubject,
										duration_minutes: Math.max(1, Math.round(studyTimerSeconds / 60)),
										notes: 'Logged from focus timer',
									});
									resetTimer();
								}}
							>
								<Save className="h-4 w-4" />
								Save Session
							</Button>
						)}
					</div>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Log Study Session Manually</CardTitle>
					</CardHeader>
					<form onSubmit={handleSubmit((v) => logSession.mutate(v))} className="space-y-3">
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Input placeholder="Subject" {...register('subject')} />
							<Input type="number" min={1} placeholder="Minutes" {...register('duration_minutes')} />
						</div>
						<Input placeholder="Notes (optional)" {...register('notes')} />
						<Button type="submit" className="w-full">
							Save Study Log
						</Button>
					</form>
				</Card>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Recent Study Hours</CardTitle>
					</CardHeader>
					{chartDates.length === 0 ? (
						<p className="text-sm text-gray-500">Log a study session to view your trend.</p>
					) : (
						<EChart
							ariaLabel="Recent study hours bar chart"
							height={240}
							option={{
								tooltip: { trigger: 'axis' },
								xAxis: { type: 'category', data: chartDates, axisLabel: { color: '#9ca3af' } },
								yAxis: { type: 'value', axisLabel: { color: '#9ca3af' } },
								series: [
									{
										type: 'bar',
										data: chartHours,
										itemStyle: { color: '#3b82f6', borderRadius: [6, 6, 0, 0] },
									},
								],
							}}
						/>
					)}
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Procrastination Pattern Detector</CardTitle>
					</CardHeader>
					{insights.length === 0 ? (
						<p className="text-sm text-gray-500">
							No procrastination bottlenecks detected in the last 14 days.
						</p>
					) : (
						<ul className="space-y-3">
							{insights.map((ins, i) => (
								<li key={i} className="rounded-xl border border-gray-800 bg-gray-950/70 p-3">
									<div className="flex flex-wrap items-center justify-between gap-2">
										<span className="text-sm font-semibold text-white">{ins.title}</span>
										<Badge variant={ins.severity === 'high' ? 'red' : 'amber'}>
											{ins.severity}
										</Badge>
									</div>
									<p className="mt-1 text-xs text-gray-300">{ins.message}</p>
									<p className="mt-1 text-xs text-blue-400">{ins.recommendation}</p>
								</li>
							))}
						</ul>
					)}
				</Card>
			</div>
		</div>
	);
}

