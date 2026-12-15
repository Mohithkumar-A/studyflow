import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginSchema, type LoginInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthShell } from './AuthShell';
import { PasswordInput } from './PasswordInput';
import { mapAuthError } from './authErrors';
import { getSafeRedirectPath } from './safeRedirect';
import { useAuth } from './AuthContext';

export function LoginPage() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { refreshProfile } = useAuth();
	const [formError, setFormError] = useState<string | null>(null);

	const returnTo = getSafeRedirectPath(searchParams.get('returnTo'), '/dashboard');

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<LoginInput>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: '', password: '', remember: true },
	});

	const onSubmit = async (values: LoginInput) => {
		setFormError(null);
		try {
			const { data, error } = await supabase.auth.signInWithPassword({
				email: values.email.trim().toLowerCase(),
				password: values.password,
			});
			if (error || !data.session) {
				setFormError(mapAuthError(error, 'login'));
				return;
			}
			const profile = await refreshProfile();
			toast.success('Welcome back!');
			if (profile && !profile.onboarding_completed) {
				navigate('/onboarding', { replace: true });
			} else {
				navigate(returnTo, { replace: true });
			}
		} catch (err) {
			setFormError(mapAuthError(err, 'login'));
		}
	};

	return (
		<AuthShell
			title="Welcome back"
			subtitle="Sign in to continue to your StudyFlow workspace."
		>
			<form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
				{formError && (
					<div
						role="alert"
						className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300"
					>
						<AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
						<span>{formError}</span>
					</div>
				)}

				<div>
					<label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-gray-300">
						Email address
					</label>
					<Input
						id="login-email"
						type="email"
						autoComplete="email"
						placeholder="you@example.com"
						aria-invalid={Boolean(errors.email)}
						{...register('email')}
					/>
					{errors.email && (
						<p role="alert" className="mt-1 text-xs text-red-400">
							{errors.email.message}
						</p>
					)}
				</div>

				<div>
					<div className="mb-1.5 flex items-center justify-between">
						<label htmlFor="login-password" className="text-xs font-medium text-gray-300">
							Password
						</label>
						<Link
							to="/forgot-password"
							className="text-xs font-medium text-blue-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
						>
							Forgot password?
						</Link>
					</div>
					<PasswordInput
						id="login-password"
						autoComplete="current-password"
						placeholder="Enter your password"
						aria-invalid={Boolean(errors.password)}
						{...register('password')}
					/>
					{errors.password && (
						<p role="alert" className="mt-1 text-xs text-red-400">
							{errors.password.message}
						</p>
					)}
				</div>

				<Button type="submit" className="w-full" disabled={isSubmitting}>
					{isSubmitting ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" />
							Signing in…
						</>
					) : (
						'Sign in'
					)}
				</Button>
			</form>

			<p className="mt-6 text-center text-xs text-gray-400">
				New to StudyFlow?{' '}
				<Link to="/signup" className="font-medium text-blue-400 hover:underline">
					Create account
				</Link>
			</p>
		</AuthShell>
	);
}
