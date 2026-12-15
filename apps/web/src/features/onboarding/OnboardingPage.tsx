import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
	CheckCircle2,
	Loader2,
	ShieldCheck,
	Sparkles,
	Target,
	GraduationCap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
	onboardingGoals,
	portalConnectSchema,
	type PortalConnectInput,
} from '@studyflow/validation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/features/auth/PasswordInput';
import { useAuth } from '@/features/auth/AuthContext';

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS = ['Welcome', 'Personalize', 'eCampus (Optional)', 'Done'] as const;

export function OnboardingPage() {
	const navigate = useNavigate();
	const { profile, refreshProfile, signOut } = useAuth();
	const [step, setStep] = useState<Step>(1);
	const [primaryGoal, setPrimaryGoal] = useState<string>(profile?.primary_goal ?? '');
	const [preferredFocus, setPreferredFocus] = useState<string>(profile?.preferred_focus ?? '');
	const [saving, setSaving] = useState(false);
	const [portalStatusMsg, setPortalStatusMsg] = useState<string | null>(null);
	const [portalError, setPortalError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<PortalConnectInput>({
		resolver: zodResolver(portalConnectSchema),
		defaultValues: { username: '', password: '', consentToStoreCredentials: false },
	});

	const savePreferences = async () => {
		setSaving(true);
		try {
			await api.patch('/api/auth/profile', {
				primary_goal: primaryGoal || null,
				preferred_focus: preferredFocus.trim() || null,
			});
			setStep(3);
		} catch {
			// Non-blocking: still let student proceed if optional prefs fail to persist
			toast.error('Could not save preferences right now. You can update them in Account Settings.');
			setStep(3);
		} finally {
			setSaving(false);
		}
	};

	const connectPortal = async (values: PortalConnectInput) => {
		setPortalError(null);
		setPortalStatusMsg(null);
		try {
			const res = await api.post<{ jobId?: string; status?: string }>(
				'/api/portal/connect',
				values,
			);
			setPortalStatusMsg(
				res.data.status === 'pending'
					? 'Connection request accepted — credential verification and academic sync are queued in the background. You can check progress anytime under eCampus Portal.'
					: 'Connection request submitted.',
			);
			setStep(4);
		} catch (err: unknown) {
			const msg =
				typeof err === 'object' && err !== null && 'response' in err
					? String(
							(err as { response?: { data?: { error?: string } } }).response?.data?.error ??
								'Could not queue portal connection.',
						)
					: 'Could not queue portal connection.';
			setPortalError(msg);
		}
	};

	const finishOnboarding = async () => {
		setSaving(true);
		try {
			await api.patch('/api/auth/profile', { onboarding_completed: true });
			await refreshProfile();
			navigate('/dashboard', { replace: true });
		} catch {
			toast.error('Unable to mark onboarding complete. Please try again.');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="flex min-h-screen flex-col items-center justify-center bg-gray-950 px-4 py-10 text-gray-100">
			<div className="w-full max-w-xl space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2.5">
						<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-sm font-black text-white">
							S
						</div>
						<span className="text-lg font-bold text-white">StudyFlow</span>
					</div>
					<button
						type="button"
						onClick={() => void signOut()}
						className="text-xs text-gray-400 hover:text-white cursor-pointer"
					>
						Sign out
					</button>
				</div>

				{/* Progress bar */}
				<div className="grid grid-cols-4 gap-2" aria-label="Onboarding progress">
					{STEP_LABELS.map((label, idx) => {
						const n = (idx + 1) as Step;
						const active = step >= n;
						return (
							<div key={label} className="space-y-1.5">
								<div
									className={`h-1.5 rounded-full transition-colors ${
										active ? 'bg-blue-500' : 'bg-gray-800'
									}`}
								/>
								<p className={`text-[11px] ${step === n ? 'text-blue-400 font-medium' : 'text-gray-500'}`}>
									{label}
								</p>
							</div>
						);
					})}
				</div>

				<Card className="p-6 sm:p-8">
					{step === 1 && (
						<div className="space-y-6">
							<div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10 text-blue-400">
								<Sparkles className="h-6 w-6" />
							</div>
							<div className="space-y-2">
								<h1 className="text-2xl font-bold text-white">Welcome to StudyFlow</h1>
								<p className="text-sm text-gray-400">
									Organize tasks, track habits, improve focus, monitor productivity, manage
									academics, and optionally connect PSG Tech eCampus.
								</p>
							</div>
							<Button className="w-full" onClick={() => setStep(2)}>
								Get Started
							</Button>
						</div>
					)}

					{step === 2 && (
						<div className="space-y-5">
							<div className="flex items-center gap-3">
								<Target className="h-5 w-5 text-blue-400" />
								<div>
									<h1 className="text-xl font-bold text-white">Personalize your focus</h1>
									<p className="text-xs text-gray-400">Optional — helps tailor your experience.</p>
								</div>
							</div>

							<div className="space-y-2">
								<p className="text-xs font-medium text-gray-300">What is your primary goal?</p>
								<div className="grid gap-2 sm:grid-cols-2">
									{onboardingGoals.map((goal) => (
										<button
											key={goal}
											type="button"
											onClick={() => setPrimaryGoal(goal)}
											className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
												primaryGoal === goal
													? 'border-blue-500 bg-blue-500/15 text-blue-300'
													: 'border-gray-800 bg-gray-950/60 text-gray-300 hover:border-gray-700'
											}`}
										>
											{goal}
										</button>
									))}
								</div>
							</div>

							<div>
								<label
									htmlFor="onboarding-focus"
									className="mb-1.5 block text-xs font-medium text-gray-300"
								>
									Current focus area (optional)
								</label>
								<Input
									id="onboarding-focus"
									placeholder="e.g., Semester 4 exams, DSA consistency"
									value={preferredFocus}
									onChange={(e) => setPreferredFocus(e.target.value)}
								/>
							</div>

							<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
								<Button variant="ghost" onClick={() => setStep(3)}>
									Skip
								</Button>
								<Button onClick={() => void savePreferences()} disabled={saving}>
									{saving ? 'Saving…' : 'Continue'}
								</Button>
							</div>
						</div>
					)}

					{step === 3 && (
						<div className="space-y-5">
							<div className="flex items-start gap-3">
								<GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
								<div>
									<h1 className="text-xl font-bold text-white">Connect PSG eCampus</h1>
									<p className="text-xs text-gray-400">
										Automatically bring your academic subjects, timetable, CA marks, exam
										schedule, and available results into StudyFlow.
									</p>
								</div>
							</div>

							<div className="flex items-start gap-2.5 rounded-xl border border-gray-800 bg-gray-950/70 p-3 text-xs text-gray-400">
								<ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
								<span>
									StudyFlow is an independent app, not the official PSG eCampus website. Connecting
									is completely optional—all productivity tools work without it.
								</span>
							</div>

							{portalError && (
								<p
									role="alert"
									className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300"
								>
									{portalError}
								</p>
							)}

							<form onSubmit={handleSubmit(connectPortal)} noValidate className="space-y-4">
								<div>
									<label htmlFor="onb-rollno" className="mb-1 block text-xs text-gray-300">
										PSG Roll Number
									</label>
									<Input
										id="onb-rollno"
										autoComplete="off"
										placeholder="e.g., 23XT01"
										{...register('username')}
									/>
									{errors.username && (
										<p className="mt-1 text-xs text-red-400">{errors.username.message}</p>
									)}
								</div>

								<div>
									<label htmlFor="onb-portal-pass" className="mb-1 block text-xs text-gray-300">
										eCampus Password
									</label>
									<PasswordInput
										id="onb-portal-pass"
										autoComplete="off"
										placeholder="Your eCampus password"
										{...register('password')}
									/>
									{errors.password && (
										<p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
									)}
								</div>

								<label className="flex items-start gap-2.5 text-xs text-gray-300 cursor-pointer">
									<input
										type="checkbox"
										className="mt-0.5 h-4 w-4 rounded border-gray-700 bg-gray-950"
										{...register('consentToStoreCredentials')}
									/>
									<span>
										I consent to StudyFlow encrypting (AES-256-GCM) and storing my eCampus
										credentials server-side for scheduled academic synchronization. I can
										disconnect anytime.
									</span>
								</label>
								{errors.consentToStoreCredentials && (
									<p className="text-xs text-red-400">
										{errors.consentToStoreCredentials.message}
									</p>
								)}

								<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
									<Button type="button" variant="ghost" onClick={() => setStep(4)}>
										Skip for Now
									</Button>
									<Button type="submit" disabled={isSubmitting}>
										{isSubmitting ? (
											<>
												<Loader2 className="h-4 w-4 animate-spin" />
												Submitting…
											</>
										) : (
											'Connect eCampus'
										)}
									</Button>
								</div>
							</form>
						</div>
					)}

					{step === 4 && (
						<div className="space-y-5 text-center">
							<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
								<CheckCircle2 className="h-6 w-6" />
							</div>
							<div className="space-y-2">
								<h1 className="text-2xl font-bold text-white">You&apos;re All Set</h1>
								<p className="text-sm text-gray-400">
									{portalStatusMsg ??
										'Your workspace is ready. You can connect PSG eCampus anytime from the sidebar.'}
								</p>
							</div>
							<Button
								className="w-full"
								disabled={saving}
								onClick={() => void finishOnboarding()}
							>
								{saving ? 'Opening Dashboard…' : 'Go to Dashboard'}
							</Button>
						</div>
					)}
				</Card>
			</div>
		</div>
	);
}
