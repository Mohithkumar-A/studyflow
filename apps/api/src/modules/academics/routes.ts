import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import type { CourseType } from '@studyflow/types';
import {
	calculateCGPA,
	calculateDerivedMarks,
	calculateMinimumRequiredFinal,
	optimizeOngoingSemesterTargets,
	predictOngoingSemesterGPA,
} from '@studyflow/academic-engine';
import {
	predictCgpaQuerySchema,
	requiredMarksQuerySchema,
	targetGpaQuerySchema,
} from '@studyflow/validation';
import { createAuthHook } from '../../middleware/auth.js';

function mapRowsToOngoingCourses(
	subjects: {
		id: string;
		name: string;
		code: string;
		credits: number;
		course_type: 'theory' | 'lab' | 'completion';
	}[],
	assessments: {
		subject_id: string;
		mid1: number | null;
		mid2: number | null;
		ca1_max: number;
		ca2_max: number;
		tut1: number | null;
		tut2: number | null;
		project: number | null;
		lt1: number | null;
		lt2: number | null;
		lab_remaining: number | null;
		final_exam: number | null;
		official_internal: number | null;
		official_grade: string | null;
		official_grade_points: number | null;
	}[],
) {
	const aMap = new Map(assessments.map((a) => [a.subject_id, a]));
	return subjects.map((s) => {
		const a = aMap.get(s.id);
		return {
			id: s.id,
			name: s.name,
			code: s.code,
			credits: Number(s.credits),
			courseType: (s.course_type ?? (s.credits === 0 ? 'completion' : 'theory')) as CourseType,
			marks: {
				mid1: a?.mid1 ?? null,
				mid2: a?.mid2 ?? null,
				ca1_max: (a?.ca1_max === 40 ? 40 : 30) as 30 | 40,
				ca2_max: (a?.ca2_max === 40 ? 40 : 30) as 30 | 40,
				tut1: a?.tut1 ?? null,
				tut2: a?.tut2 ?? null,
				project: a?.project ?? null,
				lt1: a?.lt1 ?? null,
				lt2: a?.lt2 ?? null,
				lab_remaining: a?.lab_remaining ?? null,
				final_exam: a?.final_exam ?? null,
			},
			officialInternal: a?.official_internal ?? null,
			officialGrade: a?.official_grade ?? null,
			officialGradePoints: a?.official_grade_points ?? null,
		};
	});
}

export async function registerAcademicsRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	app.get('/api/academics/cgpa', { preHandler: authenticate }, async (request, reply) => {
		const query = request.query as { semester?: string };
		let q = supabaseAdmin
			.from('subjects')
			.select('id, credits, semester, course_type')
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

	app.get(
		'/api/academics/ongoing-prediction',
		{ preHandler: authenticate },
		async (request, reply) => {
			const query = request.query as { semester?: string; assumedPct?: string };
			let q = supabaseAdmin
				.from('subjects')
				.select('id, name, code, credits, course_type')
				.eq('user_id', request.userId);

			if (query.semester) {
				const sem = Number.parseInt(query.semester, 10);
				if (!Number.isNaN(sem)) q = q.eq('semester', sem);
			}

			const { data: subjects, error } = await q;
			if (error) return reply.status(500).send({ error: 'Failed to load ongoing subjects' });

			const { data: assessments } = await supabaseAdmin
				.from('assessments')
				.select('*')
				.eq('user_id', request.userId);

			const mapped = mapRowsToOngoingCourses(subjects ?? [], assessments ?? []);
			const assumed =
				query.assumedPct !== undefined && query.assumedPct !== ''
					? Number.parseFloat(query.assumedPct)
					: null;
			const prediction = predictOngoingSemesterGPA(mapped, {
				assumedRemainingPercent: Number.isFinite(assumed) ? assumed : null,
			});

			return reply.send({ prediction });
		},
	);

	app.get(
		'/api/academics/target-plan',
		{ preHandler: authenticate },
		async (request, reply) => {
			const parsed = targetGpaQuerySchema.safeParse(request.query);
			if (!parsed.success) {
				return reply.status(400).send({
					error: 'Invalid target GPA query parameters',
					details: parsed.error.flatten().fieldErrors,
				});
			}

			let q = supabaseAdmin
				.from('subjects')
				.select('id, name, code, credits, course_type')
				.eq('user_id', request.userId);

			if (parsed.data.semester) {
				q = q.eq('semester', parsed.data.semester);
			}

			const { data: subjects, error } = await q;
			if (error) return reply.status(500).send({ error: 'Failed to load ongoing subjects' });

			const { data: assessments } = await supabaseAdmin
				.from('assessments')
				.select('*')
				.eq('user_id', request.userId);

			const mapped = mapRowsToOngoingCourses(subjects ?? [], assessments ?? []);
			const plan = optimizeOngoingSemesterTargets(mapped, parsed.data.targetGpa);

			return reply.send({ targetPlan: plan });
		},
	);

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
			const derived = calculateDerivedMarks({
				mid1: a?.mid1 ?? 0,
				mid2: a?.mid2 ?? 0,
				ca1_max: a?.ca1_max === 40 ? 40 : 30,
				ca2_max: a?.ca2_max === 40 ? 40 : 30,
				tut1: a?.tut1 ?? 0,
				tut2: a?.tut2 ?? 0,
				project: a?.project ?? 0,
				final_exam: s.id === subjectId ? expectedFinal : (a?.final_exam ?? 0),
			});
			return {
				id: s.id,
				credits: Number(s.credits),
				derived: { grade_points: derived.grade_points },
			};
		});

		const currentInputs = (subjects ?? []).map((s) => ({
			id: s.id,
			credits: Number(s.credits),
			derived: { grade_points: Number(aMap.get(s.id)?.grade_points ?? 0) },
		}));

		const currentCGPA = calculateCGPA(currentInputs);
		const predictedCGPA = calculateCGPA(inputs);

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
			const [{ data: subject }, { data: assessment, error }] = await Promise.all([
				supabaseAdmin
					.from('subjects')
					.select('course_type, is_lab, credits')
					.eq('id', id)
					.eq('user_id', request.userId)
					.maybeSingle(),
				supabaseAdmin
					.from('assessments')
					.select('*')
					.eq('subject_id', id)
					.eq('user_id', request.userId)
					.maybeSingle(),
			]);

			if (error || !assessment || !subject) {
				return reply.status(404).send({ error: 'Assessment not found' });
			}

			const courseType: CourseType =
				subject.course_type ??
				(subject.credits === 0 ? 'completion' : subject.is_lab ? 'lab' : 'theory');

			const derived = calculateDerivedMarks(
				{
					mid1: assessment.mid1 ?? 0,
					mid2: assessment.mid2 ?? 0,
					ca1_max: assessment.ca1_max === 40 ? 40 : 30,
					ca2_max: assessment.ca2_max === 40 ? 40 : 30,
					tut1: assessment.tut1 ?? 0,
					tut2: assessment.tut2 ?? 0,
					project: assessment.project ?? 0,
					lt1: assessment.lt1 ?? 0,
					lt2: assessment.lt2 ?? 0,
					lab_remaining: assessment.lab_remaining ?? 0,
					final_exam: assessment.final_exam ?? 0,
				},
				courseType,
			);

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
