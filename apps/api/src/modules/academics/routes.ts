import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import {
	calculateCGPA,
	calculateDerivedMarks,
	calculateMinimumRequiredFinal,
	predictHypotheticalCGPA,
} from '@studyflow/academic-engine';
import { predictCgpaQuerySchema, requiredMarksQuerySchema } from '@studyflow/validation';
import { createAuthHook } from '../../middleware/auth.js';

export async function registerAcademicsRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	app.get('/api/academics/cgpa', { preHandler: authenticate }, async (request, reply) => {
		const query = request.query as { semester?: string };
		let q = supabaseAdmin
			.from('subjects')
			.select('id, credits, semester')
			.eq('user_id', request.userId);

		if (query.semester) {
			const sem = Number.parseInt(query.semester, 10);
			if (!Number.isNaN(sem)) q = q.eq('semester', sem);
		}

		const { data: subjects, error } = await q;
		if (error) return reply.status(500).send({ error: 'Failed to fetch subjects' });

		const subjectIds = (subjects ?? []).map((s) => s.id);
		const { data: assessments } = subjectIds.length
			? await supabaseAdmin
					.from('assessments')
					.select('subject_id, grade_points, internal_converted, total_score')
					.in('subject_id', subjectIds)
			: { data: [] };

		const assessmentMap = new Map((assessments ?? []).map((a) => [a.subject_id, a]));
		const inputs = (subjects ?? []).map((s) => {
			const a = assessmentMap.get(s.id);
			return {
				id: s.id,
				credits: Number(s.credits),
				derived: {
					grade_points: Number(a?.grade_points ?? 0),
					internal_converted: Number(a?.internal_converted ?? 0),
					total_score: Number(a?.total_score ?? 0),
				},
			};
		});

		const cgpa = calculateCGPA(inputs);
		const totalCredits = inputs.reduce((sum, s) => sum + s.credits, 0);

		return reply.send({
			cgpa,
			totalCredits,
			subjectCount: inputs.length,
			semester: query.semester ?? 'all',
		});
	});

	app.get('/api/academics/predict', { preHandler: authenticate }, async (request, reply) => {
		const parsed = predictCgpaQuerySchema.safeParse(request.query);
		if (!parsed.success) {
			return reply.status(400).send({
				error: 'Invalid query parameters',
				details: parsed.error.flatten().fieldErrors,
			});
		}

		const { subjectId, expectedFinal } = parsed.data;
		const { data: subjects } = await supabaseAdmin
			.from('subjects')
			.select('id, credits')
			.eq('user_id', request.userId);

		const target = (subjects ?? []).find((s) => s.id === subjectId);
		if (!target) {
			return reply.status(404).send({ error: 'Subject not found' });
		}

		const { data: assessments } = await supabaseAdmin
			.from('assessments')
			.select('*')
			.eq('user_id', request.userId);

		const aMap = new Map((assessments ?? []).map((a) => [a.subject_id, a]));
		const inputs = (subjects ?? []).map((s) => {
			const a = aMap.get(s.id);
			return {
				id: s.id,
				credits: Number(s.credits),
				marks: {
					mid1: Number(a?.mid1 ?? 0),
					mid2: Number(a?.mid2 ?? 0),
					tut1: Number(a?.tut1 ?? 0),
					tut2: Number(a?.tut2 ?? 0),
					project: Number(a?.project ?? 0),
					final_exam: Number(a?.final_exam ?? 0),
				},
				derived: {
					grade_points: Number(a?.grade_points ?? 0),
					internal_converted: Number(a?.internal_converted ?? 0),
					total_score: Number(a?.total_score ?? 0),
				},
			};
		});

		const currentCGPA = calculateCGPA(inputs);
		const predictedCGPA = predictHypotheticalCGPA(inputs, { [subjectId]: expectedFinal });

		return reply.send({
			currentCGPA,
			predictedCGPA,
			difference: Number((predictedCGPA - currentCGPA).toFixed(2)),
		});
	});

	app.get('/api/academics/required', { preHandler: authenticate }, async (request, reply) => {
		const parsed = requiredMarksQuerySchema.safeParse(request.query);
		if (!parsed.success) {
			return reply.status(400).send({
				error: 'Invalid query parameters',
				details: parsed.error.flatten().fieldErrors,
			});
		}

		const { subjectId, targetGrade } = parsed.data;
		const { data: subject } = await supabaseAdmin
			.from('subjects')
			.select('id, name')
			.eq('id', subjectId)
			.eq('user_id', request.userId)
			.maybeSingle();

		if (!subject) {
			return reply.status(404).send({ error: 'Subject not found' });
		}

		const { data: assessment } = await supabaseAdmin
			.from('assessments')
			.select('internal_converted, total_score')
			.eq('subject_id', subjectId)
			.maybeSingle();

		const internalConverted = Number(assessment?.internal_converted ?? 0);
		const result = calculateMinimumRequiredFinal(internalConverted, targetGrade);

		return reply.send({
			subject: subject.name,
			...result,
			currentTotal: Number(assessment?.total_score ?? 0),
		});
	});

	app.post(
		'/api/academics/subjects/:id/recalculate',
		{ preHandler: authenticate },
		async (request, reply) => {
			const { id } = request.params as { id: string };
			const { data: assessment, error } = await supabaseAdmin
				.from('assessments')
				.select('*')
				.eq('subject_id', id)
				.eq('user_id', request.userId)
				.maybeSingle();

			if (error || !assessment) {
				return reply.status(404).send({ error: 'Assessment not found' });
			}

			const derived = calculateDerivedMarks({
				mid1: Number(assessment.mid1),
				mid2: Number(assessment.mid2),
				tut1: Number(assessment.tut1),
				tut2: Number(assessment.tut2),
				project: Number(assessment.project),
				final_exam: Number(assessment.final_exam),
			});

			const { data: updated, error: updErr } = await supabaseAdmin
				.from('assessments')
				.update(derived)
				.eq('id', assessment.id)
				.select('*')
				.single();

			if (updErr) {
				return reply.status(500).send({ error: 'Failed to recalculate assessment' });
			}

			return reply.send({ assessment: updated });
		},
	);
}

