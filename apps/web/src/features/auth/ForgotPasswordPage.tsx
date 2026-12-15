import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { forgotPasswordSchema } from '@studyflow/validation';
import type { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthShell } from './AuthShell';
import { mapAuthError } from './authErrors';

type ForgotInput = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
	const [submitted, setSubmitted] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ForgotInput>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: { email: '' },
	});

	const onSubmit = async (values: ForgotInput) => {
		setFormError(null);
		try {
			const { error } = await supabase.auth.resetPasswordForEmail(
				values.email.trim().toLowerCase(),
				{ redirectTo: `${window.location.origin}/reset-password` },
			);
			if (error) {
				setFormError(mapAuthError(error, 'reset'));
				return;
			}
			// Non-enumerating confirmation message
			setSubmitted(true);
		} catch (err) {
			setFormError(mapAuthError(err, 'reset'));
		}
	};

	if (submitted) {
		return (
			<AuthShell
				title="Reset link requested"
				subtitle="Check your inbox to choose a new password."
			>
				<div className="space-y-5 text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
						<MailCheck className="h-6 w-6" />
					</div>
					<p className="text-sm text-gray-300">
						If an account exists for that email address, we&apos;ve sent password reset
						instructions.
					</p>
					<Link to="/login" className="block">
						<Button variant="secondary" className="w-full">
							Back to Sign in
						</Button>
					</Link>
				</div>
			</AuthShell>
		);
	}

	return (
		<AuthShell
			title="Forgot password?"
			subtitle="Enter your email address and we'll send you a secure reset link."
		>
			<form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
				{formError && (
					<div
						role="alert"
						className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300"
					>
						{formError}
					</div>
				)}
				<div>
					<label htmlFor="forgot-email" className="mb-1.5 block text-xs font-medium text-gray-300">
						Email address
					</label>
					<Input
						id="forgot-email"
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
				<Button type="submit" className="w-full" disabled={isSubmitting}>
					{isSubmitting ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" />
							Sending…
						</>
					) : (
						'Send Reset Link'
					)}
				</Button>
			</form>
			<p className="mt-6 text-center text-xs text-gray-400">
				Remembered it?{' '}
				<Link to="/login" className="font-medium text-blue-400 hover:underline">
					Back to Sign in
				</Link>
			</p>
		</AuthShell>
	);
}
