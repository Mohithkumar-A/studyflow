import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { RefreshCw, Unplug } from 'lucide-react';
import { portalConnectSchema, type PortalConnectInput } from '@studyflow/validation';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { timeAgo } from '@/lib/utils';

interface PortalStatusResponse {
	isConnected: boolean;
	lastSynced: string | null;
	syncStatus: string;
	recordCounts: {
		caMarks: number;
		timetable: number;
		subjects: number;
		examTimetable: number;
	};
	activeJob: { id: string; status: string } | null;
}

interface SyncHistoryItem {
	id: string;
	status: string;
	message: string;
	records_fetched: number;
	duration_ms: number;
	created_at: string;
}

export function PortalPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();

	const { data: status } = useQuery({
		queryKey: queryKeys.portalStatus(userId),
		queryFn: async () => {
			const res = await api.get<PortalStatusResponse>('/api/portal/status');
			return res.data;
		},
		enabled: Boolean(userId),
	});

	const { data: history = [] } = useQuery({
		queryKey: queryKeys.syncHistory(userId),
		queryFn: async () => {
			const res = await api.get<{ syncHistory: SyncHistoryItem[] }>('/api/portal/synchistory');
			return res.data.syncHistory;
		},
		enabled: Boolean(userId),
	});

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<PortalConnectInput>({
		resolver: zodResolver(portalConnectSchema),
		defaultValues: { username: '', password: '', consentToStoreCredentials: false },
	});

	const connectMutation = useMutation({
		mutationFn: async (values: PortalConnectInput) => {
			const res = await api.post('/api/portal/connect', values);
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.portalStatus(userId) });
			reset();
			toast.success('Portal connected! Background sync queued.');
		},
		onError: () => toast.error('Failed to connect portal credentials'),
	});

	const syncMutation = useMutation({
		mutationFn: async () => {
			const res = await api.post('/api/portal/sync');
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.portalStatus(userId) });
			toast.success('Sync job queued (HTTP 202)');
		},
	});

	const disconnectMutation = useMutation({
		mutationFn: async () => {
			await api.delete('/api/portal/disconnect');
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.portalStatus(userId) });
			toast.success('Portal disconnected');
		},
	});

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-white">PSG Tech eCampus Portal</h1>
					<p className="text-sm text-gray-400">
						AES-256-GCM encrypted credentials · Queued background worker synchronization
					</p>
				</div>
				{status?.isConnected && (
					<div className="flex flex-wrap gap-2">
						<Button onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending}>
							<RefreshCw className="h-4 w-4" />
							Sync Now
						</Button>
						<Button
							variant="destructive"
							onClick={() => disconnectMutation.mutate()}
							disabled={disconnectMutation.isPending}
						>
							<Unplug className="h-4 w-4" />
							Disconnect
						</Button>
					</div>
				)}
			</div>

			{!status?.isConnected ? (
				<Card className="max-w-lg">
					<CardHeader>
						<CardTitle>Connect eCampus Account</CardTitle>
					</CardHeader>
					<form
						onSubmit={handleSubmit((v) => connectMutation.mutate(v))}
						className="space-y-4"
					>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Roll Number</label>
							<Input placeholder="23XT01" {...register('username')} />
							{errors.username && (
								<p className="mt-1 text-xs text-red-400">{errors.username.message}</p>
							)}
						</div>
						<div>
							<label className="mb-1 block text-xs text-gray-300">eCampus Password</label>
							<Input type="password" placeholder="••••••••" {...register('password')} />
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
								I consent to StudyFlow encrypting (AES-256-GCM) and storing my eCampus credentials
								server-side for scheduled academic synchronization.
							</span>
						</label>
						{errors.consentToStoreCredentials && (
							<p className="text-xs text-red-400">{errors.consentToStoreCredentials.message}</p>
						)}
						<Button type="submit" className="w-full" disabled={isSubmitting}>
							{isSubmitting ? 'Connecting…' : 'Connect & Queue Initial Sync'}
						</Button>
					</form>
				</Card>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<Card>
						<p className="text-xs text-gray-400">Sync Status</p>
						<Badge className="mt-2" variant={status.syncStatus === 'error' ? 'red' : 'green'}>
							{status.activeJob ? `Job ${status.activeJob.status}` : status.syncStatus}
						</Badge>
						<p className="mt-2 text-xs text-gray-500">Last synced: {timeAgo(status.lastSynced)}</p>
					</Card>
					<Card>
						<p className="text-xs text-gray-400">Subjects Scraped</p>
						<p className="mt-1 text-2xl font-bold text-white">{status.recordCounts.subjects}</p>
					</Card>
					<Card>
						<p className="text-xs text-gray-400">CA Marks Rows</p>
						<p className="mt-1 text-2xl font-bold text-white">{status.recordCounts.caMarks}</p>
					</Card>
					<Card>
						<p className="text-xs text-gray-400">Timetable Slots</p>
						<p className="mt-1 text-2xl font-bold text-white">{status.recordCounts.timetable}</p>
					</Card>
				</div>
			)}

			<Card>
				<CardHeader>
					<CardTitle>Synchronization History</CardTitle>
				</CardHeader>
				{history.length === 0 ? (
					<p className="text-sm text-gray-500">No sync runs recorded yet.</p>
				) : (
					<ul className="divide-y divide-gray-800 text-sm">
						{history.map((h) => (
							<li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
								<div className="min-w-0">
									<p className="text-gray-200">{h.message}</p>
									<p className="text-xs text-gray-500">
										{new Date(h.created_at).toLocaleString()} · {h.duration_ms}ms
									</p>
								</div>
								<Badge variant={h.status === 'error' ? 'red' : 'green'}>
									{h.status} ({h.records_fetched})
								</Badge>
							</li>
						))}
					</ul>
				)}
			</Card>
		</div>
	);
}

