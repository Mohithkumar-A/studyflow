import { DEFAULT_GRADE_SCALE } from '@studyflow/config';
import {
	applyRounding,
	evaluateCourse,
	round2,
	type CourseEvaluation,
} from './gradeCalc.js';
import type { OngoingCourseInput } from './cgpaCalc.js';

export type CellStatus = 'obtained' | 'target' | 'unattainable' | 'na';

export interface MatrixCell {
	obtained: number | null;
	target: number | null;
	max: number;
	status: CellStatus;
}

export interface CourseTargetPlan {
	courseId: string;
	code: string;
	name: string;
	credits: number;
	courseType: 'theory' | 'lab' | 'completion';
	targetGrade: string;
	targetGradePoints: number;
	targetTotal: number;
	targetInternal: number;
	requiredEndSemOrRemaining: number;
	maxRemaining: number;
	feasible: boolean;
	cells: {
		ca1: MatrixCell;
		ca2: MatrixCell;
		tut1: MatrixCell;
		tut2: MatrixCell;
		ap: MatrixCell;
		lt1: MatrixCell;
		lt2: MatrixCell;
	};
}

export interface TargetOptimizationResult {
	targetGpa: number;
	feasible: boolean;
	achievedSGPA: number;
	maxAttainableSGPA: number;
	totalCredits: number;
	reason: string | null;
	plans: CourseTargetPlan[];
}

function buildCell(obtained: number | null, max: number, target: number | null, feasible: boolean): MatrixCell {
	if (obtained !== null) {
		return { obtained: round2(obtained), target: null, max, status: 'obtained' };
	}
	if (target === null) {
		return { obtained: null, target: null, max, status: 'na' };
	}
	return {
		obtained: null,
		target: round2(Math.min(max, Math.max(0, target))),
		max,
		status: feasible && target <= max + 0.01 ? 'target' : 'unattainable',
	};
}

