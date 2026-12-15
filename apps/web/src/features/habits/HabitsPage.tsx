import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Flame, Plus, Trash2 } from 'lucide-react';
import { calculateHabitStreak, toLocalDateKey } from '@studyflow/academic-engine';
import { habitInputSchema, type HabitInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';

export function HabitsPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const today = toLocalDateKey();

	const { data: habits = [] } = useQuery({
		queryKey: queryKeys.habits(userId),
		queryFn: async () => {
			const [{ data: hRows, error }, { data: cRows }] = await Promise.all([
				supabase.from('habits').select('*').eq('user_id', userId).order('created_at'),
				supabase.from('habit_completions').select('*').eq('user_id', userId),
			]);
			if (error) throw error;
			return hRows.map((h) => {
				const completions = (cRows ?? []).filter((c) => c.habit_id === h.id);
				const computedStreak = calculateHabitStreak(completions, h.frequency, today);
				return { ...h, completions, streak: computedStreak };
			});
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<HabitInput>({
		resolver: zodResolver(habitInputSchema),
		defaultValues: { name: '', frequency: 'Daily' },
	});

	const createHabit = useMutation({
		mutationFn: async (values: HabitInput) => {
			const { error } = await supabase.from('habits').insert({
				user_id: userId,
				name: values.name,
				frequency: values.frequency,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.habits(userId) });
			reset();
			setOpen(false);
			toast.success('Habit created');
		},
	});

	const toggleToday = useMutation({
		mutationFn: async (habit: (typeof habits)[number]) => {
			const existing = habit.completions.find((c) => c.completed_date === today);
			const nextCompleted = !(existing?.completed ?? false);

			await supabase.from('habit_completions').upsert(
				{
					user_id: userId,
					habit_id: habit.id,
					completed_date: today,
					completed: nextCompleted,
				},
				{ onConflict: 'habit_id,completed_date' },
			);

			const updatedCompletions = [
				...habit.completions.filter((c) => c.completed_date !== today),
				{ completed_date: today, completed: nextCompleted },
			];
			const nextStreak = calculateHabitStreak(updatedCompletions, habit.frequency, today);
			await supabase.from('habits').update({ streak: nextStreak }).eq('id', habit.id);
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.habits(userId) }),
	});

	const deleteHabit = useMutation({
		mutationFn: async (id: string) => {
			await supabase.from('habits').delete().eq('id', id).eq('user_id', userId);
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.habits(userId) }),
	});

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-white">Habits &amp; Streaks</h1>
					<p className="text-sm text-gray-400">Timezone-aware streaks ({today}, Asia/Kolkata)</p>
				</div>
				<Button onClick={() => setOpen(true)}>
					<Plus className="h-4 w-4" />
					Add Habit
				</Button>
			</div>

			{habits.length === 0 ? (
				<EmptyState
					title="No habits tracked"
					description="Build daily study consistency with streak tracking."
					action={<Button onClick={() => setOpen(true)}>Create Habit</Button>}
				/>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{habits.map((h) => {
						const doneToday = h.completions.some(
							(c) => c.completed_date === today && c.completed,
						);
						return (
							<Card key={h.id} className="flex flex-col justify-between gap-4">
								<div className="flex items-start justify-between gap-2">
									<div>
										<h3 className="font-semibold text-white">{h.name}</h3>
										<Badge className="mt-1">{h.frequency}</Badge>
									</div>
									<div className="flex items-center gap-1 text-amber-400">
										<Flame className="h-4 w-4" />
										<span className="text-sm font-bold">{h.streak}</span>
									</div>
								</div>

								<div className="flex items-center justify-between gap-2">
									<Button
										variant={doneToday ? 'secondary' : 'default'}
										size="sm"
										className="flex-1"
										onClick={() => toggleToday.mutate(h)}
									>
										{doneToday ? 'Completed Today' : 'Mark Done Today'}
									</Button>
									<Button
										variant="ghost"
										size="icon"
										aria-label="Delete habit"
										onClick={() => deleteHabit.mutate(h.id)}
									>
										<Trash2 className="h-4 w-4 text-gray-500 hover:text-red-400" />
									</Button>
								</div>
							</Card>
						);
					})}
				</div>
			)}

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="New Habit">
					<form onSubmit={handleSubmit((v) => createHabit.mutate(v))} className="space-y-4">
						<div>
							<label className="mb-1 block text-xs text-gray-300">Habit Name</label>
							<Input placeholder="Solve 2 DSA problems" {...register('name')} />
						</div>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Frequency</label>
							<select
								{...register('frequency')}
								className="h-10 w-full rounded-xl border border-gray-700 bg-gray-950 px-3 text-sm text-gray-100"
							>
								<option value="Daily">Daily</option>
								<option value="Weekdays">Weekdays</option>
								<option value="Weekends">Weekends</option>
								<option value="Weekly">Weekly</option>
							</select>
						</div>
						<Button type="submit" className="w-full">
							Save Habit
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

