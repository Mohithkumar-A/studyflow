import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Trash2, Info } from 'lucide-react';
import {
	calculateDerivedMarks,
	optimizeOngoingSemesterTargets,
	predictOngoingSemesterGPA,
	validateAssessmentMarks,
	type MatrixCell,
	type OngoingCourseInput,
} from '@studyflow/academic-engine';
import type { CourseType } from '@studyflow/types';
import { subjectInputSchema, type SubjectInput } from '@studyflow/validation';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dialog, DialogContent } from '@/components/ui/Dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';

function renderTargetCell(cell: MatrixCell) {
	if (cell.status === 'na') {
		return <span className="text-gray-600">—</span>;
	}
	if (cell.status === 'obtained') {
		return (
			<span className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
				{cell.obtained} / {cell.max}
			</span>
		);
	}
	if (cell.status === 'unattainable') {
		return (
			<span className="inline-flex items-center rounded-lg border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-300">
				Max {cell.max}
			</span>
		);
	}
	return (
		<span className="inline-flex items-center rounded-lg border border-dashed border-amber-500/50 bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300">
			Need {cell.target} / {cell.max}
		</span>
	);
}

function parseNullableNumber(raw: string): number | null {
	const trimmed = raw.trim();
	if (trimmed === '' || trimmed === '*') return null;
	const n = Number(trimmed);
	return Number.isNaN(n) ? null : n;
}

