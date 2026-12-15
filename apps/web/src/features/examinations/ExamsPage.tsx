import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { examInputSchema, type ExamInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';

export function ExamsPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);

	const { data: exams = [] } = useQuery({
		queryKey: queryKeys.exams(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('exam_schedules')
				.select('*')
				.eq('user_id', userId)
				.order('exam_date', { ascending: true });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<ExamInput>({
		resolver: zodResolver(examInputSchema),
		defaultValues: { exam_name: '', subject: '', exam_date: '', time_slot: '', venue: '' },
	});

	const createExam = useMutation({
		mutationFn: async (values: ExamInput) => {
			const { error } = await supabase.from('exam_schedules').insert({
				user_id: userId,
				...values,
				source: 'manual',
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.exams(userId) });
			reset();
			setOpen(false);
			toast.success('Exam added');
		},
	});

	const deleteExam = useMutation({
		mutationFn: async (id: string) => {
			await supabase
				.from('exam_schedules')
				.delete()
				.eq('id', id)
				.eq('user_id', userId)
				.eq('source', 'manual');
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.exams(userId) }),
	});

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-white">Exam Countdown</h1>
					<p className="text-sm text-gray-400">CA tests from eCampus + manual exam schedules</p>
				</div>
				<Button onClick={() => setOpen(true)}>
					<Plus className="h-4 w-4" />
					Add Exam
				</Button>
			</div>

			{exams.length === 0 ? (
				<EmptyState
					title="No exams scheduled"
					description="Sync your eCampus portal or add an upcoming exam manually."
				/>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{exams.map((ex) => {
						const daysLeft = differenceInCalendarDays(parseISO(ex.exam_date), new Date());
						return (
							<Card key={ex.id} className="space-y-3">
								<div className="flex items-start justify-between gap-2">
									<div>
										<h3 className="font-semibold text-white">{ex.exam_name}</h3>
										<p className="text-xs text-gray-400">
											{ex.exam_date} {ex.time_slot ? `· ${ex.time_slot}` : ''}
										</p>
									</div>
									<Badge variant={daysLeft <= 3 ? 'red' : daysLeft <= 10 ? 'amber' : 'blue'}>
										{daysLeft >= 0 ? `${daysLeft}d left` : 'Completed'}
									</Badge>
								</div>
								<div className="flex flex-wrap items-center justify-between gap-3">
									<Badge variant={ex.source === 'portal' ? 'purple' : 'default'}>
										{ex.source}
									</Badge>
									{ex.source === 'manual' && (
										<button
											type="button"
											onClick={() => deleteExam.mutate(ex.id)}
											className="text-gray-500 hover:text-red-400"
											aria-label="Delete exam"
										>
											<Trash2 className="h-4 w-4" />
										</button>
									)}
								</div>
							</Card>
						);
					})}
				</div>
			)}

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Add Exam">
					<form onSubmit={handleSubmit((v) => createExam.mutate(v))} className="space-y-4">
						<div>
							<label className="mb-1 block text-xs text-gray-300">Exam Name</label>
							<Input placeholder="Semester End Exam — Algorithms" {...register('exam_name')} />
						</div>
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div>
								<label className="mb-1 block text-xs text-gray-300">Date</label>
								<Input type="date" {...register('exam_date')} />
							</div>
							<div>
								<label className="mb-1 block text-xs text-gray-300">Time</label>
								<Input placeholder="9:00 AM" {...register('time_slot')} />
							</div>
						</div>
						<Button type="submit" className="w-full">
							Save Exam
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

