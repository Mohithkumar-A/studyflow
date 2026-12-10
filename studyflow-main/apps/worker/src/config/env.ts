import { z } from 'zod';

const workerEnvSchema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
	LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
	SUPABASE_URL: z.string().url(),
	SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
	PORTAL_ENCRYPT_KEY: z
		.string()
		.regex(/^[0-9a-fA-F]{64}$/, 'PORTAL_ENCRYPT_KEY must be a 64-char hex string'),
	ECAMPUS_BASE_URL: z.string().url().default('https://ecampus.psgtech.ac.in'),
	WORKER_POLL_INTERVAL_MS: z.coerce.number().int().min(1000).max(60000).default(5000),
	WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(5).default(2),
	WORKER_HEALTH_PORT: z.coerce.number().int().min(1).max(65535).default(5001),
});

export type WorkerEnv = z.infer<typeof workerEnvSchema>;

export function loadWorkerEnv(raw: NodeJS.ProcessEnv = process.env): WorkerEnv {
	const parsed = workerEnvSchema.safeParse(raw);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
		throw new Error(`Invalid Worker environment configuration: ${issues}`);
	}
	return parsed.data;
}

