import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function ProtectedRoute({
	requireOnboardingComplete = true,
}: {
	requireOnboardingComplete?: boolean;
}) {
	const { isAuthenticated, isLoading, isProfileLoading, profile, onboardingCompleted } = useAuth();
	const location = useLocation();

	if (isLoading || (isAuthenticated && isProfileLoading && !profile)) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-400">
				<span className="text-sm">Verifying session…</span>
			</div>
		);
	}

	if (!isAuthenticated) {
		const returnTo = `${location.pathname}${location.search}`;
		const params = new URLSearchParams();
		if (returnTo && returnTo !== '/dashboard' && returnTo !== '/login') {
			params.set('returnTo', returnTo);
		}
		const target = params.toString() ? `/login?${params.toString()}` : '/login';
		return <Navigate to={target} replace />;
	}

	if (requireOnboardingComplete && profile && !onboardingCompleted) {
		return <Navigate to="/onboarding" replace />;
	}

	return <Outlet />;
}
