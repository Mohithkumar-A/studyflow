import type { SubjectMarks } from '@studyflow/types';
import {
	calculateDerivedMarks,
	DEFAULT_GRADING_SCHEME,
	round2,
	type GradingSchemeConfig,
} from './gradeCalc.js';

export interface CgpaSubjectInput {
	id: string;
	credits: number;
	marks?: Partial<SubjectMarks>;
	derived?: {
		internal_converted?: number;
		grade_points?: number;
		total_score?: number;
	};
}

export interface TargetMarkResult {
	targetGrade: string;
	targetTotal: number;
	rawRequiredMarks: number;
	requiredFinalMarks: number;
	feasible: boolean;
	achievedAlready: boolean;
}

export function calculateCGPA(subjects: readonly CgpaSubjectInput[]): number {
	if (!subjects.length) return 0;

	let totalWeightedPoints = 0;
	let totalCredits = 0;

	for (const sub of subjects) {
		const credits = Number(sub.credits) || 0;
		const points = Number(sub.derived?.grade_points ?? 0) || 0;
		totalWeightedPoints += credits * points;
		totalCredits += credits;
	}

	if (totalCredits <= 0) return 0;
	return round2(totalWeightedPoints / totalCredits);
}

export function predictHypotheticalCGPA(
	subjects: readonly CgpaSubjectInput[],
	predictions: Record<string, number>,
	scheme: GradingSchemeConfig = DEFAULT_GRADING_SCHEME,
): number {
	const simulated = subjects.map((sub) => {
		const expectedFinal = predictions[sub.id];
		if (expectedFinal === undefined) return sub;

		const derived = calculateDerivedMarks(
			{ ...sub.marks, final_exam: Number(expectedFinal) || 0 },
			scheme,
		);
		return {
			...sub,
			derived: {
				internal_converted: derived.internal_converted,
				grade_points: derived.grade_points,
				total_score: derived.total_score,
			},
		};
	});

	return calculateCGPA(simulated);
}

/**
 * Computes required final exam marks for a target grade WITHOUT premature clamping,
 * fixing the historical feasibility bug where impossible targets reported feasible: true.
 */
export function calculateMinimumRequiredFinal(
	internalConverted: number,
	targetGrade: string,
	scheme: GradingSchemeConfig = DEFAULT_GRADING_SCHEME,
): TargetMarkResult {
	const band = scheme.gradeScale.find((g) => g.grade === targetGrade);
	const targetTotal = band ? band.min : 50;
	const finalFactor = scheme.finalMax > 0 ? scheme.finalWeight / scheme.finalMax : 0.6;
	const rawRequired =
		finalFactor > 0 ? (targetTotal - internalConverted) / finalFactor : Infinity;

	const roundedRaw = Number.isFinite(rawRequired) ? round2(rawRequired) : 999;
	const feasible = roundedRaw <= scheme.finalMax;
	const achievedAlready = roundedRaw <= 0;
	const requiredFinalMarks = Math.max(0, roundedRaw);

	return {
		targetGrade,
		targetTotal,
		rawRequiredMarks: roundedRaw,
		requiredFinalMarks,
		feasible,
		achievedAlready,
	};
}

