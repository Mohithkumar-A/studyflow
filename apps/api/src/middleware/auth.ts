import type { FastifyReply, FastifyRequest } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';

declare module 'fastify' {
	interface FastifyRequest {
		userId: string;
		userEmail: string;
	}
}

export function createAuthHook(supabaseAdmin: TypedSupabaseClient) {
	return async function authenticate(request: FastifyRequest, reply: FastifyReply) {
		const authHeader = request.headers.authorization;
		if (!authHeader?.startsWith('Bearer ')) {
			return reply.status(401).send({ error: 'Missing or invalid authorization header' });
		}

		const token = authHeader.slice(7).trim();
		if (!token) {
			return reply.status(401).send({ error: 'Empty bearer token' });
		}

		const { data, error } = await supabaseAdmin.auth.getUser(token);
		if (error || !data.user) {
			return reply.status(401).send({ error: 'Invalid or expired session token' });
		}

		request.userId = data.user.id;
		request.userEmail = data.user.email ?? '';
	};
}

