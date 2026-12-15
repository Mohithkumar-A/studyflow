import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import { profileUpdateSchema } from '@studyflow/validation';
import { createAuthHook } from '../../middleware/auth.js';

export async function registerAuthRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	app.get('/api/auth/me', { preHandler: authenticate }, async (request, reply) => {
		const { data: profile, error } = await supabaseAdmin
			.from('profiles')
			.select(
				'id, name, email, roll_no, program, current_semester, portal_connected, timezone, onboarding_completed, onboarding_completed_at, primary_goal, preferred_focus',
			)
			.eq('id', request.userId)
			.single();

		if (error || !profile) {
			return reply.status(404).send({ error: 'Profile not found' });
		}

		return reply.send({ user: profile });
	});

	app.patch('/api/auth/profile', { preHandler: authenticate }, async (request, reply) => {
		const parsed = profileUpdateSchema.safeParse(request.body);
		if (!parsed.success) {
			return reply.status(400).send({
				error: 'Invalid profile update payload',
				details: parsed.error.flatten().fieldErrors,
			});
		}

		const patch: {
			name?: string;
			primary_goal?: string | null;
			preferred_focus?: string | null;
			onboarding_completed?: boolean;
			onboarding_completed_at?: string | null;
		} = {};

		if (parsed.data.name !== undefined) patch.name = parsed.data.name;
		if (parsed.data.primary_goal !== undefined) patch.primary_goal = parsed.data.primary_goal;
		if (parsed.data.preferred_focus !== undefined) {
			patch.preferred_focus = parsed.data.preferred_focus;
		}
		if (parsed.data.onboarding_completed !== undefined) {
			patch.onboarding_completed = parsed.data.onboarding_completed;
			if (parsed.data.onboarding_completed) {
				patch.onboarding_completed_at = new Date().toISOString();
			}
		}

		const { data: updated, error } = await supabaseAdmin
			.from('profiles')
			.update(patch)
			.eq('id', request.userId)
			.select(
				'id, name, email, roll_no, program, current_semester, portal_connected, timezone, onboarding_completed, onboarding_completed_at, primary_goal, preferred_focus',
			)
			.single();

		if (error || !updated) {
			return reply.status(500).send({ error: 'Failed to update profile' });
		}

		return reply.send({ user: updated });
	});
}
