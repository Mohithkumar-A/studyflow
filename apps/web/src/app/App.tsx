import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { PublicOnlyRoute } from '@/features/auth/PublicOnlyRoute';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupPage } from '@/features/auth/SignupPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage';
import { AppLayout } from '@/components/layout/AppLayout';

const OnboardingPage = lazy(() =>
	import('@/features/onboarding/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const AccountSettingsPage = lazy(() =>
	import('@/features/settings/AccountSettingsPage').then((m) => ({
		default: m.AccountSettingsPage,
	})),
);

const DashboardPage = lazy(() =>
	import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const TasksPage = lazy(() =>
	import('@/features/tasks/TasksPage').then((m) => ({ default: m.TasksPage })),
);
const TimetablePage = lazy(() =>
	import('@/features/timetable/TimetablePage').then((m) => ({ default: m.TimetablePage })),
);
const HabitsPage = lazy(() =>
	import('@/features/habits/HabitsPage').then((m) => ({ default: m.HabitsPage })),
);
const GradesPage = lazy(() =>
	import('@/features/academics/GradesPage').then((m) => ({ default: m.GradesPage })),
);
const AnalyticsPage = lazy(() =>
	import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const SwotPage = lazy(() =>
	import('@/features/swot/SwotPage').then((m) => ({ default: m.SwotPage })),
);
const DistractionsPage = lazy(() =>
	import('@/features/distractions/DistractionsPage').then((m) => ({
		default: m.DistractionsPage,
	})),
);
const ProductivityPage = lazy(() =>
	import('@/features/productivity/ProductivityPage').then((m) => ({
		default: m.ProductivityPage,
	})),
);
const ExamsPage = lazy(() =>
	import('@/features/examinations/ExamsPage').then((m) => ({ default: m.ExamsPage })),
);
const QuotesPage = lazy(() =>
	import('@/features/notes/QuotesPage').then((m) => ({ default: m.QuotesPage })),
);
const PortalPage = lazy(() =>
	import('@/features/portal/PortalPage').then((m) => ({ default: m.PortalPage })),
);
const ResultsPage = lazy(() =>
	import('@/features/results/ResultsPage').then((m) => ({ default: m.ResultsPage })),
);

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 30_000,
			retry: 1,
			refetchOnWindowFocus: false,
		},
	},
});

function PageLoader() {
	return (
		<div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
			Loading…
		</div>
	);
}

export function App() {
	return (
		<QueryClientProvider client={queryClient}>
			<AuthProvider>
				<BrowserRouter>
					<Suspense fallback={<PageLoader />}>
						<Routes>
							<Route path="/" element={<Navigate to="/login" replace />} />
							<Route element={<PublicOnlyRoute />}>
								<Route path="/login" element={<LoginPage />} />
								<Route path="/signup" element={<SignupPage />} />
								<Route path="/forgot-password" element={<ForgotPasswordPage />} />
							</Route>
							<Route path="/reset-password" element={<ResetPasswordPage />} />
							<Route path="/auth/callback" element={<AuthCallbackPage />} />

							<Route element={<ProtectedRoute requireOnboardingComplete={false} />}>
								<Route path="/onboarding" element={<OnboardingPage />} />
							</Route>

							<Route element={<ProtectedRoute />}>
								<Route element={<AppLayout />}>
									<Route path="/dashboard" element={<DashboardPage />} />
									<Route path="/dashboard/tasks" element={<TasksPage />} />
									<Route path="/dashboard/timetable" element={<TimetablePage />} />
									<Route path="/dashboard/habits" element={<HabitsPage />} />
									<Route path="/dashboard/grades" element={<GradesPage />} />
									<Route path="/dashboard/analytics" element={<AnalyticsPage />} />
									<Route path="/dashboard/swot" element={<SwotPage />} />
									<Route path="/dashboard/distraction" element={<DistractionsPage />} />
									<Route path="/dashboard/productivity" element={<ProductivityPage />} />
									<Route path="/dashboard/exams" element={<ExamsPage />} />
									<Route path="/dashboard/quotes" element={<QuotesPage />} />
									<Route path="/dashboard/portal" element={<PortalPage />} />
									<Route path="/dashboard/results" element={<ResultsPage />} />
									<Route path="/dashboard/settings" element={<AccountSettingsPage />} />
								</Route>
							</Route>

							<Route path="*" element={<Navigate to="/login" replace />} />
						</Routes>
					</Suspense>
					<Toaster
						position="top-right"
						toastOptions={{
							style: {
								background: '#111827',
								color: '#f3f4f6',
								border: '1px solid #374151',
								borderRadius: '12px',
							},
						}}
					/>
				</BrowserRouter>
			</AuthProvider>
		</QueryClientProvider>
	);
}

