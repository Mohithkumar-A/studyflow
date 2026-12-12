import { DEFAULT_GRADE_SCALE, MARK_MAXES, type GradeBand } from '@studyflow/config';
import type { DerivedMarks, SubjectMarks } from '@studyflow/types';

export interface GradingSchemeConfig {
	internalMax: number;
	internalWeight: number;
	finalMax: number;
	finalWeight: number;
	gradeScale: readonly GradeBand[];
}

export const DEFAULT_GRADING_SCHEME: GradingSchemeConfig = {
	internalMax: MARK_MAXES.internalTotal,
	internalWeight: MARK_MAXES.internalConverted,
	finalMax: MARK_MAXES.finalExam,
	finalWeight: MARK_MAXES.finalConverted,
	gradeScale: DEFAULT_GRADE_SCALE,
};

export function round2(value: number): number {
	return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getGrade(
	total: number,
	scale: readonly GradeBand[] = DEFAULT_GRADE_SCALE,
): { grade: string; points: number } {
	const sorted = [...scale].sort((a, b) => b.min - a.min);
	for (const entry of sorted) {
		if (total >= entry.min) {
			return { grade: entry.grade, points: entry.points };
		}
	}
	return { grade: 'F', points: 0 };
}

/**
 * Computes derived marks using the active grading scheme.
 * Preserves historical default: internalTotal / 50 * 40 + finalExam / 100 * 60.
 * Note: Raw component maxes in MARK_MAXES sum to 80; custom schemes allow overriding internalMax.
 */
export function calculateDerivedMarks(
	marks: Partial<SubjectMarks>,
	scheme: GradingSchemeConfig = DEFAULT_GRADING_SCHEME,
): DerivedMarks {
	const mid1 = Number(marks.mid1 ?? 0) || 0;
	const mid2 = Number(marks.mid2 ?? 0) || 0;
	const tut1 = Number(marks.tut1 ?? 0) || 0;
	const tut2 = Number(marks.tut2 ?? 0) || 0;
	const project = Number(marks.project ?? 0) || 0;
	const finalExam = Number(marks.final_exam ?? 0) || 0;

	const internalTotal = mid1 + mid2 + tut1 + tut2 + project;
	const internalConverted =
		scheme.internalMax > 0 ? (internalTotal / scheme.internalMax) * scheme.internalWeight : 0;
	const finalConverted =
		scheme.finalMax > 0 ? (finalExam / scheme.finalMax) * scheme.finalWeight : 0;
	const totalScore = internalConverted + finalConverted;
	const { grade, points } = getGrade(totalScore, scheme.gradeScale);

	return {
		internal_total: round2(internalTotal),
		internal_converted: round2(internalConverted),
		final_converted: round2(finalConverted),
		total_score: round2(totalScore),
		grade,
		grade_points: points,
	};
}

