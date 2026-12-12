import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import {
	calculateCGPA,
	calculateDerivedMarks,
	calculateMinimumRequiredFinal,
	predictHypotheticalCGPA,
} from '@studyflow/academic-engine';
import { subjectInputSchema, type SubjectInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';

export function GradesPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
	const [targetGrade, setTargetGrade] = useState<string>('A+');
	const [expectedFinal, setExpectedFinal] = useState<number>(80);

	const { data: subjects = [] } = useQuery({
		queryKey: queryKeys.subjects(userId),
		queryFn: async () => {
			const [{ data: sRows, error }, { data: aRows }] = await Promise.all([
				supabase.from('subjects').select('*').eq('user_id', userId).order('created_at'),
				supabase.from('assessments').select('*').eq('user_id', userId),
			]);
			if (error) throw error;
			const aMap = new Map((aRows ?? []).map((a) => [a.subject_id, a]));
			return sRows.map((s) => ({ ...s, assessment: aMap.get(s.id) ?? null }));
		},
		enabled: Boolean(userId),
	});

	const { register, handleSubmit, reset } = useForm<SubjectInput>({
		resolver: zodResolver(subjectInputSchema),
		defaultValues: { semester: 1, name: '', code: '', credits: 3, faculty: '', is_lab: false },
	});

	const addSubject = useMutation({
		mutationFn: async (values: SubjectInput) => {
			const { data: created, error } = await supabase
				.from('subjects')
				.insert({
					user_id: userId,
					...values,
					source: 'manual',
				})
				.select('*')
				.single();
			if (error) throw error;

			const derived = calculateDerivedMarks({});
			await supabase.from('assessments').insert({
				user_id: userId,
				subject_id: created.id,
				...derived,
				source: 'manual',
			});
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) });
			reset();
			setOpen(false);
			toast.success('Subject added');
		},
	});

	const updateFinalMark = useMutation({
		mutationFn: async ({ subjectId, finalExam }: { subjectId: string; finalExam: number }) => {
			const sub = subjects.find((s) => s.id === subjectId);
			const existing = sub?.assessment;
			const nextMarks = {
				mid1: Number(existing?.mid1 ?? 0),
				mid2: Number(existing?.mid2 ?? 0),
				tut1: Number(existing?.tut1 ?? 0),
				tut2: Number(existing?.tut2 ?? 0),
				project: Number(existing?.project ?? 0),
				final_exam: finalExam,
			};
			const derived = calculateDerivedMarks(nextMarks);
			await supabase.from('assessments').upsert(
				{
					user_id: userId,
					subject_id: subjectId,
					...nextMarks,
					...derived,
					source: existing?.source ?? 'manual',
				},
				{ onConflict: 'subject_id' },
			);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) });
			toast.success('Marks updated');
		},
	});

	const deleteSubject = useMutation({
		mutationFn: async (id: string) => {
			await supabase.from('subjects').delete().eq('id', id).eq('user_id', userId).eq('source', 'manual');
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) }),
	});

	const cgpaInputs = subjects.map((s) => ({
		id: s.id,
		credits: Number(s.credits),
		marks: {
			mid1: Number(s.assessment?.mid1 ?? 0),
			mid2: Number(s.assessment?.mid2 ?? 0),
			tut1: Number(s.assessment?.tut1 ?? 0),
			tut2: Number(s.assessment?.tut2 ?? 0),
			project: Number(s.assessment?.project ?? 0),
			final_exam: Number(s.assessment?.final_exam ?? 0),
		},
		derived: {
			internal_converted: Number(s.assessment?.internal_converted ?? 0),
			grade_points: Number(s.assessment?.grade_points ?? 0),
			total_score: Number(s.assessment?.total_score ?? 0),
		},
	}));

	const currentCGPA = calculateCGPA(cgpaInputs);
	const activeSub = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];
	const requiredResult = activeSub
		? calculateMinimumRequiredFinal(Number(activeSub.assessment?.internal_converted ?? 0), targetGrade)
		: null;
	const predictedCGPA = activeSub
		? predictHypotheticalCGPA(cgpaInputs, { [activeSub.id]: expectedFinal })
		: 0;

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-white">Grades &amp; CGPA Planner</h1>
					<p className="text-sm text-gray-400">
						Current CGPA: <strong className="text-emerald-400">{currentCGPA.toFixed(2)}</strong>
					</p>
				</div>
				<Button onClick={() => setOpen(true)}>
					<Plus className="h-4 w-4" />
					Add Subject
				</Button>
			</div>

			{subjects.length === 0 ? (
				<EmptyState
					title="No subjects found"
					description="Connect your eCampus portal or add subjects manually to calculate grades and CGPA."
					action={<Button onClick={() => setOpen(true)}>Add Subject</Button>}
				/>
			) : (
				<>
					<div className="grid gap-6 lg:grid-cols-2">
						<Card className="space-y-3">
							<CardHeader>
								<CardTitle>Target Grade Required Marks</CardTitle>
							</CardHeader>
							<div className="grid grid-cols-2 gap-3">
								<select
									value={activeSub?.id ?? ''}
									onChange={(e) => setSelectedSubjectId(e.target.value)}
									className="h-10 rounded-xl border border-gray-700 bg-gray-950 px-3 text-sm text-gray-100"
								>
									{subjects.map((s) => (
										<option key={s.id} value={s.id}>
											{s.name}
										</option>
									))}
								</select>
								<select
									value={targetGrade}
									onChange={(e) => setTargetGrade(e.target.value)}
									className="h-10 rounded-xl border border-gray-700 bg-gray-950 px-3 text-sm text-gray-100"
								>
									{['O', 'A+', 'A', 'B+', 'B', 'C'].map((g) => (
										<option key={g} value={g}>
											Target: {g}
										</option>
									))}
								</select>
							</div>
							{requiredResult && (
								<div className="rounded-xl border border-gray-800 bg-gray-950/70 p-3 text-sm">
									<div className="flex items-center justify-between">
										<span className="text-gray-300">Required Final Exam Score:</span>
										<Badge variant={requiredResult.feasible ? 'green' : 'red'}>
											{requiredResult.achievedAlready
												? 'Already Achieved (0)'
												: requiredResult.feasible
													? `${requiredResult.requiredFinalMarks} / 100`
													: `Impossible (${requiredResult.rawRequiredMarks} > 100)`}
										</Badge>
									</div>
								</div>
							)}
						</Card>

						<Card className="space-y-3">
							<CardHeader>
								<CardTitle>What-If CGPA Simulator</CardTitle>
							</CardHeader>
							<div className="flex items-center gap-3">
								<label className="text-xs text-gray-400">Expected Final ({activeSub?.name}):</label>
								<Input
									type="number"
									min={0}
									max={100}
									value={expectedFinal}
									onChange={(e) => setExpectedFinal(Number(e.target.value))}
									className="w-28"
								/>
							</div>
							<p className="text-sm text-gray-300">
								Hypothetical CGPA:{' '}
								<strong className="text-blue-400">{predictedCGPA.toFixed(2)}</strong>
							</p>
						</Card>
					</div>

					<Card className="overflow-x-auto p-0">
						<table className="w-full text-left text-sm">
							<thead className="border-b border-gray-800 text-xs text-gray-400">
								<tr>
									<th className="px-4 py-3">Subject</th>
									<th className="px-4 py-3">Credits</th>
									<th className="px-4 py-3">Internal (40)</th>
									<th className="px-4 py-3">Final Exam (100)</th>
									<th className="px-4 py-3">Total</th>
									<th className="px-4 py-3">Grade</th>
									<th className="px-4 py-3" />
								</tr>
							</thead>
							<tbody className="divide-y divide-gray-800">
								{subjects.map((s) => (
									<tr key={s.id}>
										<td className="px-4 py-3 font-medium text-white">
											{s.name} {s.code && <span className="text-xs text-gray-500">({s.code})</span>}
										</td>
										<td className="px-4 py-3 text-gray-300">{s.credits}</td>
										<td className="px-4 py-3 text-gray-300">
											{Number(s.assessment?.internal_converted ?? 0).toFixed(2)}
										</td>
										<td className="px-4 py-3">
											<Input
												type="number"
												min={0}
												max={100}
												defaultValue={Number(s.assessment?.final_exam ?? 0)}
												onBlur={(e) =>
													updateFinalMark.mutate({
														subjectId: s.id,
														finalExam: Number(e.target.value) || 0,
													})
												}
												className="h-8 w-24"
											/>
										</td>
										<td className="px-4 py-3 text-gray-200">
											{Number(s.assessment?.total_score ?? 0).toFixed(2)}
										</td>
										<td className="px-4 py-3">
											<Badge variant="blue">{s.assessment?.grade ?? 'F'}</Badge>
										</td>
										<td className="px-4 py-3 text-right">
											{s.source === 'manual' && (
												<button
													type="button"
													onClick={() => deleteSubject.mutate(s.id)}
													className="text-gray-500 hover:text-red-400"
													aria-label="Delete subject"
												>
													<Trash2 className="h-4 w-4" />
												</button>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</Card>
				</>
			)}

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Add Manual Subject">
					<form onSubmit={handleSubmit((v) => addSubject.mutate(v))} className="space-y-4">
						<div>
							<label className="mb-1 block text-xs text-gray-300">Subject Name</label>
							<Input placeholder="Computer Networks" {...register('name')} />
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div>
								<label className="mb-1 block text-xs text-gray-300">Course Code</label>
								<Input placeholder="23XT41" {...register('code')} />
							</div>
							<div>
								<label className="mb-1 block text-xs text-gray-300">Credits</label>
								<Input type="number" step="0.5" {...register('credits')} />
							</div>
						</div>
						<Button type="submit" className="w-full">
							Save Subject
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

