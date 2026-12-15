import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { useUiStore } from '@/stores/useUiStore';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { Sidebar } from './Sidebar';
import { ErrorBoundary } from './ErrorBoundary';

export function AppLayout() {
	const { user } = useAuth();
	const { sidebarOpen, setSidebarOpen } = useUiStore();

	useSupabaseRealtime(user?.id);

	useEffect(() => {
		if (!sidebarOpen) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setSidebarOpen(false);
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [sidebarOpen, setSidebarOpen]);

	return (
		<div className="flex h-dvh w-full overflow-hidden bg-gray-950 text-gray-100">
			{/* Persistent sidebar on large tablets (landscape) & desktops */}
			<div className="hidden lg:block lg:shrink-0">
				<Sidebar />
			</div>

			{/* Slide-over drawer on phones (portrait & landscape) & portrait tablets */}
			{sidebarOpen && (
				<div className="fixed inset-0 z-40 flex lg:hidden">
					<div
						className="fixed inset-0 bg-black/60 backdrop-blur-xs"
						onClick={() => setSidebarOpen(false)}
					/>
					<div className="relative z-50 h-full max-w-[85vw]">
						<Sidebar onClose={() => setSidebarOpen(false)} />
					</div>
				</div>
			)}

			<div className="flex min-w-0 flex-1 flex-col overflow-hidden">
				<header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-800 bg-gray-950/90 px-3 sm:px-4 lg:px-6 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
					<div className="flex min-w-0 items-center gap-2">
						<button
							type="button"
							aria-label="Open navigation menu"
							onClick={() => setSidebarOpen(true)}
							className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white lg:hidden"
						>
							<Menu className="h-5 w-5" />
						</button>
						<span className="truncate text-sm font-semibold text-white sm:hidden">
							StudyFlow
						</span>
						<span className="hidden truncate text-sm font-medium text-gray-400 sm:inline">
							PSG Tech Academic Command Center
						</span>
					</div>
					<span className="max-w-[145px] truncate text-xs text-gray-400 sm:max-w-[240px]">
						{user?.email}
					</span>
				</header>

				<main className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 lg:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
					<div className="mx-auto w-full max-w-7xl">
						<ErrorBoundary>
							<Outlet />
						</ErrorBoundary>
					</div>
				</main>
			</div>
		</div>
	);
}
