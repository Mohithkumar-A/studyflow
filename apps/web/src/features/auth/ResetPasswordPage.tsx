import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { resetPasswordSchema, type ResetPasswordInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { AuthShell } from './AuthShell';
import { PasswordInput } from './PasswordInput';
import { mapAuthError } from './authErrors';
import { useAuth } from './AuthContext';

export function ResetPasswordPage() {
	const navigate = useNavigate();
	const { session, isLoading } = useAuth();
	const [linkInvalid, setLinkInvalid] = useState(false);
	const [updated, setUpdated] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	useEffect(() => {
		const hash = window.location.hash;
		const params = new URLSearchParams(window.location.search);
		if (hash.includes('error=') || params.get('error')) {
			setLinkInvalid(true);
		}
	}, []);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<ResetPasswordInput>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { password: '', confirmPassword: '' },
	});

	const onSubmit = async (values: ResetPasswordInput) => {
		setFormError(null);
		try {
			const { error } = await supabase.auth.updateUser({ password: values.password });
			if (error) {
				setFormError(mapAuthError(error, 'reset'));
				return;
			}
			setUpdated(true);
			toast.success('Password updated successfully!');
		} catch (err) {
			setFormError(mapAuthError(err, 'reset'));
		}
	};

	if (isLoading) {
		return (
			<AuthShell title="Verifying link" subtitle="Checking your password recovery session…">
				<div className="flex justify-center py-6">
					<Loader2 className="h-6 w-6 animate-spin text-blue-400" />
				</div>
			</AuthShell>
		);
	}

	if (updated) {
		return (
			<AuthShell title="Password updated" subtitle="Your new password is active.">
				<div className="space-y-5 text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
						<CheckCircle2 className="h-6 w-6" />
					</div>
					<Button className="w-full" onClick={() => navigate('/dashboard', { replace: true })}>
						Go to Dashboard
					</Button>
				</div>
			</AuthShell>
		);
	}

	if (linkInvalid || !session) {
		return (
			<AuthShell
				title="Invalid or expired link"
				subtitle="This password reset link cannot be used."
			>
				<div className="space-y-4 text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-red-400">
						<AlertCircle className="h-6 w-6" />
					</div>
					<p className="text-sm text-gray-300">
						Password recovery links expire after a short time or can only be used once. Request a
						fresh link to reset your password.
					</p>
					<Link to="/forgot-password" className="block">
						<Button className="w-full">Request a new reset link</Button>
					</Link>
					<Link to="/login" className="block text-xs text-gray-400 hover:text-white">
						Back to Sign in
					</Link>
				</div>
			</AuthShell>
		);
	}

	return (
		<AuthShell
			title="Set a new password"
			subtitle="Choose a strong password for your StudyFlow account."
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
					<label htmlFor="reset-password" className="mb-1.5 block text-xs font-medium text-gray-300">
						New password
					</label>
					<PasswordInput
						id="reset-password"
						autoComplete="new-password"
						placeholder="Minimum 8 characters"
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
						htmlFor="reset-confirm-password"
						className="mb-1.5 block text-xs font-medium text-gray-300"
					>
						Confirm new password
					</label>
					<PasswordInput
						id="reset-confirm-password"
						autoComplete="new-password"
						placeholder="Re-enter your new password"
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
							Updating password…
						</>
					) : (
						'Update Password'
					)}
				</Button>
			</form>
		</AuthShell>
	);
}
