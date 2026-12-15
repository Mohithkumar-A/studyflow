import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { AuthShell } from './AuthShell';
import { useAuth } from './AuthContext';

export function AuthCallbackPage() {
	const navigate = useNavigate();
	const { refreshProfile } = useAuth();
	const [errorMsg, setErrorMsg] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		const run = async () => {
			const params = new URLSearchParams(window.location.search);
			const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

			const errDesc = params.get('error_description') || hashParams.get('error_description');
			if (errDesc) {
				if (!cancelled) setErrorMsg('This verification link is invalid or has expired.');
				return;
			}

			const flowType = params.get('type') || hashParams.get('type');
			const { data, error } = await supabase.auth.getSession();

			if (error || !data.session) {
				if (!cancelled) {
					setErrorMsg('We could not complete verification. Try signing in or requesting a new link.');
				}
				return;
			}

			if (flowType === 'recovery') {
				navigate('/reset-password', { replace: true });
				return;
			}

			const profile = await refreshProfile();
			if (cancelled) return;
			navigate(profile && !profile.onboarding_completed ? '/onboarding' : '/dashboard', {
				replace: true,
			});
		};

		void run();
		return () => {
			cancelled = true;
		};
	}, [navigate, refreshProfile]);

	if (errorMsg) {
		return (
			<AuthShell title="Verification failed" subtitle="Please request a new link.">
				<div className="space-y-4 text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-red-400">
						<AlertCircle className="h-6 w-6" />
					</div>
					<p className="text-sm text-gray-300">{errorMsg}</p>
					<Link to="/login" className="block">
						<Button className="w-full">Back to Sign in</Button>
					</Link>
				</div>
			</AuthShell>
		);
	}

	return (
		<AuthShell title="Completing verification" subtitle="One moment while we confirm your account…">
			<div className="flex justify-center py-6">
				<Loader2 className="h-6 w-6 animate-spin text-blue-400" />
			</div>
		</AuthShell>
	);
}
