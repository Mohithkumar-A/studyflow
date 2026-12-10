import type { FastifyInstance } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';

export async function registerHealthRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
) {
	app.get('/health', async (_request, reply) => {
		const { error } = await supabaseAdmin.from('profiles').select('id').limit(1);
		const dbStatus = error ? 'degraded' : 'ok';

		return reply.status(error ? 503 : 200).send({
			status: dbStatus,
			timestamp: new Date().toISOString(),
			version: '2.0.0',
		});
	});
}

