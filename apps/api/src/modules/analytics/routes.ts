import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import { evaluateCourse, generateSwotReport } from '@studyflow/academic-engine';
import { createAuthHook } from '../../middleware/auth.js';

export async function registerAnalyticsRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	app.get('/api/analytics/swot', { preHandler: authenticate }, async (request, reply) => {
		const { data: subjects } = await supabaseAdmin
			.from('subjects')
			.select('id, name, code, credits, course_type')
			.eq('user_id', request.userId);

		const subjectIds = (subjects ?? []).map((s) => s.id);
		const { data: assessments } = subjectIds.length
			? await supabaseAdmin
					.from('assessments')
					.select('*')
					.in('subject_id', subjectIds)
			: { data: [] };

		const aMap = new Map((assessments ?? []).map((a) => [a.subject_id, a]));
		const evaluations = (subjects ?? []).map((s) => {
			const a = aMap.get(s.id);
			return evaluateCourse({
				id: s.id,
				name: s.name,
				code: s.code,
				credits: Number(s.credits),
				courseType: s.course_type ?? 'theory',
				marks: {
					mid1: a?.mid1 ?? null,
					mid2: a?.mid2 ?? null,
					ca1_max: a?.ca1_max === 40 ? 40 : 30,
					ca2_max: a?.ca2_max === 40 ? 40 : 30,
					tut1: a?.tut1 ?? null,
					tut2: a?.tut2 ?? null,
					project: a?.project ?? null,
					lt1: a?.lt1 ?? null,
					lt2: a?.lt2 ?? null,
					lab_remaining: a?.lab_remaining ?? null,
					final_exam: a?.final_exam ?? null,
				},
			});
		});

		const swotInputs = (subjects ?? []).map((s, idx) => {
			const a = aMap.get(s.id);
			const ev = evaluations[idx];
			const ca1Max = a?.ca1_max === 40 ? 40 : 30;
			const ca2Max = a?.ca2_max === 40 ? 40 : 30;
			return {
				name: s.name,
				totalScore: ev?.normalizedInternalPercent ?? (a ? Number(a.total_score) : null),
				grade: ev?.projectedGrade ?? a?.grade ?? 'N/A',
				normalizedInternalPercent: ev?.normalizedInternalPercent ?? null,
				ca1Percent: a?.mid1 !== null && a?.mid1 !== undefined ? (a.mid1 / ca1Max) * 100 : null,
				ca2Percent: a?.mid2 !== null && a?.mid2 !== undefined ? (a.mid2 / ca2Max) * 100 : null,
			};
		});

		const report = generateSwotReport(swotInputs, [], evaluations);
		return reply.send({ swot: report });
	});
}