export function GradesPage() {
	const { user } = useAuth();
	const userId = user?.id ?? '';
	const queryClient = useQueryClient();

	const [open, setOpen] = useState(false);
	const [assumedMode, setAssumedMode] = useState<'pace' | 'custom'>('pace');
	const [customAssumedPct, setCustomAssumedPct] = useState<number>(75);
	const [targetGpaInput, setTargetGpaInput] = useState<number>(8.5);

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
		defaultValues: {
			semester: 1,
			name: '',
			code: '',
			credits: 3,
			faculty: '',
			is_lab: false,
			course_type: 'theory',
		},
	});

	const addSubject = useMutation({
		mutationFn: async (values: SubjectInput) => {
			const resolvedType: CourseType =
				values.credits === 0
					? 'completion'
					: values.course_type === 'lab' || values.is_lab
						? 'lab'
						: 'theory';

			const { data: created, error } = await supabase
				.from('subjects')
				.insert({
					user_id: userId,
					semester: values.semester,
					name: values.name,
					code: values.code,
					credits: values.credits,
					faculty: values.faculty,
					is_lab: resolvedType === 'lab',
					course_type: resolvedType,
					source: 'manual',
				})
				.select('*')
				.single();
			if (error) throw error;

			const derived = calculateDerivedMarks({}, resolvedType);
			await supabase.from('assessments').insert({
				user_id: userId,
				subject_id: created.id,
				assessment_status: resolvedType === 'completion' ? 'not_applicable' : 'pending',
				...derived,
				source: 'manual',
			});
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) });
			reset();
			setOpen(false);
			toast.success('Ongoing course added');
		},
		onError: (err: Error) => toast.error(err.message),
	});

	const updateCellMark = useMutation({
		mutationFn: async ({
			subjectId,
			field,
			value,
		}: {
			subjectId: string;
			field: 'mid1' | 'mid2' | 'tut1' | 'tut2' | 'project' | 'lt1' | 'lt2' | 'final_exam' | 'lab_remaining';
			value: number | null;
		}) => {
			const sub = subjects.find((s) => s.id === subjectId);
			if (!sub) return;
			const courseType: CourseType =
				sub.course_type ?? (sub.credits === 0 ? 'completion' : sub.is_lab ? 'lab' : 'theory');
			const existing = sub.assessment;

			const nextMarks = {
				mid1: existing?.mid1 ?? null,
				mid2: existing?.mid2 ?? null,
				ca1_max: (existing?.ca1_max === 40 ? 40 : 30) as 30 | 40,
				ca2_max: (existing?.ca2_max === 40 ? 40 : 30) as 30 | 40,
				tut1: existing?.tut1 ?? null,
				tut2: existing?.tut2 ?? null,
				project: existing?.project ?? null,
				lt1: existing?.lt1 ?? null,
				lt2: existing?.lt2 ?? null,
				lab_remaining: existing?.lab_remaining ?? null,
				final_exam: existing?.final_exam ?? null,
				[field]: value,
			};

			const validationErrors = validateAssessmentMarks(courseType, nextMarks);
			if (validationErrors.length > 0) {
				throw new Error(validationErrors[0]);
			}

			const derived = calculateDerivedMarks(
				{
					mid1: nextMarks.mid1 ?? 0,
					mid2: nextMarks.mid2 ?? 0,
					ca1_max: nextMarks.ca1_max,
					ca2_max: nextMarks.ca2_max,
					tut1: nextMarks.tut1 ?? 0,
					tut2: nextMarks.tut2 ?? 0,
					project: nextMarks.project ?? 0,
					lt1: nextMarks.lt1 ?? 0,
					lt2: nextMarks.lt2 ?? 0,
					lab_remaining: nextMarks.lab_remaining ?? 0,
					final_exam: nextMarks.final_exam ?? 0,
				},
				courseType,
			);

			const { error } = await supabase.from('assessments').upsert(
				{
					user_id: userId,
					subject_id: subjectId,
					...nextMarks,
					...derived,
					source: existing?.source ?? 'manual',
				},
				{ onConflict: 'subject_id' },
			);
			if (error) throw error;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) });
			toast.success('Marks updated');
		},
		onError: (err: Error) => toast.error(err.message),
	});

	const deleteSubject = useMutation({
		mutationFn: async (id: string) => {
			await supabase
				.from('subjects')
				.delete()
				.eq('id', id)
				.eq('user_id', userId)
				.eq('source', 'manual');
		},
		onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.subjects(userId) }),
	});

	const ongoingCourses: OngoingCourseInput[] = subjects.map((s) => ({
		id: s.id,
		name: s.name,
		code: s.code,
		credits: Number(s.credits),
		courseType: (s.course_type ?? (s.credits === 0 ? 'completion' : s.is_lab ? 'lab' : 'theory')) as CourseType,
		marks: {
			mid1: s.assessment?.mid1 ?? null,
			mid2: s.assessment?.mid2 ?? null,
			ca1_max: (s.assessment?.ca1_max === 40 ? 40 : 30) as 30 | 40,
			ca2_max: (s.assessment?.ca2_max === 40 ? 40 : 30) as 30 | 40,
			tut1: s.assessment?.tut1 ?? null,
			tut2: s.assessment?.tut2 ?? null,
			project: s.assessment?.project ?? null,
			lt1: s.assessment?.lt1 ?? null,
			lt2: s.assessment?.lt2 ?? null,
			lab_remaining: s.assessment?.lab_remaining ?? null,
			final_exam: s.assessment?.final_exam ?? null,
		},
		officialInternal: s.assessment?.official_internal ?? null,
		officialGrade: s.assessment?.official_grade ?? null,
		officialGradePoints: s.assessment?.official_grade_points ?? null,
	}));

	const prediction = predictOngoingSemesterGPA(ongoingCourses, {
		assumedRemainingPercent: assumedMode === 'custom' ? customAssumedPct : null,
	});

	const targetPlan = optimizeOngoingSemesterTargets(ongoingCourses, targetGpaInput);

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-white">
						Ongoing Semester SGPA &amp; CA Target Planner
					</h1>
					<p className="text-sm text-gray-400">
						Ongoing semester only · PSG Tech absolute grading (O ≥ 91, A+ ≥ 81, A ≥ 71, B+ ≥ 61, B ≥
						56, C ≥ 50) · Credits synced via{' '}
						<Link to="/dashboard/portal" className="text-blue-400 hover:underline">
							eCampus Portal
						</Link>
					</p>
				</div>
				<Button onClick={() => setOpen(true)}>
					<Plus className="h-4 w-4" />
					Add Ongoing Course
				</Button>
			</div>

			{subjects.length === 0 ? (
				<EmptyState
					title="No ongoing semester courses yet"
					description="Sync your eCampus portal to fetch ongoing courses & credits automatically, or add a course manually."
					action={<Button onClick={() => setOpen(true)}>Add Ongoing Course</Button>}
				/>
			) : (
				<>
					{/* Summary Strip */}
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<Card>
							<p className="text-xs text-gray-400">Projected Ongoing GPA</p>
							<p className="mt-1 text-3xl font-bold text-blue-400">
								{prediction.projectedSGPA !== null ? prediction.projectedSGPA.toFixed(2) : 'N/A'}
							</p>
							<p className="mt-1 text-xs text-gray-500">
								{assumedMode === 'pace'
									? 'Based on current CA/Tut pace'
									: `Assuming ${customAssumedPct}% on pending`}
							</p>
						</Card>
						<Card>
							<p className="text-xs text-gray-400">Attainable GPA Range</p>
							<p className="mt-1 text-2xl font-bold text-emerald-400">
								{prediction.minSGPA?.toFixed(2) ?? '0.00'} – {prediction.maxSGPA?.toFixed(2) ?? '0.00'}
							</p>
							<p className="mt-1 text-xs text-gray-500">Min (if pending = 0) to Max (100%)</p>
						</Card>
						<Card>
							<p className="text-xs text-gray-400">Ongoing Credits</p>
							<p className="mt-1 text-3xl font-bold text-purple-400">{prediction.totalCredits}</p>
							<p className="mt-1 text-xs text-gray-500">Zero-credit courses excluded from GPA</p>
						</Card>
						<Card>
							<p className="text-xs text-gray-400">Max Attainable GPA</p>
							<p className="mt-1 text-3xl font-bold text-amber-400">
								{targetPlan.maxAttainableSGPA.toFixed(2)}
							</p>
							<p className="mt-1 text-xs text-gray-500">Under current secured marks</p>
						</Card>
					</div>

					<Tabs defaultValue="predictor" className="space-y-4">
						<TabsList>
							<TabsTrigger value="predictor">1. Incomplete CA/Tut GPA Predictor</TabsTrigger>
							<TabsTrigger value="target">2. Target GPA → eCampus CA Matrix</TabsTrigger>
						</TabsList>

						{/* TAB 1: Ongoing Semester Prediction from Incomplete CA & Tutorial Marks */}
						<TabsContent value="predictor" className="space-y-4">
							<Card className="flex flex-wrap items-center justify-between gap-4 py-3">
								<div className="flex items-center gap-2 text-xs text-gray-300">
									<Info className="h-4 w-4 text-blue-400 shrink-0" />
									<span>
										Pending (<code className="text-amber-300">*</code> / blank) marks are never
										treated as zero — choose how pending assessments &amp; end-sem are estimated:
									</span>
								</div>
								<div className="flex flex-wrap items-center gap-3">
									<select
										value={assumedMode}
										onChange={(e) => setAssumedMode(e.target.value as 'pace' | 'custom')}
										className="h-9 rounded-xl border border-gray-700 bg-gray-950 px-3 text-xs text-gray-100"
									>
										<option value="pace">Extrapolate from Current Pace</option>
										<option value="custom">Custom Pending % Assumption</option>
									</select>
									{assumedMode === 'custom' && (
										<div className="flex items-center gap-2">
											<input
												type="range"
												min={0}
												max={100}
												value={customAssumedPct}
												onChange={(e) => setCustomAssumedPct(Number(e.target.value))}
											/>
											<span className="text-xs font-medium text-blue-400">
												{customAssumedPct}%
											</span>
										</div>
									)}
								</div>
							</Card>

							<Card className="overflow-x-auto p-0">
								<table className="w-full text-left text-xs">
									<thead className="border-b border-gray-800 text-gray-400">
										<tr>
											<th className="px-3 py-3">Course</th>
											<th className="px-3 py-3">Credits</th>
											<th className="px-3 py-3">CA1 / LT1 (30)</th>
											<th className="px-3 py-3">CA2 / LT2 (30)</th>
											<th className="px-3 py-3">Tut 1 (6)</th>
											<th className="px-3 py-3">Tut 2 (6)</th>
											<th className="px-3 py-3">AP (8)</th>
											<th className="px-3 py-3">EndSem / Rem</th>
											<th className="px-3 py-3">Internal</th>
											<th className="px-3 py-3">Range</th>
											<th className="px-3 py-3">Projected</th>
											<th className="px-3 py-3" />
										</tr>
									</thead>
									<tbody className="divide-y divide-gray-800">
										{subjects.map((s) => {
											const ev = prediction.courses.find((c) => c.id === s.id);
											const isLab = ev?.courseType === 'lab';
											const isComp = ev?.courseType === 'completion';
											const a = s.assessment;

											return (
												<tr key={s.id} className="hover:bg-gray-900/50">
													<td className="px-3 py-2.5">
														<p className="font-medium text-white">{s.name}</p>
														<p className="text-gray-500">
															{s.code || 'Manual'} · {ev?.courseType} · {ev?.assessmentCoveragePercent}%
															done
														</p>
													</td>
													<td className="px-3 py-2.5 text-gray-300">{s.credits}</td>

													{isComp ? (
														<td colSpan={6} className="px-3 py-2.5 text-center text-gray-500">
															Zero-credit completion course (excluded from GPA)
														</td>
													) : isLab ? (
														<>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.lt1 ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'lt1',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-16 text-xs"
																/>
															</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.lt2 ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'lt2',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-16 text-xs"
																/>
															</td>
															<td className="px-3 py-2 text-gray-600">—</td>
															<td className="px-3 py-2 text-gray-600">—</td>
															<td className="px-3 py-2 text-gray-600">—</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.5"
																	placeholder="* /40"
																	defaultValue={a?.lab_remaining ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'lab_remaining',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-20 text-xs"
																/>
															</td>
														</>
													) : (
														<>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.mid1 ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'mid1',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-16 text-xs"
																/>
															</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.mid2 ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'mid2',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-16 text-xs"
																/>
															</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.tut1 ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'tut1',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-14 text-xs"
																/>
															</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.tut2 ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'tut2',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-14 text-xs"
																/>
															</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="0.25"
																	placeholder="*"
																	defaultValue={a?.project ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'project',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-14 text-xs"
																/>
															</td>
															<td className="px-2 py-2">
																<Input
																	type="number"
																	step="1"
																	placeholder="* /100"
																	defaultValue={a?.final_exam ?? ''}
																	onBlur={(e) =>
																		updateCellMark.mutate({
																			subjectId: s.id,
																			field: 'final_exam',
																			value: parseNullableNumber(e.target.value),
																		})
																	}
																	className="h-8 w-20 text-xs"
																/>
															</td>
														</>
													)}

													<td className="px-3 py-2.5 text-gray-300">
														{isComp
															? '—'
															: `${ev?.projectedInternal ?? 0} / ${isLab ? 60 : 40}`}
													</td>
													<td className="px-3 py-2.5 text-gray-400">
														{isComp ? '—' : `${ev?.minGrade} → ${ev?.maxGrade}`}
													</td>
													<td className="px-3 py-2.5">
														<Badge variant="blue">
															{ev?.projectedGrade} ({ev?.projectedTotal.toFixed(1)})
														</Badge>
													</td>
													<td className="px-2 py-2 text-right">
														{s.source === 'manual' && (
															<button
																type="button"
																onClick={() => deleteSubject.mutate(s.id)}
																className="text-gray-500 hover:text-red-400"
																aria-label="Delete course"
															>
																<Trash2 className="h-4 w-4" />
															</button>
														)}
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</Card>
						</TabsContent>

						{/* TAB 2: Target GPA -> eCampus CA Marks Color-Coded Matrix */}
						<TabsContent value="target" className="space-y-4">
							<Card className="space-y-4">
								<CardHeader className="mb-0">
									<CardTitle>Set Target Ongoing Semester GPA</CardTitle>
									<div className="flex flex-wrap items-center gap-3">
										<Input
											type="number"
											min={5}
											max={10}
											step="0.05"
											value={targetGpaInput}
											onChange={(e) => setTargetGpaInput(Number(e.target.value) || 5)}
											className="h-9 w-28"
										/>
										<Badge variant={targetPlan.feasible ? 'green' : 'red'}>
											{targetPlan.feasible
												? `Achievable · Plan GPA ${targetPlan.achievedSGPA.toFixed(2)}`
												: `Max Attainable ${targetPlan.maxAttainableSGPA.toFixed(2)}`}
										</Badge>
									</div>
								</CardHeader>

								{targetPlan.reason && (
									<p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
										{targetPlan.reason}
									</p>
								)}

								{/* Color Legend */}
								<div className="flex flex-wrap items-center gap-4 text-xs">
									<span className="flex items-center gap-1.5 text-emerald-300">
										<span className="h-3 w-3 rounded border border-emerald-500/40 bg-emerald-500/20" />
										Already Obtained (eCampus / Entered)
									</span>
									<span className="flex items-center gap-1.5 text-amber-300">
										<span className="h-3 w-3 rounded border border-dashed border-amber-500/50 bg-amber-500/20" />
										Target Marks Needed in Pending CA / Tutorials
									</span>
									<span className="flex items-center gap-1.5 text-red-300">
										<span className="h-3 w-3 rounded border border-red-500/40 bg-red-500/20" />
										Unattainable Under Current Marks
									</span>
								</div>
							</Card>

							<Card className="overflow-x-auto p-0">
								<table className="w-full text-left text-xs">
									<thead className="border-b border-gray-800 text-gray-400">
										<tr>
											<th className="px-3 py-3">Course Code</th>
											<th className="px-3 py-3">Course Title</th>
											<th className="px-3 py-3">Credits</th>
											<th className="px-3 py-3">CA1 /30</th>
											<th className="px-3 py-3">CA2 /30</th>
											<th className="px-3 py-3">Tut 1 /6</th>
											<th className="px-3 py-3">Tut 2 /6</th>
											<th className="px-3 py-3">AP /8</th>
											<th className="px-3 py-3">LT1 /30</th>
											<th className="px-3 py-3">LT2 /30</th>
											<th className="px-3 py-3">Target Int</th>
											<th className="px-3 py-3">Req EndSem / Rem</th>
											<th className="px-3 py-3">Target Grade</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-gray-800">
										{targetPlan.plans.map((p) => (
											<tr key={p.courseId} className="hover:bg-gray-900/50">
												<td className="px-3 py-2.5 text-gray-400">{p.code || '—'}</td>
												<td className="px-3 py-2.5 font-medium text-white">{p.name}</td>
												<td className="px-3 py-2.5 text-gray-300">{p.credits}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.ca1)}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.ca2)}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.tut1)}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.tut2)}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.ap)}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.lt1)}</td>
												<td className="px-3 py-2.5">{renderTargetCell(p.cells.lt2)}</td>
												<td className="px-3 py-2.5 text-gray-300">
													{p.courseType === 'completion'
														? '—'
														: `${p.targetInternal} / ${p.courseType === 'lab' ? 60 : 40}`}
												</td>
												<td className="px-3 py-2.5">
													{p.courseType === 'completion' ? (
														'—'
													) : (
														<span
															className={
																p.feasible ? 'text-amber-300 font-medium' : 'text-red-400 font-medium'
															}
														>
															{p.requiredEndSemOrRemaining} / {p.maxRemaining}
														</span>
													)}
												</td>
												<td className="px-3 py-2.5">
													<Badge variant={p.feasible ? 'green' : 'red'}>
														{p.targetGrade}
													</Badge>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</Card>
						</TabsContent>
					</Tabs>
				</>
			)}

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Add Ongoing Semester Course">
					<form onSubmit={handleSubmit((v) => addSubject.mutate(v))} className="space-y-4">
						<div>
							<label className="mb-1 block text-xs text-gray-300">Course Title</label>
							<Input placeholder="Computer Networks" {...register('name')} />
						</div>
						<div className="grid grid-cols-3 gap-3">
							<div>
								<label className="mb-1 block text-xs text-gray-300">Code</label>
								<Input placeholder="23XT41" {...register('code')} />
							</div>
							<div>
								<label className="mb-1 block text-xs text-gray-300">Credits</label>
								<Input type="number" step="0.5" min={0} {...register('credits')} />
							</div>
							<div>
								<label className="mb-1 block text-xs text-gray-300">Type</label>
								<select
									{...register('course_type')}
									className="h-10 w-full rounded-xl border border-gray-700 bg-gray-950 px-2 text-xs text-gray-100"
								>
									<option value="theory">Theory (40:60)</option>
									<option value="lab">Lab (60:40)</option>
									<option value="completion">0-Credit</option>
								</select>
							</div>
						</div>
						<Button type="submit" className="w-full">
							Save Course
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
