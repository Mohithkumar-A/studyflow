import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { createAdminSupabaseClient } from '@studyflow/database';
import type { ApiEnv } from './config/env.js';
import { registerHealthRoutes } from './modules/health/routes.js';
import { registerAuthRoutes } from './modules/auth/routes.js';
import { registerPortalRoutes } from './modules/portal/routes.js';
import { registerAcademicsRoutes } from './modules/academics/routes.js';
import { registerAnalyticsRoutes } from './modules/analytics/routes.js';

export async function buildApiApp(env: ApiEnv): Promise<FastifyInstance> {
	const app = Fastify({
		logger: {
			level: env.LOG_LEVEL,
			redact: {
				paths: [
					'req.headers.authorization',
					'req.headers.cookie',
					'req.body.password',
					'req.body.confirmPassword',
					'req.body.encrypted_password',
					'*.password',
					'*.token',
					'*.access_token',
					'*.refresh_token',
					'*.recoveryToken',
					'*.sessionCookie',
				],
				censor: '[REDACTED]',
			},
		},
		genReqId: () => crypto.randomUUID(),
	});

	await app.register(helmet);
	await app.register(cors, {
		origin: env.FRONTEND_URL,
		credentials: true,
	});
	await app.register(rateLimit, {
		max: 120,
		timeWindow: '1 minute',
	});

	const supabaseAdmin = createAdminSupabaseClient(
		env.SUPABASE_URL,
		env.SUPABASE_SERVICE_ROLE_KEY,
	);

	await registerHealthRoutes(app, supabaseAdmin);
	await registerAuthRoutes(app, supabaseAdmin);
	await registerPortalRoutes(app, supabaseAdmin, env.PORTAL_ENCRYPT_KEY);
	await registerAcademicsRoutes(app, supabaseAdmin);
	await registerAnalyticsRoutes(app, supabaseAdmin);

	app.setNotFoundHandler((request, reply) => {
		reply.status(404).send({
			error: `Route ${request.method} ${request.url} not found`,
			requestId: request.id,
		});
	});

	app.setErrorHandler((error: FastifyError, request, reply) => {
		request.log.error({ err: error, requestId: request.id }, 'Unhandled API error');
		const statusCode = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
		reply.status(statusCode).send({
			error: statusCode >= 500 ? 'Internal server error' : error.message,
			requestId: request.id,
		});
	});

	return app;
}

