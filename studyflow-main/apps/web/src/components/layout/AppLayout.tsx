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

	return (
		<div className="flex h-screen overflow-hidden bg-gray-950 text-gray-100">
			<div className="hidden md:block">
				<Sidebar />
			</div>

			{sidebarOpen && (
				<div className="fixed inset-0 z-40 flex md:hidden">
					<div
						className="fixed inset-0 bg-black/60"
						onClick={() => setSidebarOpen(false)}
					/>
					<div className="relative z-50 h-full">
						<Sidebar onClose={() => setSidebarOpen(false)} />
					</div>
				</div>
			)}

			<div className="flex flex-1 flex-col overflow-hidden">
				<header className="flex h-14 items-center justify-between border-b border-gray-800 bg-gray-950/90 px-4 md:px-6">
					<button
						type="button"
						aria-label="Open navigation menu"
						onClick={() => setSidebarOpen(true)}
						className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white md:hidden"
					>
						<Menu className="h-5 w-5" />
					</button>
					<span className="text-sm font-medium text-gray-400">
						PSG Tech Academic Command Center
					</span>
					<span className="truncate text-xs text-gray-400">{user?.email}</span>
				</header>

				<main className="flex-1 overflow-y-auto p-4 md:p-6">
					<ErrorBoundary>
						<Outlet />
					</ErrorBoundary>
				</main>
			</div>
		</div>
	);
}

