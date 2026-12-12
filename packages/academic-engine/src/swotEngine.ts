import type { SwotItem, SwotReport } from '@studyflow/types';

export interface SwotSubjectInput {
	name: string;
	totalScore: number | null;
	grade: string;
}

export interface SwotAttendanceInput {
	subject: string;
	percent: number | null;
}

/**
 * Generates deterministic SWOT analysis.
 * Explicitly distinguishes missing attendance (null) from low attendance (< 70%).
 */
export function generateSwotReport(
	subjects: readonly SwotSubjectInput[],
	attendanceData: readonly SwotAttendanceInput[] = [],
): SwotReport {
	const strengths: SwotItem[] = [];
	const weaknesses: SwotItem[] = [];
	const opportunities: SwotItem[] = [];
	const threats: SwotItem[] = [];

	for (const sub of subjects) {
		if (sub.totalScore === null || Number.isNaN(sub.totalScore)) continue;
		const score = sub.totalScore;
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
				recommendation: 'Strong performance. Maintain consistency and tackle advanced problems.',
			});
		}

		if (score < 60 || (attPercent !== null && attPercent < 70)) {
			weaknesses.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation:
					score < 60
						? 'Below 60%. Allocate 2+ extra focused study hours per week.'
						: 'Attendance is below 70%. Prioritize attending upcoming classes.',
			});
		}

		if (score >= 60 && score < 80) {
			opportunities.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation: 'Within reach of A+/O band — targeted revision can boost CGPA.',
			});
		}

		if (score < 50 || (attPercent !== null && attPercent < 65)) {
			threats.push({
				subject: sub.name,
				score,
				grade: sub.grade,
				attendance: attPercent,
				recommendation:
					score < 50
						? 'At risk of failing. Seek faculty/peer support immediately.'
						: 'Critical attendance shortage (< 65%).',
			});
		}
	}

	return { strengths, weaknesses, opportunities, threats };
}

