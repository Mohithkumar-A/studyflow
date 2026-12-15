import { NavLink, useNavigate } from 'react-router-dom';
import {
	Home,
	ClipboardList,
	CalendarDays,
	Sparkles,
	GraduationCap,
	BarChart3,
	Lightbulb,
	Smartphone,
	Zap,
	Clock,
	Radio,
	Trophy,
	StickyNote,
	Settings,
	LogOut,
	X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { timeAgo } from '@/lib/utils';

const NAV_ITEMS = [
	{ to: '/dashboard', icon: Home, label: 'Dashboard', exact: true },
	{ to: '/dashboard/tasks', icon: ClipboardList, label: 'Tasks' },
	{ to: '/dashboard/timetable', icon: CalendarDays, label: 'Timetable' },
	{ to: '/dashboard/habits', icon: Sparkles, label: 'Habits' },
	{ to: '/dashboard/grades', icon: GraduationCap, label: 'Grades' },
	{ to: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
	{ to: '/dashboard/swot', icon: Lightbulb, label: 'SWOT Analysis' },
	{ to: '/dashboard/distraction', icon: Smartphone, label: 'Distraction' },
	{ to: '/dashboard/productivity', icon: Zap, label: 'Productivity' },
	{ to: '/dashboard/exams', icon: Clock, label: 'Exam Countdown' },
	{ to: '/dashboard/quotes', icon: StickyNote, label: 'Quotes & Notes' },
	{ to: '/dashboard/portal', icon: Radio, label: 'eCampus Portal' },
	{ to: '/dashboard/results', icon: Trophy, label: 'Past Results' },
	{ to: '/dashboard/settings', icon: Settings, label: 'Account Settings' },
];

export function Sidebar({ onClose }: { onClose?: () => void }) {
	const { user, signOut } = useAuth();
	const navigate = useNavigate();

	const { data: portalStatus } = useQuery({
		queryKey: queryKeys.portalStatus(user?.id ?? 'anon'),
		queryFn: async () => {
			const res = await api.get<{ isConnected: boolean; lastSynced: string | null }>(
				'/api/portal/status',
			);
			return res.data;
		},
		enabled: Boolean(user?.id),
		staleTime: 60_000,
	});

	const handleLogout = async () => {
		await signOut();
		navigate('/login');
	};

	return (
		<aside className="flex h-full w-64 sm:w-60 flex-col border-r border-gray-800 bg-gray-950 pl-[env(safe-area-inset-left)]">
			<div className="flex items-center justify-between border-b border-gray-800 px-4 py-3.5 lg:py-5">
				<div className="flex items-center gap-2.5">
					<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-sm font-black text-white">
						S
					</div>
					<span className="text-xl font-bold text-white">StudyFlow</span>
				</div>
				{onClose && (
					<button
						type="button"
						onClick={onClose}
						aria-label="Close navigation menu"
						className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white lg:hidden"
					>
						<X className="h-4 w-4" />
					</button>
				)}
			</div>

			<nav className="flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-3 py-3 lg:py-4" aria-label="Main navigation">
				{NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
					<NavLink
						key={to}
						to={to}
						end={exact}
						onClick={onClose}
						className={({ isActive }) =>
							`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
								isActive
									? 'bg-blue-600/20 text-blue-400'
									: 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
							}`
						}
					>
						<Icon className="h-4 w-4 shrink-0" />
						<span className="truncate">{label}</span>
						{label === 'eCampus Portal' && portalStatus?.isConnected && (
							<span className="ml-auto h-2 w-2 rounded-full bg-emerald-500" />
						)}
					</NavLink>
				))}
			</nav>

			<div className="space-y-2 border-t border-gray-800 px-3 py-3 lg:py-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
				<div className="flex items-center gap-2 rounded-xl bg-gray-900 px-3 py-2">
					<span
						className={`h-2 w-2 rounded-full ${portalStatus?.isConnected ? 'bg-emerald-500' : 'bg-gray-600'}`}
					/>
					<div className="min-w-0">
						<p className="truncate text-xs font-medium text-gray-300">
							{portalStatus?.isConnected ? 'Portal connected' : 'Portal not connected'}
						</p>
						{portalStatus?.isConnected && (
							<p className="truncate text-xs text-gray-500">
								{timeAgo(portalStatus.lastSynced)}
							</p>
						)}
					</div>
				</div>

				<button
					type="button"
					onClick={handleLogout}
					className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-400 transition-colors hover:bg-red-900/30 hover:text-red-400 cursor-pointer"
				>
					<LogOut className="h-4 w-4" />
					<span>Sign out</span>
				</button>
			</div>
		</aside>
	);
}

