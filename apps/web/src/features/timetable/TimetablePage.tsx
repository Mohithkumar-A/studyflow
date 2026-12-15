import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { DAYS_OF_WEEK } from '@studyflow/config';
import { timetableInputSchema, type TimetableInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent } from '@/components/ui/Dialog';

export function TimetablePage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);

	const { data: entries = [] } = useQuery({
		queryKey: queryKeys.timetable(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('timetable_entries')
				.select('*')
				.eq('user_id', userId)
				.order('period', { ascending: true });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<TimetableInput>({
		resolver: zodResolver(timetableInputSchema),
		defaultValues: { day: 'Monday', period: 1, time_slot: '8.30 - 9.20', subject: '', is_lab: false },
	});

	const createEntry = useMutation({
		mutationFn: async (values: TimetableInput) => {
			const { error } = await supabase.from('timetable_entries').insert({
				user_id: userId,
				...values,
				source: 'manual',
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.timetable(userId) });
			reset();
			setOpen(false);
			toast.success('Manual session added');
		},
	});

	const deleteManual = useMutation({
		mutationFn: async (id: string) => {
			const { error } = await supabase
				.from('timetable_entries')
				.delete()
				.eq('id', id)
				.eq('user_id', userId)
				.eq('source', 'manual');
			if (error) throw error;
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.timetable(userId) }),
	});

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-white">Weekly Timetable</h1>
					<p className="text-sm text-gray-400">
						Portal-synced classes are protected; manual sessions can be added or removed
					</p>
				</div>
				<Button onClick={() => setOpen(true)}>
					<Plus className="h-4 w-4" />
					Add Manual Slot
				</Button>
			</div>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
				{DAYS_OF_WEEK.slice(0, 6).map((day) => {
					const daySessions = entries.filter((e) => e.day === day);
					return (
						<Card key={day}>
							<CardHeader>
								<CardTitle>{day}</CardTitle>
								<Badge>{daySessions.length} slots</Badge>
							</CardHeader>
							{daySessions.length === 0 ? (
								<p className="text-xs text-gray-500">No classes scheduled</p>
							) : (
								<ul className="space-y-2">
									{daySessions.map((s) => (
										<li
											key={s.id}
											className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
												s.is_continuation
													? 'border-gray-800/60 bg-gray-950/30 opacity-65'
													: 'border-gray-800 bg-gray-950/80'
											}`}
										>
											<div className="min-w-0">
												<p className="truncate font-medium text-gray-200">
													{s.subject} {s.is_continuation ? '(cont.)' : ''}
												</p>
												<p className="text-gray-500">
													{s.time_slot} {s.classroom ? `· ${s.classroom}` : ''}
												</p>
											</div>
											<div className="flex items-center gap-1.5 shrink-0">
												{s.is_lab && <Badge variant="purple">Lab</Badge>}
												<Badge variant={s.source === 'portal' ? 'blue' : 'default'}>
													{s.source}
												</Badge>
												{s.source === 'manual' && (
													<button
														type="button"
														aria-label="Delete manual session"
														onClick={() => deleteManual.mutate(s.id)}
														className="p-1 text-gray-500 hover:text-red-400"
													>
														<Trash2 className="h-3.5 w-3.5" />
													</button>
												)}
											</div>
										</li>
									))}
								</ul>
							)}
						</Card>
					);
				})}
			</div>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Add Manual Timetable Session">
					<form onSubmit={handleSubmit((v) => createEntry.mutate(v))} className="space-y-4">
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div>
								<label className="mb-1 block text-xs text-gray-300">Day</label>
								<select
									{...register('day')}
									className="h-10 w-full rounded-xl border border-gray-700 bg-gray-950 px-3 text-sm text-gray-100"
								>
									{DAYS_OF_WEEK.map((d) => (
										<option key={d} value={d}>
											{d}
										</option>
									))}
								</select>
							</div>
							<div>
								<label className="mb-1 block text-xs text-gray-300">Time Slot</label>
								<Input placeholder="8.30 - 9.20" {...register('time_slot')} />
							</div>
						</div>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Subject</label>
							<Input placeholder="Operating Systems" {...register('subject')} />
						</div>
						<Button type="submit" className="w-full">
							Add Session
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

