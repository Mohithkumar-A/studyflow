import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { Loader2, LogOut, Radio } from 'lucide-react';
import toast from 'react-hot-toast';
import {
	profileUpdateSchema,
	resetPasswordSchema,
	type ProfileUpdateInput,
	type ResetPasswordInput,
} from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { api } from '@/lib/api';
import { useAuth } from '@/features/auth/AuthContext';
import { PasswordInput } from '@/features/auth/PasswordInput';
import { mapAuthError } from '@/features/auth/authErrors';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

export function AccountSettingsPage() {
	const { user, profile, refreshProfile, signOut } = useAuth();
	const [pwdError, setPwdError] = useState<string | null>(null);

	const profileForm = useForm<ProfileUpdateInput>({
		resolver: zodResolver(profileUpdateSchema),
		defaultValues: {
			name: profile?.name ?? '',
			primary_goal: profile?.primary_goal ?? '',
		},
	});

	const passwordForm = useForm<ResetPasswordInput>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { password: '', confirmPassword: '' },
	});

	const onSaveProfile = async (values: ProfileUpdateInput) => {
		try {
			await api.patch('/api/auth/profile', {
				name: values.name,
				primary_goal: values.primary_goal || null,
			});
			await refreshProfile();
			toast.success('Profile updated');
		} catch {
			toast.error('Failed to update profile');
		}
	};

	const onChangePassword = async (values: ResetPasswordInput) => {
		setPwdError(null);
		const { error } = await supabase.auth.updateUser({ password: values.password });
		if (error) {
			setPwdError(mapAuthError(error, 'reset'));
			return;
		}
		passwordForm.reset();
		toast.success('Password updated successfully');
	};

	return (
		<div className="mx-auto max-w-2xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-white">Account Settings</h1>
				<p className="text-sm text-gray-400">
					Manage your StudyFlow profile, password, and portal integrations.
				</p>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Profile</CardTitle>
				</CardHeader>
				<form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
					<div>
						<label htmlFor="acc-email" className="mb-1 block text-xs text-gray-300">
							Email address
						</label>
						<Input id="acc-email" value={user?.email ?? ''} disabled />
						<p className="mt-1 text-xs text-gray-500">
							Email changes require verified Supabase confirmation.
						</p>
					</div>
					<div>
						<label htmlFor="acc-name" className="mb-1 block text-xs text-gray-300">
							Full name
						</label>
						<Input id="acc-name" {...profileForm.register('name')} />
						{profileForm.formState.errors.name && (
							<p className="mt-1 text-xs text-red-400">
								{profileForm.formState.errors.name.message}
							</p>
						)}
					</div>
					<Button type="submit" disabled={profileForm.formState.isSubmitting}>
						{profileForm.formState.isSubmitting ? (
							<>
								<Loader2 className="h-4 w-4 animate-spin" />
								Saving…
							</>
						) : (
							'Save Profile'
						)}
					</Button>
				</form>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Change Password</CardTitle>
				</CardHeader>
				<form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
					{pwdError && (
						<p
							role="alert"
							className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300"
						>
							{pwdError}
						</p>
					)}
					<div>
						<label htmlFor="acc-new-pwd" className="mb-1 block text-xs text-gray-300">
							New password
						</label>
						<PasswordInput
							id="acc-new-pwd"
							autoComplete="new-password"
							placeholder="Minimum 8 characters"
							{...passwordForm.register('password')}
						/>
						{passwordForm.formState.errors.password && (
							<p className="mt-1 text-xs text-red-400">
								{passwordForm.formState.errors.password.message}
							</p>
						)}
					</div>
					<div>
						<label htmlFor="acc-confirm-pwd" className="mb-1 block text-xs text-gray-300">
							Confirm new password
						</label>
						<PasswordInput
							id="acc-confirm-pwd"
							autoComplete="new-password"
							placeholder="Re-enter new password"
							{...passwordForm.register('confirmPassword')}
						/>
						{passwordForm.formState.errors.confirmPassword && (
							<p className="mt-1 text-xs text-red-400">
								{passwordForm.formState.errors.confirmPassword.message}
							</p>
						)}
					</div>
					<Button type="submit" disabled={passwordForm.formState.isSubmitting}>
						Update Password
					</Button>
				</form>
			</Card>

			<Card className="flex flex-wrap items-center justify-between gap-4">
				<div className="flex items-center gap-3">
					<Radio className="h-5 w-5 text-blue-400" />
					<div>
						<p className="text-sm font-semibold text-white">PSG Tech eCampus Integration</p>
						<p className="text-xs text-gray-400">Optional external academic sync</p>
					</div>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant={profile?.portal_connected ? 'green' : 'default'}>
						{profile?.portal_connected ? 'Connected' : 'Not connected'}
					</Badge>
					<Link to="/dashboard/portal">
						<Button variant="secondary" size="sm">
							Manage
						</Button>
					</Link>
				</div>
			</Card>

			<Card className="flex items-center justify-between">
				<span className="text-sm text-gray-300">Sign out of this device</span>
				<Button variant="destructive" size="sm" onClick={() => void signOut()}>
					<LogOut className="h-4 w-4" />
					Sign out
				</Button>
			</Card>
		</div>
	);
}
