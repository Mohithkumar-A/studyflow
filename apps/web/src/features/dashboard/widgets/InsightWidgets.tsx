import { Link } from 'react-router-dom';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { GraduationCap, Radio } from 'lucide-react';
import type { Database } from '@studyflow/database';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { timeAgo } from '@/lib/utils';
import { ProgressRing } from './ProgressRing';

type ExamRow = Database['public']['Tables']['exam_schedules']['Row'];

export function ProductivityWidget({
	totalScore,
	tasksScore,
	habitsScore,
	studyScore,
	studyHoursToday,
}: {
	totalScore: number;
	tasksScore: number;
	habitsScore: number;
	studyScore: number;
	studyHoursToday: number;
}) {
	const ringColor =
		totalScore >= 75 ? '#10b981' : totalScore >= 45 ? '#3b82f6' : '#f59e0b';
	const bars = [
		{ label: 'Tasks (40%)', value: tasksScore, color: 'bg-blue-500' },
		{ label: 'Habits (30%)', value: habitsScore, color: 'bg-purple-500' },
		{ label: 'Study (30%)', value: studyScore, color: 'bg-emerald-500' },
	];

	return (
		<Card className="flex flex-col justify-between">
			<div>
				<CardHeader>
					<CardTitle>Productivity Score</CardTitle>
					<Link to="/dashboard/productivity" className="text-xs text-blue-400 hover:underline">
						Focus Timer
					</Link>
				</CardHeader>

				<div className="flex flex-col items-center gap-4 sm:flex-row">
					<ProgressRing
						value={totalScore}
						size={88}
						strokeWidth={8}
						color={ringColor}
						label={`${studyHoursToday.toFixed(1)}h study`}
					/>

					<div className="w-full min-w-0 flex-1 space-y-2">
						{bars.map((b) => (
							<div key={b.label}>
								<div className="mb-1 flex items-center justify-between text-[11px] text-gray-400">
									<span>{b.label}</span>
									<span className="font-semibold text-gray-200">{Math.round(b.value)}%</span>
								</div>
								<div className="h-1.5 overflow-hidden rounded-full bg-gray-800">
									<div
										className={`h-full rounded-full ${b.color}`}
										style={{ width: `${Math.min(100, Math.round(b.value))}%` }}
									/>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>

			<p className="mt-3 text-xs text-gray-500">Target: 5.0h focused study daily</p>
		</Card>
	);
}

export function AcademicSnapshotWidget({
	currentCGPA,
	subjectCount,
	topSubjectName,
	topSubjectScore,
	latestSemGPA,
}: {
	currentCGPA: number;
	subjectCount: number;
	topSubjectName: string | null;
	topSubjectScore: number | null;
	latestSemGPA: number | null;
}) {
	return (
		<Card className="flex flex-col justify-between">
			<div>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<GraduationCap className="h-4 w-4 text-emerald-400" />
						<span>Academic Snapshot</span>
					</CardTitle>
					<Link to="/dashboard/grades" className="text-xs text-blue-400 hover:underline">
						Grades
					</Link>
				</CardHeader>

				<div className="grid grid-cols-2 gap-3">
					<div className="rounded-xl border border-gray-800 bg-gray-950/60 p-3">
						<p className="text-[11px] text-gray-400">Estimated CGPA</p>
						<p className="mt-0.5 text-2xl font-bold text-emerald-400">
							{currentCGPA.toFixed(2)}
						</p>
					</div>
					<div className="rounded-xl border border-gray-800 bg-gray-950/60 p-3">
						<p className="text-[11px] text-gray-400">
							{latestSemGPA !== null ? 'Last Sem GPA' : 'Subjects'}
						</p>
						<p className="mt-0.5 text-2xl font-bold text-white">
							{latestSemGPA !== null ? latestSemGPA.toFixed(2) : subjectCount}
						</p>
					</div>
				</div>

				{topSubjectName && (
					<div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-gray-800 bg-gray-950/40 px-3 py-2 text-xs">
						<span className="truncate text-gray-300">Top: {topSubjectName}</span>
						<Badge variant="green" className="shrink-0">
							{topSubjectScore?.toFixed(1)}%
						</Badge>
					</div>
				)}
			</div>

			<p className="mt-3 text-xs text-gray-500">{subjectCount} tracked subjects</p>
		</Card>
	);
}

export function ExamCountdownWidget({ exams }: { exams: ExamRow[] }) {
	return (
		<Card className="flex flex-col justify-between">
			<div>
				<CardHeader>
					<CardTitle>Exam Countdown</CardTitle>
					<Link to="/dashboard/exams" className="text-xs text-blue-400 hover:underline">
						Manage
					</Link>
				</CardHeader>

				{exams.length === 0 ? (
					<p className="text-xs text-gray-400">No upcoming exams scheduled.</p>
				) : (
					<ul className="space-y-2">
						{exams.slice(0, 3).map((ex) => {
							const days = differenceInCalendarDays(parseISO(ex.exam_date), new Date());
							const variant = days <= 3 ? 'red' : days <= 10 ? 'amber' : 'green';
							return (
								<li
									key={ex.id}
									className="flex items-center justify-between gap-2 rounded-xl border border-gray-800 bg-gray-950/60 px-3 py-2 text-xs"
								>
									<div className="min-w-0">
										<p className="truncate font-medium text-gray-200">{ex.exam_name}</p>
										<p className="truncate text-gray-500">
											{ex.exam_date}
											{ex.time_slot ? ` · ${ex.time_slot}` : ''}
										</p>
									</div>
									<Badge variant={variant} className="shrink-0">
										{days === 0 ? 'Today!' : `${days}d left`}
									</Badge>
								</li>
							);
						})}
					</ul>
				)}
			</div>

			<p className="mt-3 text-xs text-gray-500">
				{exams.length > 0 ? `${exams.length} upcoming` : 'Synced with eCampus'}
			</p>
		</Card>
	);
}

export function PortalSyncBadge({
	isConnected,
	lastSynced,
	syncStatus,
	recordCounts,
}: {
	isConnected: boolean;
	lastSynced: string | null;
	syncStatus: string;
	recordCounts?: { subjects: number; caMarks: number; timetable: number };
}) {
	return (
		<Card className="border-cyan-500/20 bg-gradient-to-r from-gray-900 via-cyan-950/15 to-gray-900">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-center gap-3 min-w-0">
					<div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
						<Radio className="h-4 w-4" />
						{isConnected && (
							<span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-gray-900" />
						)}
					</div>
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<p className="text-sm font-semibold text-white">eCampus Portal Sync</p>
							<Badge variant={isConnected ? 'green' : 'default'}>
								{isConnected ? syncStatus : 'Disconnected'}
							</Badge>
						</div>
						<p className="truncate text-xs text-gray-400">
							{isConnected
								? `Last synced ${timeAgo(lastSynced)}${
										recordCounts
											? ` · ${recordCounts.subjects} subjects · ${recordCounts.timetable} slots`
											: ''
									}`
								: 'Connect your PSG Tech eCampus account for automated sync'}
						</p>
					</div>
				</div>

				<Link
					to="/dashboard/portal"
					className="inline-flex shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20"
				>
					{isConnected ? 'Manage Sync' : 'Connect Portal'}
				</Link>
			</div>
		</Card>
	);
}