function allocateCourseTargetMarks(
	course: OngoingCourseInput,
	evalInfo: CourseEvaluation,
	targetGrade: string,
	targetPoints: number,
	targetTotal: number,
): CourseTargetPlan {
	const naCell: MatrixCell = { obtained: null, target: null, max: 0, status: 'na' };

	if (course.courseType === 'completion' || course.credits <= 0) {
		return {
			courseId: course.id,
			code: course.code,
			name: course.name,
			credits: 0,
			courseType: 'completion',
			targetGrade: 'Completed',
			targetGradePoints: 0,
			targetTotal: 0,
			targetInternal: 0,
			requiredEndSemOrRemaining: 0,
			maxRemaining: 0,
			feasible: true,
			cells: { ca1: naCell, ca2: naCell, tut1: naCell, tut2: naCell, ap: naCell, lt1: naCell, lt2: naCell },
		};
	}

	if (course.courseType === 'lab') {
		const lt1 = course.marks.lt1 ?? course.marks.mid1 ?? null;
		const lt2 = course.marks.lt2 ?? course.marks.mid2 ?? null;
		const rem = course.marks.lab_remaining ?? null;

		const minInt = (lt1 ?? 0) + (lt2 ?? 0);
		const maxInt = (lt1 ?? 30) + (lt2 ?? 30);

		// Aim internals proportionally to targetTotal (out of 60) while keeping remaining <= 40
		const minRequiredIntForFeasibility = Math.max(minInt, targetTotal - (rem ?? 40));
		const idealInt = Math.min(maxInt, Math.max(minRequiredIntForFeasibility, Math.round((targetTotal / 100) * 60)));
		const neededPendingInt = Math.max(0, idealInt - minInt);

		const pendingCount = (lt1 === null ? 1 : 0) + (lt2 === null ? 1 : 0);
		const perPendingLt = pendingCount > 0 ? neededPendingInt / pendingCount : 0;

		const effectiveInt = minInt + (lt1 === null ? perPendingLt : 0) + (lt2 === null ? perPendingLt : 0);
		const reqRem = Math.max(0, Math.ceil(targetTotal - effectiveInt - 1e-9));
		const feasible = effectiveInt <= maxInt && reqRem <= 40;

		return {
			courseId: course.id,
			code: course.code,
			name: course.name,
			credits: course.credits,
			courseType: 'lab',
			targetGrade,
			targetGradePoints: targetPoints,
			targetTotal,
			targetInternal: round2(effectiveInt),
			requiredEndSemOrRemaining: rem ?? reqRem,
			maxRemaining: 40,
			feasible,
			cells: {
				ca1: naCell,
				ca2: naCell,
				tut1: naCell,
				tut2: naCell,
				ap: naCell,
				lt1: buildCell(lt1, 30, lt1 === null ? perPendingLt : null, feasible),
				lt2: buildCell(lt2, 30, lt2 === null ? perPendingLt : null, feasible),
			},
		};
	}

	// Theory course
	const ca1Max = course.marks.ca1_max === 40 ? 40 : 30;
	const ca2Max = course.marks.ca2_max === 40 ? 40 : 30;
	const ca1 = course.marks.mid1 ?? null;
	const ca2 = course.marks.mid2 ?? null;
	const tut1 = course.marks.tut1 ?? null;
	const tut2 = course.marks.tut2 ?? null;
	const ap = course.marks.project ?? null;
	const finalExam = course.marks.final_exam ?? null;

	const minInt40 = evalInfo.minInternal;
	const maxInt40 = evalInfo.maxInternal;

	// Ensure internal target makes targetTotal achievable within [0, 100] end-sem (or matches recorded finalExam)
	const neededInt40Floor =
		finalExam !== null
			? Math.ceil(targetTotal - finalExam * 0.6 - 1e-9)
			: Math.ceil(targetTotal - 60 - 1e-9);
	const benchmarkInt40 = applyRounding((targetTotal / 100) * 40);
	const targetInt40 = Math.min(maxInt40, Math.max(minInt40, neededInt40Floor, benchmarkInt40));

	// Intermediate /50 score required so round(internal50 * 0.8) >= targetInt40
	const minInt50ForTarget = Math.max(0, (targetInt40 - 0.5) / 0.8);
	const ca1Conv = ca1 !== null ? (ca1 / ca1Max) * 30 : 0;
	const ca2Conv = ca2 !== null ? (ca2 / ca2Max) * 30 : 0;
	const secured50 = (ca1Conv + ca2Conv) / 2 + (tut1 ?? 0) + (tut2 ?? 0) + (ap ?? 0);
	const needed50 = Math.max(0, minInt50ForTarget - secured50);

	// Capacity in /50 units of each pending cell
	const pendingSlots: { key: 'ca1' | 'ca2' | 'tut1' | 'tut2' | 'ap'; cap50: number; scaleToRaw: number; max: number }[] = [];
	if (ca1 === null) pendingSlots.push({ key: 'ca1', cap50: 15, scaleToRaw: ca1Max / 15, max: ca1Max });
	if (ca2 === null) pendingSlots.push({ key: 'ca2', cap50: 15, scaleToRaw: ca2Max / 15, max: ca2Max });
	if (tut1 === null) pendingSlots.push({ key: 'tut1', cap50: 6, scaleToRaw: 1, max: 6 });
	if (tut2 === null) pendingSlots.push({ key: 'tut2', cap50: 6, scaleToRaw: 1, max: 6 });
	if (ap === null) pendingSlots.push({ key: 'ap', cap50: 8, scaleToRaw: 1, max: 8 });

	const totalCap50 = pendingSlots.reduce((s, p) => s + p.cap50, 0);
	const ratio = totalCap50 > 0 ? Math.min(1, needed50 / totalCap50) : 0;

	const targets: Record<'ca1' | 'ca2' | 'tut1' | 'tut2' | 'ap', number | null> = {
		ca1: null,
		ca2: null,
		tut1: null,
		tut2: null,
		ap: null,
	};
	for (const slot of pendingSlots) {
		const rawVal = slot.cap50 * ratio * slot.scaleToRaw;
		targets[slot.key] = Math.min(slot.max, Math.ceil(rawVal * 2) / 2); // clean 0.5 increments
	}

	const diffTenths = Math.round((targetTotal - targetInt40) * 10);
	const reqEndSem = diffTenths <= 0 ? 0 : Math.ceil(diffTenths / 6);
	const feasible =
		targetTotal <= evalInfo.maxTotal &&
		(finalExam !== null ? finalExam >= reqEndSem : reqEndSem <= 100);

	return {
		courseId: course.id,
		code: course.code,
		name: course.name,
		credits: course.credits,
		courseType: 'theory',
		targetGrade,
		targetGradePoints: targetPoints,
		targetTotal,
		targetInternal: targetInt40,
		requiredEndSemOrRemaining: finalExam ?? reqEndSem,
		maxRemaining: 100,
		feasible,
		cells: {
			ca1: buildCell(ca1, ca1Max, targets.ca1, feasible),
			ca2: buildCell(ca2, ca2Max, targets.ca2, feasible),
			tut1: buildCell(tut1, 6, targets.tut1, feasible),
			tut2: buildCell(tut2, 6, targets.tut2, feasible),
			ap: buildCell(ap, 8, targets.ap, feasible),
			lt1: naCell,
			lt2: naCell,
		},
	};
}

