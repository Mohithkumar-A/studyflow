import { CheckCircle2, Flame, GraduationCap, Target } from 'lucide-react';

interface AuthShellProps {
	children: React.ReactNode;
	title: string;
	subtitle: string;
}

const HIGHLIGHTS = [
	{
		icon: Target,
		title: 'Plan and organize your day',
		desc: 'Manage tasks, reminders, and study schedules in one place.',
	},
	{
		icon: Flame,
		title: 'Build habits and improve focus',
		desc: 'Track daily streaks, focus sessions, and distraction trends.',
	},
	{
		icon: GraduationCap,
		title: 'Understand and improve your academic progress',
		desc: 'Predict SGPA/CGPA, plan targets, and optionally sync PSG eCampus.',
	},
];

export function AuthShell({ children, title, subtitle }: AuthShellProps) {
	return (
		<div className="grid min-h-screen bg-gray-950 text-gray-100 lg:grid-cols-2">
			{/* Left panel — Product introduction (desktop) */}
			<div className="relative hidden flex-col justify-between overflow-hidden border-r border-gray-800/80 bg-gradient-to-b from-gray-900 via-gray-950 to-gray-950 p-10 xl:p-14 lg:flex">
				<div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-600/10 blur-3xl" />
				<div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-indigo-600/10 blur-3xl" />

				{/* Brand */}
				<div className="relative z-10 flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-base font-black text-white shadow-lg shadow-blue-900/30">
						S
					</div>
					<div>
						<span className="text-xl font-bold tracking-tight text-white">StudyFlow</span>
						<p className="text-xs text-gray-400">Your Academic &amp; Productivity Command Center</p>
					</div>
				</div>

				{/* Copy & Highlights */}
				<div className="relative z-10 my-10 space-y-8">
					<div className="space-y-3">
						<h2 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-white">
							Organize your day. Build lasting consistency.
						</h2>
						<p className="max-w-md text-sm leading-relaxed text-gray-400">
							StudyFlow brings tasks, habits, study focus, and academic tracking together in one
							calm workspace—no college portal required to get started.
						</p>
					</div>

					<ul className="space-y-4">
						{HIGHLIGHTS.map(({ icon: Icon, title: hTitle, desc }) => (
							<li key={hTitle} className="flex items-start gap-3.5">
								<div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-800 bg-gray-900 text-blue-400">
									<Icon className="h-4 w-4" />
								</div>
								<div>
									<p className="text-sm font-medium text-gray-100">{hTitle}</p>
									<p className="text-xs text-gray-400">{desc}</p>
								</div>
							</li>
						))}
					</ul>

					{/* Decorative workspace preview */}
					<div
						aria-hidden="true"
						className="rounded-2xl border border-gray-800/90 bg-gray-900/70 p-4 backdrop-blur"
					>
						<div className="mb-3 flex items-center justify-between text-[11px] text-gray-500">
							<span>Example workspace preview</span>
							<span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
								On track
							</span>
						</div>
						<div className="grid grid-cols-3 gap-3">
							<div className="rounded-xl border border-gray-800 bg-gray-950/70 p-3">
								<p className="text-[11px] text-gray-400">Daily score</p>
								<p className="mt-1 text-lg font-bold text-blue-400">82%</p>
							</div>
							<div className="rounded-xl border border-gray-800 bg-gray-950/70 p-3">
								<p className="text-[11px] text-gray-400">Habit streak</p>
								<p className="mt-1 text-lg font-bold text-amber-400">12d</p>
							</div>
							<div className="rounded-xl border border-gray-800 bg-gray-950/70 p-3">
								<p className="text-[11px] text-gray-400">Today&apos;s tasks</p>
								<p className="mt-1 flex items-center gap-1 text-lg font-bold text-emerald-400">
									<CheckCircle2 className="h-4 w-4" />
									4/5
								</p>
							</div>
						</div>
					</div>
				</div>

				<p className="relative z-10 text-xs text-gray-500">
					Independent productivity platform · Optional PSG Tech eCampus integration
				</p>
			</div>

			{/* Right panel — Focused authentication form */}
			<main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
				<div className="w-full max-w-md space-y-6">
					{/* Compact mobile brand header */}
					<div className="flex items-center gap-2.5 lg:hidden">
						<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-sm font-black text-white">
							S
						</div>
						<div>
							<p className="text-lg font-bold leading-none text-white">StudyFlow</p>
							<p className="mt-0.5 text-xs text-gray-400">Academic &amp; Productivity Center</p>
						</div>
					</div>

					<div className="rounded-2xl border border-gray-800 bg-gray-900/90 p-6 shadow-xl sm:p-8">
						<div className="mb-6 space-y-1.5">
							<h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
							<p className="text-sm text-gray-400">{subtitle}</p>
						</div>
						{children}
					</div>
				</div>
			</main>
		</div>
	);
}
