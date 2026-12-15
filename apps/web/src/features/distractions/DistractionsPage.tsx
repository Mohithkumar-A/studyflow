import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { DISTRACTION_CATEGORIES } from '@studyflow/config';
import { distractionInputSchema, type DistractionInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { EChart } from '@/components/ui/EChart';

export function DistractionsPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();

	const { data: logs = [] } = useQuery({
		queryKey: queryKeys.distractions(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('distractions')
				.select('*')
				.eq('user_id', userId)
				.order('logged_at', { ascending: false });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<DistractionInput>({
		resolver: zodResolver(distractionInputSchema),
		defaultValues: { category: 'YouTube', minutes: 15 },
	});

	const addDistraction = useMutation({
		mutationFn: async (values: DistractionInput) => {
			const { error } = await supabase.from('distractions').insert({
				user_id: userId,
				category: values.category,
				minutes: values.minutes,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.distractions(userId) });
			reset();
			toast.success('Distraction logged');
		},
	});

	const deleteLog = useMutation({
		mutationFn: async (id: string) => {
			await supabase.from('distractions').delete().eq('id', id).eq('user_id', userId);
		},
		onSuccess: () =>
			void queryClient.invalidateQueries({ queryKey: queryKeys.distractions(userId) }),
	});

	const totalsByCategory = DISTRACTION_CATEGORIES.map((cat) => ({
		name: cat,
		value: logs.filter((l) => l.category === cat).reduce((s, l) => s + l.minutes, 0),
	})).filter((d) => d.value > 0);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-white">Distraction Tracker</h1>
				<p className="text-sm text-gray-400">Identify and minimize focus leaks</p>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Log Distraction</CardTitle>
					</CardHeader>
					<form
						onSubmit={handleSubmit((v) => addDistraction.mutate(v))}
						className="space-y-4"
					>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Category</label>
							<select
								{...register('category')}
								className="h-10 w-full rounded-xl border border-gray-700 bg-gray-950 px-3 text-sm text-gray-100"
							>
								{DISTRACTION_CATEGORIES.map((c) => (
									<option key={c} value={c}>
										{c}
									</option>
								))}
							</select>
						</div>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Minutes</label>
							<Input type="number" min={1} {...register('minutes')} />
						</div>
						<Button type="submit" className="w-full">
							Log Minutes
						</Button>
					</form>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Breakdown by Category</CardTitle>
					</CardHeader>
					{totalsByCategory.length === 0 ? (
						<p className="text-sm text-gray-500">No distractions logged yet.</p>
					) : (
						<EChart
							ariaLabel="Distraction minutes by category"
							height={240}
							option={{
								tooltip: { trigger: 'item' },
								series: [
									{
										type: 'pie',
										radius: ['45%', '72%'],
										data: totalsByCategory,
										label: { color: '#d1d5db' },
									},
								],
							}}
						/>
					)}
				</Card>
			</div>

			<Card className="divide-y divide-gray-800 p-0">
				{logs.map((l) => (
					<div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
						<div className="min-w-0">
							<span className="font-medium text-white">{l.category}</span>
							<span className="ml-2 text-xs text-gray-500">
								{new Date(l.logged_at).toLocaleDateString()}
							</span>
						</div>
						<div className="flex items-center gap-3">
							<span className="text-red-400">{l.minutes}m</span>
							<button
								type="button"
								onClick={() => deleteLog.mutate(l.id)}
								className="text-gray-500 hover:text-red-400"
								aria-label="Delete distraction log"
							>
								<Trash2 className="h-4 w-4" />
							</button>
						</div>
					</div>
				))}
			</Card>
		</div>
	);
}

