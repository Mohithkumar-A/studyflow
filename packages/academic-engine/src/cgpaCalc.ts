import {
	evaluateCourse,
	getGradeFromMarks,
	round2,
	DEFAULT_GRADING_SCHEME,
	type CourseEvaluation,
	type GradingSchemeConfig,
} from './gradeCalc.js';
import type { CourseType, SubjectMarks } from '@studyflow/types';

export interface SgpaCourseInput {
	credits: number;
	gradePoints: number | null;
	isCompletionOnly?: boolean;
}

export interface SgpaSummary {
	sgpa: number | null;
	totalCredits: number;
	gradedCredits: number;
	weightedPoints: number;
	isPartial: boolean;
}

export function calculateSGPA(courses: readonly SgpaCourseInput[]): SgpaSummary {
	let totalCredits = 0;
	let gradedCredits = 0;
	let weightedPoints = 0;

	for (const c of courses) {
		const credits = Number(c.credits) || 0;
		if (c.isCompletionOnly || credits <= 0) continue;
		totalCredits += credits;
		if (c.gradePoints !== null && !Number.isNaN(c.gradePoints)) {
			gradedCredits += credits;
			weightedPoints += credits * c.gradePoints;
		}
	}

	if (gradedCredits <= 0) {
		return {
			sgpa: null,
			totalCredits: round2(totalCredits),
			gradedCredits: 0,
			weightedPoints: 0,
			isPartial: false,
		};
	}

	return {
		sgpa: round2(weightedPoints / gradedCredits),
		totalCredits: round2(totalCredits),
		gradedCredits: round2(gradedCredits),
		weightedPoints: round2(weightedPoints),
		isPartial: gradedCredits < totalCredits,
	};
}

export function calculateCGPA(
	courses: readonly { credits: number; derived?: { grade_points?: number } }[],
): number {
	const summary = calculateSGPA(
		courses.map((c) => ({
			credits: c.credits,
			gradePoints: c.derived?.grade_points ?? null,
			isCompletionOnly: c.credits <= 0,
		})),
	);
	return summary.sgpa ?? 0;
}

export interface OngoingCourseInput {
	id: string;
	name: string;
	code: string;
	credits: number;
	courseType: CourseType;
	marks: Partial<SubjectMarks>;
	officialInternal?: number | null;
	officialGrade?: string | null;
	officialGradePoints?: number | null;
}

export interface OngoingSemesterPrediction {
	minSGPA: number | null;
	projectedSGPA: number | null;
	maxSGPA: number | null;
	totalCredits: number;
	projectedWeightedPoints: number;
	courses: (CourseEvaluation & { sgpaImpactPerGradeStep: number })[];
}

/**
 * Feature 1: Predicts ongoing-semester SGPA/CGPA from incomplete CA, Tutorial, and Lab marks
 * using PSG Tech absolute grading rules.
 */
export function predictOngoingSemesterGPA(
	courses: readonly OngoingCourseInput[],
	options: {
		scheme?: GradingSchemeConfig;
		assumedRemainingPercent?: number | null;
	} = {},
): OngoingSemesterPrediction {
	const scheme = options.scheme ?? DEFAULT_GRADING_SCHEME;
	const evals = courses.map((c) => evaluateCourse(c, options));
	const totalCredits = evals
		.filter((e) => e.courseType !== 'completion' && e.credits > 0)
		.reduce((sum, e) => sum + e.credits, 0);

	const minSgpa = calculateSGPA(
		evals.map((e) => ({
			credits: e.credits,
			isCompletionOnly: e.courseType === 'completion',
			gradePoints:
				e.officialGradePoints ?? getGradeFromMarks(e.minTotal, scheme.gradeScale).points,
		})),
	);
	const projSgpa = calculateSGPA(
		evals.map((e) => ({
			credits: e.credits,
			isCompletionOnly: e.courseType === 'completion',
			gradePoints: e.projectedGradePoints,
		})),
	);
	const maxSgpa = calculateSGPA(
		evals.map((e) => ({
			credits: e.credits,
			isCompletionOnly: e.courseType === 'completion',
			gradePoints:
				e.officialGradePoints ?? getGradeFromMarks(e.maxTotal, scheme.gradeScale).points,
		})),
	);

	return {
		minSGPA: minSgpa.sgpa,
		projectedSGPA: projSgpa.sgpa,
		maxSGPA: maxSgpa.sgpa,
		totalCredits: round2(totalCredits),
		projectedWeightedPoints: projSgpa.weightedPoints,
		courses: evals.map((e) => ({
			...e,
			sgpaImpactPerGradeStep:
				totalCredits > 0 && e.courseType !== 'completion'
					? Number((e.credits / totalCredits).toFixed(4))
					: 0,
		})),
	};
}

export function calculateMinimumRequiredFinal(
	internal40: number,
	targetGrade: string,
	scheme: GradingSchemeConfig = DEFAULT_GRADING_SCHEME,
) {
	const band = scheme.gradeScale.find((g) => g.grade === targetGrade);
	const targetTotal = band ? band.min : 50;
	const diffTenths = Math.round((targetTotal - internal40) * 10);
	const rawRequired = diffTenths <= 0 ? 0 : Math.ceil(diffTenths / 6);
	return {
		targetGrade,
		targetTotal,
		rawRequiredMarks: rawRequired,
		requiredFinalMarks: Math.max(0, rawRequired),
		feasible: rawRequired <= 100,
		achievedAlready: rawRequired <= 0,
	};
}

export function calculateRequiredSemesterGPA(params: {
	currentCGPA: number;
	completedCredits: number;
	nextSemesterCredits: number;
	targetCGPA: number;
}): { requiredSGPA: number; feasible: boolean } {
	const { currentCGPA, completedCredits, nextSemesterCredits, targetCGPA } = params;
	if (nextSemesterCredits <= 0) return { requiredSGPA: 0, feasible: false };
	const req =
		(targetCGPA * (completedCredits + nextSemesterCredits) - currentCGPA * completedCredits) /
		nextSemesterCredits;
	const rounded = round2(req);
	return { requiredSGPA: rounded, feasible: rounded <= 10 };
}