/**
 * Feature 2: Multiple-choice knapsack DP optimizer for Ongoing-Semester Target GPA.
 * Finds the minimum-effort grade combination across credit-bearing courses and allocates
 * required marks across pending CA & Tutorial cells.
 */
export function optimizeOngoingSemesterTargets(
	courses: readonly OngoingCourseInput[],
	targetGpa: number,
): TargetOptimizationResult {
	const evals = courses.map((c) => evaluateCourse(c));
	const creditCourses = courses
		.map((course, idx) => ({ course, evalInfo: evals[idx]! }))
		.filter((x) => x.evalInfo.courseType !== 'completion' && x.evalInfo.credits > 0);

	const totalCredits = creditCourses.reduce((s, x) => s + x.evalInfo.credits, 0);
	if (totalCredits <= 0) {
		return {
			targetGpa,
			feasible: false,
			achievedSGPA: 0,
			maxAttainableSGPA: 0,
			totalCredits: 0,
			reason: 'No credit-bearing courses found in the ongoing semester.',
			plans: [],
		};
	}

	// Build discrete feasible grade options per course (using integer weighted-point units * 10 to support 0.5 credits)
	const scale = 10;
	const optionsPerCourse = creditCourses.map(({ course, evalInfo }) => {
		const validBands = DEFAULT_GRADE_SCALE.filter((b) => b.min <= evalInfo.maxTotal + 1e-9);
		const opts = validBands.map((band) => {
			// Cost = normalized additional marks required above secured minimum total
			const cost = Math.max(0, band.min - evalInfo.minTotal);
			return {
				course,
				evalInfo,
				grade: band.grade,
				points: band.points,
				targetTotal: band.min,
				wpScaled: Math.round(evalInfo.credits * band.points * scale),
				cost,
			};
		});
		if (opts.length === 0) {
			opts.push({
				course,
				evalInfo,
				grade: 'RA',
				points: 0,
				targetTotal: 0,
				wpScaled: 0,
				cost: 0,
			});
		}
		return opts;
	});

	const maxWpScaled = optionsPerCourse.reduce(
		(sum, opts) => sum + Math.max(...opts.map((o) => o.wpScaled)),
		0,
	);
	const maxAttainableSGPA = round2(maxWpScaled / (totalCredits * scale));
	const requiredWpScaled = Math.ceil(targetGpa * totalCredits * scale - 1e-9);
	const feasible = requiredWpScaled <= maxWpScaled;
	const targetWpEffective = Math.min(requiredWpScaled, maxWpScaled);

	// DP table: wpScaled -> { cost, choices[] }
	type DpState = { cost: number; choices: number[] };
	let dp = new Map<number, DpState>([[0, { cost: 0, choices: [] }]]);

	for (const opts of optionsPerCourse) {
		const next = new Map<number, DpState>();
		for (const [wp, state] of dp.entries()) {
			opts.forEach((opt, optIdx) => {
				const nWp = wp + opt.wpScaled;
				const nCost = state.cost + opt.cost;
				const prev = next.get(nWp);
				if (!prev || nCost < prev.cost) {
					next.set(nWp, { cost: nCost, choices: [...state.choices, optIdx] });
				}
			});
		}
		dp = next;
	}

	let bestWp = -1;
	let bestState: DpState | null = null;
	for (const [wp, state] of dp.entries()) {
		if (wp >= targetWpEffective) {
			if (!bestState || state.cost < bestState.cost || (state.cost === bestState.cost && wp > bestWp)) {
				bestWp = wp;
				bestState = state;
			}
		}
	}

	const chosenPlans = creditCourses.map(({ course, evalInfo }, idx) => {
		const optIdx = bestState?.choices[idx] ?? 0;
		const opt = optionsPerCourse[idx]![optIdx]!;
		return allocateCourseTargetMarks(
			course,
			evalInfo,
			opt.grade,
			opt.points,
			opt.targetTotal,
		);
	});

	const completionPlans = courses
		.map((course, idx) => ({ course, evalInfo: evals[idx]! }))
		.filter((x) => x.evalInfo.courseType === 'completion' || x.evalInfo.credits <= 0)
		.map(({ course, evalInfo }) =>
			allocateCourseTargetMarks(course, evalInfo, 'Completed', 0, 0),
		);

	return {
		targetGpa,
		feasible,
		achievedSGPA: bestWp >= 0 ? round2(bestWp / (totalCredits * scale)) : maxAttainableSGPA,
		maxAttainableSGPA,
		totalCredits: round2(totalCredits),
		reason: feasible
			? null
			: `Target GPA ${targetGpa.toFixed(2)} exceeds maximum attainable ${maxAttainableSGPA.toFixed(2)} under current marks. Showing closest feasible plan.`,
		plans: [...chosenPlans, ...completionPlans],
	};
}
