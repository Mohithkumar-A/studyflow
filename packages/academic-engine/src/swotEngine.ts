import type { SwotItem, SwotReport } from '@studyflow/types';
import type { CourseEvaluation } from './gradeCalc.js';

export interface SwotSubjectInput {
	name: string;
	totalScore: number | null;
	grade: string;
	credits?: number;
	normalizedInternalPercent?: number | null;
	ca1Percent?: number | null;
	ca2Percent?: number | null;
}

export interface SwotAttendanceInput {
	subject: string;
	percent: number | null;
}

/**
 * Generates deterministic, evidence-based SWOT analysis aligned with PSG Tech rules.
 * Explicitly distinguishes missing attendance (null) from low attendance (< 70%).
 */
export function generateSwotReport(
	subjects: readonly SwotSubjectInput[],
	attendanceData: readonly SwotAttendanceInput[] = [],
	evaluations: readonly CourseEvaluation[] = [],
): SwotReport {
	const strengths: SwotItem[] = [];
	const weaknesses: SwotItem[] = [];
	const opportunities: SwotItem[] = [];
	const threats: SwotItem[] = [];

	const evalByName = new Map(evaluations.map((e) => [e.name, e]));

	for (const sub of subjects) {
		const ev = evalByName.get(sub.name);
		const score = sub.normalizedInternalPercent ?? ev?.normalizedInternalPercent ?? sub.totalScore;
		if (score === null || Number.isNaN(score)) continue;

		const att = attendanceData.find(
			(a) =>
				a.subject.toLowerCase().includes(sub.name.toLowerCase()) ||
				sub.name.toLowerCase().includes(a.subject.toLowerCase()),
		);
		const attPercent = att?.percent ?? null;

		if (score >= 80) {
			strengths.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation: `Strong ${score.toFixed(1)}% normalized performance. Maintain consistency.`,
			});
		}

		const caDecline =
			sub.ca1Percent !== null &&
			sub.ca1Percent !== undefined &&
			sub.ca2Percent !== null &&
			sub.ca2Percent !== undefined
				? sub.ca2Percent - sub.ca1Percent
				: null;

		if (score < 60 || (caDecline !== null && caDecline <= -10) || (attPercent !== null && attPercent < 70)) {
			weaknesses.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation:
					caDecline !== null && caDecline <= -10
						? `Performance declined by ${Math.abs(caDecline).toFixed(1)} pp between CA1 and CA2.`
						: score < 60
							? 'Normalized internal below 60%. Prioritize concept review and tutorials.'
							: 'Attendance below 70%. Attend upcoming classes.',
			});
		}

		if (score >= 60 && score < 80) {
			opportunities.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation: 'Within reach of A+/O band — targeted end-semester preparation can boost SGPA.',
			});
		}

		const oUnattainable = ev?.requiredByGrade.some(
			(r) => r.targetGrade === 'O' && !r.feasible,
		);
		if (score < 50 || oUnattainable || (attPercent !== null && attPercent < 65)) {
			threats.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation:
					score < 50
						? 'Below passing threshold (< 50%). Focus on clearing minimum requirements.'
						: oUnattainable
							? 'O grade is mathematically unattainable under current internals.'
							: 'Critical attendance shortage (< 65%).',
			});
		}
	}

	return { strengths, weaknesses, opportunities, threats };
}
