import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import { createAuthHook } from '../../middleware/auth.js';

export async function registerAuthRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	app.get('/api/auth/me', { preHandler: authenticate }, async (request, reply) => {
		const { data: profile, error } = await supabaseAdmin
			.from('profiles')
			.select('id, name, email, roll_no, program, current_semester, portal_connected, timezone')
			.eq('id', request.userId)
			.single();

		if (error || !profile) {
			return reply.status(404).send({ error: 'Profile not found' });
		}

		return reply.send({ user: profile });
	});
}

