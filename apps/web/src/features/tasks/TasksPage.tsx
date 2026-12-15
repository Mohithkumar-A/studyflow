import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Check, Plus, Trash2 } from 'lucide-react';
import { taskInputSchema, type TaskInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { EmptyState, Skeleton } from '@/components/ui/EmptyState';

export function TasksPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);

	const { data: tasks = [], isLoading } = useQuery({
		queryKey: queryKeys.tasks(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('tasks')
				.select('*')
				.eq('user_id', userId)
				.order('completed', { ascending: true })
				.order('due_date', { ascending: true });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<TaskInput>({
		resolver: zodResolver(taskInputSchema),
		defaultValues: {
			task_name: '',
			subject: '',
			due_date: '',
			priority: 'medium',
			reminder_frequency: 'once',
		},
	});

	const createMutation = useMutation({
		mutationFn: async (values: TaskInput) => {
			const { error } = await supabase.from('tasks').insert({
				user_id: userId,
				task_name: values.task_name,
				description: values.description ?? '',
				subject: values.subject ?? '',
				due_date: values.due_date || null,
				due_time: values.due_time ?? '',
				priority: values.priority,
				reminder_frequency: values.reminder_frequency,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) });
			toast.success('Task added');
			reset();
			setOpen(false);
		},
		onError: (err: Error) => toast.error(err.message),
	});

	const toggleMutation = useMutation({
		mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
			const { error } = await supabase
				.from('tasks')
				.update({ completed: !completed })
				.eq('id', id)
				.eq('user_id', userId);
			if (error) throw error;
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) }),
	});

	const deleteMutation = useMutation({
		mutationFn: async (id: string) => {
			const { error } = await supabase
				.from('tasks')
				.delete()
				.eq('id', id)
				.eq('user_id', userId);
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.tasks(userId) });
			toast.success('Task deleted');
		},
	});

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-white">Tasks</h1>
					<p className="text-sm text-gray-400">Persisted in Supabase across all your devices</p>
				</div>
				<Button onClick={() => setOpen(true)}>
					<Plus className="h-4 w-4" />
					Add Task
				</Button>
			</div>

			{isLoading ? (
				<div className="space-y-2">
					<Skeleton className="h-14 w-full" />
					<Skeleton className="h-14 w-full" />
				</div>
			) : tasks.length === 0 ? (
				<EmptyState
					title="No tasks yet"
					description="Create your first academic task or assignment reminder."
					action={<Button onClick={() => setOpen(true)}>Create Task</Button>}
				/>
			) : (
				<Card className="divide-y divide-gray-800 p-0">
					{tasks.map((task) => (
						<div key={task.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
							<div className="flex items-center gap-3 min-w-0">
								<button
									type="button"
									aria-label={`Toggle ${task.task_name}`}
									onClick={() =>
										toggleMutation.mutate({ id: task.id, completed: task.completed })
									}
									className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
										task.completed
											? 'border-emerald-500 bg-emerald-500 text-white'
											: 'border-gray-600 hover:border-blue-400'
									}`}
								>
									{task.completed && <Check className="h-3.5 w-3.5" />}
								</button>
								<div className="min-w-0">
									<p
										className={`truncate text-sm font-medium ${
											task.completed ? 'line-through text-gray-500' : 'text-gray-100'
										}`}
									>
										{task.task_name}
									</p>
									<p className="text-xs text-gray-500">
										{task.subject || 'General'} {task.due_date ? `· Due ${task.due_date}` : ''}
									</p>
								</div>
							</div>

							<div className="flex items-center gap-2 shrink-0">
								<Badge
									variant={
										task.priority === 'high'
											? 'red'
											: task.priority === 'medium'
												? 'amber'
												: 'default'
									}
								>
									{task.priority}
								</Badge>
								<Button
									variant="ghost"
									size="icon"
									aria-label="Delete task"
									onClick={() => deleteMutation.mutate(task.id)}
								>
									<Trash2 className="h-4 w-4 text-gray-500 hover:text-red-400" />
								</Button>
							</div>
						</div>
					))}
				</Card>
			)}

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="New Task">
					<form
						onSubmit={handleSubmit((v) => createMutation.mutate(v))}
						className="space-y-4"
					>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Task Name</label>
							<Input placeholder="Complete Discrete Math Worksheet" {...register('task_name')} />
							{errors.task_name && (
								<p className="mt-1 text-xs text-red-400">{errors.task_name.message}</p>
							)}
						</div>
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div>
								<label className="mb-1 block text-xs text-gray-300">Subject</label>
								<Input placeholder="23XT21" {...register('subject')} />
							</div>
							<div>
								<label className="mb-1 block text-xs text-gray-300">Due Date</label>
								<Input type="date" {...register('due_date')} />
							</div>
						</div>
						<div>
							<label className="mb-1 block text-xs text-gray-300">Priority</label>
							<select
								{...register('priority')}
								className="h-10 w-full rounded-xl border border-gray-700 bg-gray-950 px-3 text-sm text-gray-100"
							>
								<option value="high">High</option>
								<option value="medium">Medium</option>
								<option value="low">Low</option>
							</select>
						</div>
						<Button type="submit" className="w-full" disabled={isSubmitting}>
							Save Task
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

