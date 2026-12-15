import { Link } from 'react-router-dom';
import { CalendarClock, Check, Flame, MapPin } from 'lucide-react';
import type { Database } from '@studyflow/database';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { NextClassStatus } from '../dashboardHelpers';
import { ProgressRing } from './ProgressRing';

type TaskRow = Database['public']['Tables']['tasks']['Row'];
type HabitRow = Database['public']['Tables']['habits']['Row'] & {
	completions: Array<{ completed_date: string; completed: boolean }>;
	computedStreak: number;
};

export function NextClassWidget({
	dayName,
	status,
}: {
	dayName: string;
	status: NextClassStatus;
}) {
	const active = status.current ?? status.next;

	return (
		<Card className="flex flex-col justify-between">
			<div>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<CalendarClock className="h-4 w-4 text-blue-400" />
						<span>Next Class</span>
					</CardTitle>
					<Link to="/dashboard/timetable" className="text-xs text-blue-400 hover:underline">
						Timetable
					</Link>
				</CardHeader>

				{active ? (
					<div className="space-y-2.5 rounded-xl border border-gray-800 bg-gray-950/60 p-3.5">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<Badge variant={status.current ? 'green' : 'blue'}>
								{status.current ? 'Happening Now' : 'Up Next'}
							</Badge>
							<span className="text-xs font-medium text-gray-400">{active.time_slot}</span>
						</div>

						<p className="line-clamp-2 text-sm font-semibold text-white">{active.subject}</p>

						<div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
							{active.code && <Badge>{active.code}</Badge>}
							{active.is_lab && <Badge variant="purple">Lab</Badge>}
							{active.classroom && (
								<span className="inline-flex items-center gap-1">
									<MapPin className="h-3 w-3" />
									{active.classroom}
								</span>
							)}
						</div>
					</div>
				) : (
					<div className="rounded-xl border border-gray-800 bg-gray-950/40 p-4 text-xs text-gray-400">
						{status.todayCount > 0
							? `All ${status.todayCount} classes for ${dayName} are wrapped up.`
							: `No classes scheduled for ${dayName}.`}
					</div>
				)}
			</div>

			<p className="mt-3 text-xs text-gray-500">
				{status.remainingCount > 0
					? `${status.remainingCount} more ${status.remainingCount === 1 ? 'class' : 'classes'} remaining today`
					: `${dayName} schedule`}
			</p>
		</Card>
	);
}

export function TodayTasksWidget({
	tasks,
	todayKey,
	onToggleTask,
}: {
	tasks: TaskRow[];
	todayKey: string;
	onToggleTask: (task: TaskRow) => void;
}) {
	const visibleTasks = tasks.filter((t) => t.due_date === todayKey || !t.completed).slice(0, 4);
	const completedToday = tasks.filter((t) => t.due_date === todayKey && t.completed).length;
	const totalToday = tasks.filter((t) => t.due_date === todayKey).length;

	return (
		<Card className="flex flex-col justify-between">
			<div>
				<CardHeader>
					<CardTitle>Today&apos;s Tasks</CardTitle>
					<Link to="/dashboard/tasks" className="text-xs text-blue-400 hover:underline">
						View all
					</Link>
				</CardHeader>

				{visibleTasks.length === 0 ? (
					<p className="text-xs text-gray-400">No pending tasks. Enjoy the clear slate!</p>
				) : (
					<ul className="space-y-2">
						{visibleTasks.map((t) => (
							<li
								key={t.id}
								className="flex items-center justify-between gap-2.5 rounded-xl border border-gray-800 bg-gray-950/60 px-3 py-2 text-xs"
							>
								<div className="flex min-w-0 flex-1 items-center gap-2.5">
									<button
										type="button"
										aria-label={`Toggle ${t.task_name}`}
										onClick={() => onToggleTask(t)}
										className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
											t.completed
												? 'border-emerald-500 bg-emerald-500 text-white'
												: 'border-gray-600 hover:border-blue-400'
										}`}
									>
										{t.completed && <Check className="h-3 w-3" />}
									</button>
									<span
										className={`truncate font-medium ${
											t.completed ? 'text-gray-500 line-through' : 'text-gray-200'
										}`}
									>
										{t.task_name}
									</span>
								</div>
								<Badge
									className="shrink-0"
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
			</div>

			<p className="mt-3 text-xs text-gray-500">
				{totalToday > 0
					? `${completedToday} of ${totalToday} due today completed`
					: `${tasks.filter((t) => !t.completed).length} pending overall`}
			</p>
		</Card>
	);
}

export function HabitRingWidget({
	habits,
	todayKey,
	onToggleHabit,
}: {
	habits: HabitRow[];
	todayKey: string;
	onToggleHabit: (habit: HabitRow) => void;
}) {
	const doneCount = habits.filter((h) =>
		h.completions.some((c) => c.completed_date === todayKey && c.completed),
	).length;
	const pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

	return (
		<Card className="flex flex-col justify-between">
			<div>
				<CardHeader>
					<CardTitle>Habit Ring</CardTitle>
					<Link to="/dashboard/habits" className="text-xs text-blue-400 hover:underline">
						Manage
					</Link>
				</CardHeader>

				{habits.length === 0 ? (
					<p className="text-xs text-gray-400">
						No habits created yet. Add one to build daily consistency.
					</p>
				) : (
					<div className="flex flex-col items-center gap-4 sm:flex-row">
						<ProgressRing
							value={pct}
							size={88}
							strokeWidth={8}
							color="#a855f7"
							label={`${doneCount}/${habits.length}`}
						/>
						<ul className="w-full min-w-0 flex-1 space-y-1.5">
							{habits.slice(0, 3).map((h) => {
								const done = h.completions.some(
									(c) => c.completed_date === todayKey && c.completed,
								);
								return (
									<li key={h.id}>
										<button
											type="button"
											onClick={() => onToggleHabit(h)}
											className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-800 bg-gray-950/60 px-2.5 py-1.5 text-left text-xs transition-colors hover:border-gray-700"
										>
											<span
												className={`truncate ${
													done ? 'text-purple-300 line-through' : 'text-gray-200'
												}`}
											>
												{h.name}
											</span>
											<span className="inline-flex shrink-0 items-center gap-0.5 text-amber-400">
												<Flame className="h-3 w-3" />
												{h.computedStreak}
											</span>
										</button>
									</li>
								);
							})}
						</ul>
					</div>
				)}
			</div>

			<p className="mt-3 text-xs text-gray-500">
				{doneCount === habits.length && habits.length > 0
					? 'All habits checked off today!'
					: 'Tap a habit to check off today'}
			</p>
		</Card>
	);
}
