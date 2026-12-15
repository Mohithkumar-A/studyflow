import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function PublicOnlyRoute() {
	const { isAuthenticated, isLoading, isProfileLoading, profile, onboardingCompleted } = useAuth();

	if (isLoading || (isAuthenticated && isProfileLoading && !profile)) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-400">
				<span className="text-sm">Loading…</span>
			</div>
		);
	}

	if (isAuthenticated) {
		return <Navigate to={onboardingCompleted ? '/dashboard' : '/onboarding'} replace />;
	}

	return <Outlet />;
}
