import { z } from 'zod';

const envSchema = z.object({
	PORT: z.coerce.number().int().min(1).max(65535).default(5000),
	NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
	FRONTEND_URL: z.string().url().default('http://localhost:5173'),
	LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
	SUPABASE_URL: z.string().url(),
	SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
	PORTAL_ENCRYPT_KEY: z
		.string()
		.regex(/^[0-9a-fA-F]{64}$/, 'PORTAL_ENCRYPT_KEY must be a 64-char hex string (32 bytes)'),
});

export type ApiEnv = z.infer<typeof envSchema>;

export function loadApiEnv(raw: NodeJS.ProcessEnv = process.env): ApiEnv {
	const parsed = envSchema.safeParse(raw);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
		throw new Error(`Invalid API environment configuration: ${issues}`);
	}
	return parsed.data;
}

