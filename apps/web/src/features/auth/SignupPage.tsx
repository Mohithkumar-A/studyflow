import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { signupSchema, type SignupInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthShell } from './AuthShell';
import { PasswordInput } from './PasswordInput';
import { mapAuthError } from './authErrors';

export function SignupPage() {
	const navigate = useNavigate();
	const [formError, setFormError] = useState<string | null>(null);
	const [pendingEmail, setPendingEmail] = useState<string | null>(null);
	const [cooldown, setCooldown] = useState(0);
	const [resending, setResending] = useState(false);

	useEffect(() => {
		if (cooldown <= 0) return;
		const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
		return () => clearInterval(timer);
	}, [cooldown]);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<SignupInput>({
		resolver: zodResolver(signupSchema),
		defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
	});

	const onSubmit = async (values: SignupInput) => {
		setFormError(null);
		try {
			const normalizedEmail = values.email.trim().toLowerCase();
			const { data, error } = await supabase.auth.signUp({
				email: normalizedEmail,
				password: values.password,
				options: {
					data: { name: values.name.trim() },
					emailRedirectTo: `${window.location.origin}/auth/callback`,
				},
			});
			if (error) {
				setFormError(mapAuthError(error, 'signup'));
				return;
			}
			if (data.session) {
				toast.success('Account created!');
				navigate('/onboarding', { replace: true });
			} else {
				setPendingEmail(normalizedEmail);
				setCooldown(60);
			}
		} catch (err) {
			setFormError(mapAuthError(err, 'signup'));
		}
	};

	const handleResend = async () => {
		if (!pendingEmail || cooldown > 0 || resending) return;
		setResending(true);
		try {
			const { error } = await supabase.auth.resend({
				type: 'signup',
				email: pendingEmail,
				options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
			});
			if (error) {
				toast.error(mapAuthError(error, 'signup'));
				return;
			}
			toast.success('Confirmation email request accepted. Check your inbox.');
			setCooldown(60);
		} finally {
			setResending(false);
		}
	};

	if (pendingEmail) {
		return (
			<AuthShell
				title="Check your email"
				subtitle="Confirm your email address to activate your StudyFlow account."
			>
				<div className="space-y-5 text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10 text-blue-400">
						<MailCheck className="h-6 w-6" />
					</div>
					<p className="text-sm text-gray-300">
						We sent a verification request for{' '}
						<strong className="text-white">{pendingEmail}</strong>. Open the confirmation link in
						your inbox to continue to onboarding.
					</p>
					<Button
						type="button"
						variant="secondary"
						className="w-full"
						disabled={cooldown > 0 || resending}
						onClick={() => void handleResend()}
					>
						{resending
							? 'Resending…'
							: cooldown > 0
								? `Resend confirmation (${cooldown}s)`
								: 'Resend confirmation email'}
					</Button>
					<p className="text-xs text-gray-400">
						Already verified?{' '}
						<Link to="/login" className="font-medium text-blue-400 hover:underline">
							Sign in
						</Link>
					</p>
				</div>
			</AuthShell>
		);
	}

	return (
		<AuthShell
			title="Create your account"
			subtitle="Start organizing your day and tracking progress. No college portal required."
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
					<label htmlFor="signup-name" className="mb-1.5 block text-xs font-medium text-gray-300">
						Full name
					</label>
					<Input
						id="signup-name"
						autoComplete="name"
						placeholder="Your full name"
						aria-invalid={Boolean(errors.name)}
						{...register('name')}
					/>
					{errors.name && (
						<p role="alert" className="mt-1 text-xs text-red-400">
							{errors.name.message}
						</p>
					)}
				</div>

				<div>
					<label htmlFor="signup-email" className="mb-1.5 block text-xs font-medium text-gray-300">
						Email address
					</label>
					<Input
						id="signup-email"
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
					<label
						htmlFor="signup-password"
						className="mb-1.5 block text-xs font-medium text-gray-300"
					>
						Password
					</label>
					<PasswordInput
						id="signup-password"
						autoComplete="new-password"
						placeholder="Minimum 8 characters"
						aria-invalid={Boolean(errors.password)}
						{...register('password')}
					/>
					{errors.password && (
						<p role="alert" className="mt-1 text-xs text-red-400">
							{errors.password.message}
						</p>
					)}
				</div>

				<div>
					<label
						htmlFor="signup-confirm-password"
						className="mb-1.5 block text-xs font-medium text-gray-300"
					>
						Confirm password
					</label>
					<PasswordInput
						id="signup-confirm-password"
						autoComplete="new-password"
						placeholder="Re-enter your password"
						aria-invalid={Boolean(errors.confirmPassword)}
						{...register('confirmPassword')}
					/>
					{errors.confirmPassword && (
						<p role="alert" className="mt-1 text-xs text-red-400">
							{errors.confirmPassword.message}
						</p>
					)}
				</div>

				<Button type="submit" className="w-full" disabled={isSubmitting}>
					{isSubmitting ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" />
							Creating account…
						</>
					) : (
						'Create account'
					)}
				</Button>
			</form>

			<p className="mt-6 text-center text-xs text-gray-400">
				Already have an account?{' '}
				<Link to="/login" className="font-medium text-blue-400 hover:underline">
					Sign in
				</Link>
			</p>
		</AuthShell>
	);
}
