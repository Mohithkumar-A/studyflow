import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import { generateSwotReport } from '@studyflow/academic-engine';
import { createAuthHook } from '../../middleware/auth.js';

export async function registerAnalyticsRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	app.get('/api/analytics/swot', { preHandler: authenticate }, async (request, reply) => {
		const { data: subjects } = await supabaseAdmin
			.from('subjects')
			.select('id, name')
			.eq('user_id', request.userId);

		const subjectIds = (subjects ?? []).map((s) => s.id);
		const { data: assessments } = subjectIds.length
			? await supabaseAdmin
					.from('assessments')
					.select('subject_id, total_score, grade')
					.in('subject_id', subjectIds)
			: { data: [] };

		const aMap = new Map((assessments ?? []).map((a) => [a.subject_id, a]));
		const swotInputs = (subjects ?? []).map((s) => {
			const a = aMap.get(s.id);
			return {
				name: s.name,
				totalScore: a ? Number(a.total_score) : null,
				grade: a?.grade ?? 'N/A',
			};
		});

		const report = generateSwotReport(swotInputs, []);
		return reply.send({ swot: report });
	});
}

