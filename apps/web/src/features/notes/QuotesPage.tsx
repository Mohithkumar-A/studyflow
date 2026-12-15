import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { stickyNoteInputSchema, type StickyNoteInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

const DAILY_QUOTES = [
	{ text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
	{ text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
	{ text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
];

export function QuotesPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const dailyQuote = DAILY_QUOTES[new Date().getDate() % DAILY_QUOTES.length]!;

	const { data: notes = [] } = useQuery({
		queryKey: queryKeys.notes(userId),
		queryFn: async () => {
			const { data, error } = await supabase
				.from('sticky_notes')
				.select('*')
				.eq('user_id', userId)
				.order('created_at', { ascending: false });
			if (error) throw error;
			return data;
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<StickyNoteInput>({
		resolver: zodResolver(stickyNoteInputSchema),
		defaultValues: { text: '', author: '', category: 'Motivation' },
	});

	const createNote = useMutation({
		mutationFn: async (values: StickyNoteInput) => {
			const { error } = await supabase.from('sticky_notes').insert({
				user_id: userId,
				text: values.text,
				author: values.author ?? '',
				category: values.category ?? '',
				color_idx: notes.length % 5,
			});
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.notes(userId) });
			reset();
			toast.success('Sticky note pinned');
		},
	});

	const deleteNote = useMutation({
		mutationFn: async (id: string) => {
			await supabase.from('sticky_notes').delete().eq('id', id).eq('user_id', userId);
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.notes(userId) }),
	});

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-white">Motivation Board &amp; Sticky Notes</h1>
				<p className="text-sm text-gray-400">Personal reminders &amp; study affirmations</p>
			</div>

			<Card className="border-blue-500/30 bg-gradient-to-r from-blue-950/40 to-purple-950/40">
				<p className="text-lg font-medium text-white">&ldquo;{dailyQuote.text}&rdquo;</p>
				<p className="mt-2 text-xs text-blue-300">— {dailyQuote.author}</p>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Pin a New Sticky Note</CardTitle>
				</CardHeader>
				<form onSubmit={handleSubmit((v) => createNote.mutate(v))} className="flex flex-col gap-3 sm:flex-row">
					<Input placeholder="Write a reminder or goal..." className="flex-1" {...register('text')} />
					<Input placeholder="Tag (e.g. Exam Prep)" className="sm:w-44" {...register('category')} />
					<Button type="submit" className="w-full sm:w-auto">Pin Note</Button>
				</form>
			</Card>

			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{notes.map((note) => (
					<Card key={note.id} className="flex flex-col justify-between gap-3">
						<p className="text-sm text-gray-100">{note.text}</p>
						<div className="flex items-center justify-between text-xs text-gray-500">
							<span>{note.category || 'Note'}</span>
							<button
								type="button"
								onClick={() => deleteNote.mutate(note.id)}
								className="text-gray-500 hover:text-red-400"
								aria-label="Delete sticky note"
							>
								<Trash2 className="h-4 w-4" />
							</button>
						</div>
					</Card>
				))}
			</div>
		</div>
	);
}

