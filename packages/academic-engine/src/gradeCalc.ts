import {
	DEFAULT_GRADE_SCALE,
	LAB_MARK_MAXES,
	THEORY_EFFECTIVE_WEIGHTS,
	THEORY_MARK_MAXES,
	type GradeBand,
} from '@studyflow/config';
import type { CourseType, DerivedMarks, SubjectMarks } from '@studyflow/types';

export interface GradingSchemeConfig {
	gradeScale: readonly GradeBand[];
	roundingMode: 'nearest' | 'floor' | 'ceil';
}

export const DEFAULT_GRADING_SCHEME: GradingSchemeConfig = {
	gradeScale: DEFAULT_GRADE_SCALE,
	roundingMode: 'nearest',
};

export function round2(value: number): number {
	return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function applyRounding(value: number, mode: GradingSchemeConfig['roundingMode'] = 'nearest'): number {
	if (mode === 'floor') return Math.floor(value + 1e-9);
	if (mode === 'ceil') return Math.ceil(value - 1e-9);
	return Math.round(value);
}

export function convertCAto30(obtained: number, maxScale: 30 | 40): number {
	return maxScale === 40 ? (obtained / 40) * 30 : obtained;
}

export function validateAssessmentMarks(
	courseType: CourseType,
	marks: Partial<SubjectMarks>,
): string[] {
	const errors: string[] = [];
	const check = (label: string, val: number | null | undefined, max: number) => {
		if (val === null || val === undefined) return;
		if (Number.isNaN(val) || !Number.isFinite(val)) {
			errors.push(`${label} must be a valid number`);
			return;
		}
		if (val < 0) errors.push(`${label} cannot be negative`);
		if (val > max) errors.push(`${label} (${val}) exceeds maximum (${max})`);
	};

	if (courseType === 'theory') {
		const ca1Max = marks.ca1_max === 40 ? 40 : 30;
		const ca2Max = marks.ca2_max === 40 ? 40 : 30;
		check('CA1', marks.mid1, ca1Max);
		check('CA2', marks.mid2, ca2Max);
		check('Tutorial 1', marks.tut1, THEORY_MARK_MAXES.tut1);
		check('Tutorial 2', marks.tut2, THEORY_MARK_MAXES.tut2);
		check('Assignment Presentation', marks.project, THEORY_MARK_MAXES.assignment);
		check('End-Semester Exam', marks.final_exam, THEORY_MARK_MAXES.finalExam);
	} else if (courseType === 'lab') {
		check('LT1', marks.lt1 ?? marks.mid1, LAB_MARK_MAXES.lt1);
		check('LT2', marks.lt2 ?? marks.mid2, LAB_MARK_MAXES.lt2);
		check('Remaining Lab Assessment', marks.lab_remaining, LAB_MARK_MAXES.remaining);
	}

	return errors;
}

export function getGradeFromMarks(
	total: number,
	scale: readonly GradeBand[] = DEFAULT_GRADE_SCALE,
): { grade: string; points: number } {
	const sorted = [...scale].sort((a, b) => b.min - a.min);
	for (const entry of sorted) {
		if (total >= entry.min) {
			return { grade: entry.grade, points: entry.points };
		}
	}
	return { grade: 'RA', points: 0 };
}

export function calculateTheoryInternal(
	marks: Partial<SubjectMarks>,
	roundingMode: GradingSchemeConfig['roundingMode'] = 'nearest',
): {
	ca1Converted: number | null;
	ca2Converted: number | null;
	caAverage: number | null;
	intermediate50: number | null;
	internal40: number | null;
	isFinalized: boolean;
} {
	const ca1Max = marks.ca1_max === 40 ? 40 : 30;
	const ca2Max = marks.ca2_max === 40 ? 40 : 30;

	const ca1Conv = marks.mid1 !== null && marks.mid1 !== undefined ? convertCAto30(marks.mid1, ca1Max) : null;
	const ca2Conv = marks.mid2 !== null && marks.mid2 !== undefined ? convertCAto30(marks.mid2, ca2Max) : null;
	const tut1 = marks.tut1 ?? null;
	const tut2 = marks.tut2 ?? null;
	const ap = marks.project ?? null;

	const isFinalized =
		ca1Conv !== null && ca2Conv !== null && tut1 !== null && tut2 !== null && ap !== null;

	if (!isFinalized) {
		return {
			ca1Converted: ca1Conv !== null ? round2(ca1Conv) : null,
			ca2Converted: ca2Conv !== null ? round2(ca2Conv) : null,
			caAverage:
				ca1Conv !== null && ca2Conv !== null ? round2((ca1Conv + ca2Conv) / 2) : null,
			intermediate50: null,
			internal40: null,
			isFinalized: false,
		};
	}

	const caAverage = (ca1Conv + ca2Conv) / 2;
	const intermediate50 = caAverage + tut1 + tut2 + ap;
	const internal40 = applyRounding(intermediate50 * 0.8, roundingMode);

	return {
		ca1Converted: round2(ca1Conv),
		ca2Converted: round2(ca2Conv),
		caAverage: round2(caAverage),
		intermediate50: round2(intermediate50),
		internal40,
		isFinalized: true,
	};
}

export function calculateLabInternal(marks: Partial<SubjectMarks>): {
	lt1: number | null;
	lt2: number | null;
	internal60: number | null;
	isFinalized: boolean;
} {
	const lt1 = marks.lt1 ?? marks.mid1 ?? null;
	const lt2 = marks.lt2 ?? marks.mid2 ?? null;
	const isFinalized = lt1 !== null && lt2 !== null;

	return {
		lt1,
		lt2,
		internal60: isFinalized ? round2(lt1 + lt2) : null,
		isFinalized,
	};
}

export interface GradeTargetRequirement {
	targetGrade: string;
	targetTotal: number;
	requiredRemainingMarks: number;
	maxRemainingMarks: number;
	feasible: boolean;
	achievedAlready: boolean;
	difficulty: 'Already Achieved' | 'Lower required score' | 'Moderate' | 'Demanding' | 'Very demanding' | 'Unattainable';
}

export interface CourseEvaluation {
	id: string;
	name: string;
	code: string;
	credits: number;
	courseType: CourseType;
	isInternalFinalized: boolean;
	isFullyFinalized: boolean;
	assessmentCoveragePercent: number;
	normalizedInternalPercent: number | null;
	minInternal: number;
	maxInternal: number;
	projectedInternal: number;
	officialOrFinalizedInternal: number | null;
	internalMarksLost: number;
	internalMarksAvailable: number;
	minTotal: number;
	maxTotal: number;
	projectedTotal: number;
	officialOrCalculatedTotal: number | null;
	minGrade: string;
	maxGrade: string;
	projectedGrade: string;
	projectedGradePoints: number;
	officialGrade: string | null;
	officialGradePoints: number | null;
	requiredByGrade: GradeTargetRequirement[];
}

function classifyExamDifficulty(pct: number, achievedAlready: boolean): GradeTargetRequirement['difficulty'] {
	if (achievedAlready) return 'Already Achieved';
	if (pct > 100) return 'Unattainable';
	if (pct > 90) return 'Very demanding';
	if (pct >= 75) return 'Demanding';
	if (pct >= 50) return 'Moderate';
	return 'Lower required score';
}

/**
 * Evaluates a course (Theory, Lab, or Completion-based) cleanly handling missing (null) marks,
 * computing secured minimum, maximum attainable, pace-projected absolute-grading estimates,
 * and required remaining examination marks per target grade.
 */
export function evaluateCourse(
	course: {
		id: string;
		name: string;
		code: string;
		credits: number;
		courseType: CourseType;
		marks: Partial<SubjectMarks>;
		officialInternal?: number | null;
		officialGrade?: string | null;
		officialGradePoints?: number | null;
	},
	options: {
		scheme?: GradingSchemeConfig;
		assumedRemainingPercent?: number | null;
	} = {},
): CourseEvaluation {
	const scheme = options.scheme ?? DEFAULT_GRADING_SCHEME;

	if (course.courseType === 'completion' || course.credits === 0) {
		return {
			id: course.id,
			name: course.name,
			code: course.code,
			credits: 0,
			courseType: 'completion',
			isInternalFinalized: true,
			isFullyFinalized: true,
			assessmentCoveragePercent: 100,
			normalizedInternalPercent: null,
			minInternal: 0,
			maxInternal: 0,
			projectedInternal: 0,
			officialOrFinalizedInternal: null,
			internalMarksLost: 0,
			internalMarksAvailable: 0,
			minTotal: 0,
			maxTotal: 0,
			projectedTotal: 0,
			officialOrCalculatedTotal: null,
			minGrade: course.officialGrade ?? 'Completed',
			maxGrade: course.officialGrade ?? 'Completed',
			projectedGrade: course.officialGrade ?? 'Completed',
			projectedGradePoints: 0,
			officialGrade: course.officialGrade ?? null,
			officialGradePoints: null,
			requiredByGrade: [],
		};
	}

	if (course.courseType === 'lab') {
		const lt1 = course.marks.lt1 ?? course.marks.mid1 ?? null;
		const lt2 = course.marks.lt2 ?? course.marks.mid2 ?? null;
		const rem = course.marks.lab_remaining ?? null;

		let completedWeight = 0;
		let weightedSum = 0;
		if (lt1 !== null) {
			completedWeight += 30;
			weightedSum += (lt1 / 30) * 100 * 30;
		}
		if (lt2 !== null) {
			completedWeight += 30;
			weightedSum += (lt2 / 30) * 100 * 30;
		}
		if (rem !== null) {
			completedWeight += 40;
			weightedSum += (rem / 40) * 100 * 40;
		}

		const pacePct =
			options.assumedRemainingPercent ??
			(completedWeight > 0 ? weightedSum / completedWeight : 75);

		const minInt = (lt1 ?? 0) + (lt2 ?? 0);
		const maxInt = (lt1 ?? 30) + (lt2 ?? 30);
		const projInt =
			course.officialInternal ??
			round2((lt1 ?? (pacePct / 100) * 30) + (lt2 ?? (pacePct / 100) * 30));

		const isInternalFinalized = (lt1 !== null && lt2 !== null) || course.officialInternal !== null;
		const effectiveInt = course.officialInternal ?? (isInternalFinalized ? minInt : projInt);

		const minTotal = round2(minInt + (rem ?? 0));
		const maxTotal = round2(maxInt + (rem ?? 40));
		const projTotal = round2(effectiveInt + (rem ?? (pacePct / 100) * 40));

		const minGrade = getGradeFromMarks(minTotal, scheme.gradeScale).grade;
		const maxGrade = getGradeFromMarks(maxTotal, scheme.gradeScale).grade;
		const projEval = getGradeFromMarks(projTotal, scheme.gradeScale);

		const internalWeightDone = (lt1 !== null ? 30 : 0) + (lt2 !== null ? 30 : 0);
		const normInt = internalWeightDone > 0 ? round2((minInt / internalWeightDone) * 100) : null;

		const requiredByGrade: GradeTargetRequirement[] = scheme.gradeScale
			.filter((b) => b.points > 0)
			.map((band) => {
				const rawReq = Math.max(0, Math.ceil(band.min - effectiveInt - 1e-9));
				const achievedAlready = band.min <= effectiveInt;
				const feasible = rawReq <= 40;
				const pct = (rawReq / 40) * 100;
				return {
					targetGrade: band.grade,
					targetTotal: band.min,
					requiredRemainingMarks: rawReq,
					maxRemainingMarks: 40,
					feasible,
					achievedAlready,
					difficulty: classifyExamDifficulty(pct, achievedAlready),
				};
			});

		return {
			id: course.id,
			name: course.name,
			code: course.code,
			credits: course.credits,
			courseType: 'lab',
			isInternalFinalized,
			isFullyFinalized: isInternalFinalized && rem !== null,
			assessmentCoveragePercent: completedWeight,
			normalizedInternalPercent: normInt,
			minInternal: round2(minInt),
			maxInternal: round2(maxInt),
			projectedInternal: round2(effectiveInt),
			officialOrFinalizedInternal:
				course.officialInternal ?? (isInternalFinalized ? round2(minInt) : null),
			internalMarksLost: round2(60 - maxInt),
			internalMarksAvailable: round2(maxInt - minInt),
			minTotal,
			maxTotal,
			projectedTotal: projTotal,
			officialOrCalculatedTotal: isInternalFinalized && rem !== null ? minTotal : null,
			minGrade,
			maxGrade,
			projectedGrade: course.officialGrade ?? projEval.grade,
			projectedGradePoints: course.officialGradePoints ?? projEval.points,
			officialGrade: course.officialGrade ?? null,
			officialGradePoints: course.officialGradePoints ?? null,
			requiredByGrade,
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

	let completedWeight = 0;
	let weightedNormSum = 0;
	const accum = (val: number | null, max: number, weight: number) => {
		if (val === null) return;
		completedWeight += weight;
		weightedNormSum += (val / max) * 100 * weight;
	};
	accum(ca1, ca1Max, THEORY_EFFECTIVE_WEIGHTS.ca1);
	accum(ca2, ca2Max, THEORY_EFFECTIVE_WEIGHTS.ca2);
	accum(tut1, 6, THEORY_EFFECTIVE_WEIGHTS.tut1);
	accum(tut2, 6, THEORY_EFFECTIVE_WEIGHTS.tut2);
	accum(ap, 8, THEORY_EFFECTIVE_WEIGHTS.assignment);

	const internalWeightCompleted = completedWeight;
	const normalizedInternalPercent =
		internalWeightCompleted > 0 ? round2(weightedNormSum / internalWeightCompleted) : null;

	accum(finalExam, 100, THEORY_EFFECTIVE_WEIGHTS.finalExam);

	const pacePct =
		options.assumedRemainingPercent ??
		(completedWeight > 0 ? weightedNormSum / completedWeight : 75);

	const minCalc = calculateTheoryInternal(
		{
			mid1: ca1 ?? 0,
			mid2: ca2 ?? 0,
			ca1_max: ca1Max,
			ca2_max: ca2Max,
			tut1: tut1 ?? 0,
			tut2: tut2 ?? 0,
			project: ap ?? 0,
		},
		scheme.roundingMode,
	);
	const maxCalc = calculateTheoryInternal(
		{
			mid1: ca1 ?? ca1Max,
			mid2: ca2 ?? ca2Max,
			ca1_max: ca1Max,
			ca2_max: ca2Max,
			tut1: tut1 ?? 6,
			tut2: tut2 ?? 6,
			project: ap ?? 8,
		},
		scheme.roundingMode,
	);

	const internalFinalizedCalc = calculateTheoryInternal(
		{ ...course.marks, ca1_max: ca1Max, ca2_max: ca2Max },
		scheme.roundingMode,
	);

	const isInternalFinalized =
		internalFinalizedCalc.isFinalized || course.officialInternal !== undefined && course.officialInternal !== null;

	const paceInternalCalc = calculateTheoryInternal(
		{
			mid1: ca1 ?? (pacePct / 100) * ca1Max,
			mid2: ca2 ?? (pacePct / 100) * ca2Max,
			ca1_max: ca1Max,
			ca2_max: ca2Max,
			tut1: tut1 ?? (pacePct / 100) * 6,
			tut2: tut2 ?? (pacePct / 100) * 6,
			project: ap ?? (pacePct / 100) * 8,
		},
		scheme.roundingMode,
	);

	const minInternal = minCalc.internal40 ?? 0;
	const maxInternal = maxCalc.internal40 ?? 40;
	const projectedInternal =
		course.officialInternal ?? internalFinalizedCalc.internal40 ?? paceInternalCalc.internal40 ?? 0;

	const minTotal = round2(minInternal + (finalExam ?? 0) * 0.6);
	const maxTotal = round2(maxInternal + (finalExam ?? 100) * 0.6);
	const projectedTotal = round2(projectedInternal + (finalExam ?? pacePct) * 0.6);

	const minGrade = getGradeFromMarks(minTotal, scheme.gradeScale).grade;
	const maxGrade = getGradeFromMarks(maxTotal, scheme.gradeScale).grade;
	const projEval = getGradeFromMarks(projectedTotal, scheme.gradeScale);

	const requiredByGrade: GradeTargetRequirement[] = scheme.gradeScale
		.filter((b) => b.points > 0)
		.map((band) => {
			// Exact decimal arithmetic using * 10 to prevent floating point drift near integer boundaries
			const diffTenths = Math.round((band.min - projectedInternal) * 10);
			const rawReq = diffTenths <= 0 ? 0 : Math.ceil(diffTenths / 6);
			const achievedAlready = rawReq <= 0;
			const feasible = rawReq <= 100;
			return {
				targetGrade: band.grade,
				targetTotal: band.min,
				requiredRemainingMarks: rawReq,
				maxRemainingMarks: 100,
				feasible,
				achievedAlready,
				difficulty: classifyExamDifficulty(rawReq, achievedAlready),
			};
		});

	return {
		id: course.id,
		name: course.name,
		code: course.code,
		credits: course.credits,
		courseType: 'theory',
		isInternalFinalized,
		isFullyFinalized: isInternalFinalized && finalExam !== null,
		assessmentCoveragePercent: round2(completedWeight),
		normalizedInternalPercent,
		minInternal,
		maxInternal,
		projectedInternal,
		officialOrFinalizedInternal:
			course.officialInternal ?? internalFinalizedCalc.internal40,
		internalMarksLost: round2(40 - maxInternal),
		internalMarksAvailable: round2(maxInternal - minInternal),
		minTotal,
		maxTotal,
		projectedTotal,
		officialOrCalculatedTotal:
			isInternalFinalized && finalExam !== null ? round2(projectedInternal + finalExam * 0.6) : null,
		minGrade,
		maxGrade,
		projectedGrade: course.officialGrade ?? projEval.grade,
		projectedGradePoints: course.officialGradePoints ?? projEval.points,
		officialGrade: course.officialGrade ?? null,
		officialGradePoints: course.officialGradePoints ?? null,
		requiredByGrade,
	};
}

/**
 * Legacy-compatible helper for persisting derived assessment snapshot columns.
 */
export function calculateDerivedMarks(
	marks: Partial<SubjectMarks>,
	courseType: CourseType = 'theory',
	scheme: GradingSchemeConfig = DEFAULT_GRADING_SCHEME,
): DerivedMarks {
	if (courseType === 'completion') {
		return {
			internal_total: 0,
			internal_converted: 0,
			final_converted: 0,
			total_score: 0,
			grade: 'Completed',
			grade_points: 0,
		};
	}

	if (courseType === 'lab') {
		const lt1 = marks.lt1 ?? marks.mid1 ?? 0;
		const lt2 = marks.lt2 ?? marks.mid2 ?? 0;
		const rem = marks.lab_remaining ?? 0;
		const internal60 = round2(lt1 + lt2);
		const total = round2(internal60 + rem);
		const { grade, points } = getGradeFromMarks(total, scheme.gradeScale);
		return {
			internal_total: internal60,
			internal_converted: internal60,
			final_converted: round2(rem),
			total_score: total,
			grade,
			grade_points: points,
		};
	}

	const internalCalc = calculateTheoryInternal(
		{
			mid1: marks.mid1 ?? 0,
			mid2: marks.mid2 ?? 0,
			ca1_max: marks.ca1_max ?? 30,
			ca2_max: marks.ca2_max ?? 30,
			tut1: marks.tut1 ?? 0,
			tut2: marks.tut2 ?? 0,
			project: marks.project ?? 0,
		},
		scheme.roundingMode,
	);

	const internal50 = internalCalc.intermediate50 ?? 0;
	const internal40 = internalCalc.internal40 ?? 0;
	const finalConverted = round2((marks.final_exam ?? 0) * 0.6);
	const totalScore = round2(internal40 + finalConverted);
	const { grade, points } = getGradeFromMarks(totalScore, scheme.gradeScale);

	return {
		internal_total: internal50,
		internal_converted: internal40,
		final_converted: finalConverted,
		total_score: totalScore,
		grade,
		grade_points: points,
	};
}
