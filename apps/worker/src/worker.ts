import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import pino from 'pino';
import { createAdminSupabaseClient } from '@studyflow/database';
import { loadWorkerEnv } from './config/env.js';
import { processSyncJob } from './jobs/syncJobProcessor.js';

async function main() {
	const env = loadWorkerEnv();
	const workerId = `worker-${crypto.randomUUID().slice(0, 8)}`;

	const logger = pino({
		level: env.LOG_LEVEL,
		redact: {
			paths: ['*.password', '*.encrypted_password', '*.sessionCookie'],
			censor: '[REDACTED]',
		},
	}).child({ workerId });

	const supabase = createAdminSupabaseClient(
		env.SUPABASE_URL,
		env.SUPABASE_SERVICE_ROLE_KEY,
	);

	let activeJobs = 0;
	let shuttingDown = false;

	const healthServer = http.createServer((req, res) => {
		if (req.url === '/health') {
			res.writeHead(200, { 'Content-Type': 'application/json' });
			res.end(
				JSON.stringify({
					status: shuttingDown ? 'draining' : 'ok',
					workerId,
					activeJobs,
					timestamp: new Date().toISOString(),
				}),
			);
			return;
		}
		res.writeHead(404);
		res.end();
	});

	healthServer.listen(env.WORKER_HEALTH_PORT, '0.0.0.0', () => {
		logger.info({ port: env.WORKER_HEALTH_PORT }, 'Worker health server listening');
	});

	const poll = async () => {
		if (shuttingDown || activeJobs >= env.WORKER_CONCURRENCY) return;

		const { data: jobs, error } = await supabase.rpc('claim_next_sync_job', {
			p_worker_id: workerId,
			p_visibility_timeout_secs: 180,
		});

		if (error) {
			logger.error({ err: error }, 'Failed to claim sync job');
			return;
		}

		for (const job of jobs ?? []) {
			activeJobs++;
			void processSyncJob(job, supabase, env, logger).finally(() => {
				activeJobs--;
			});
		}
	};

	const timer = setInterval(() => void poll(), env.WORKER_POLL_INTERVAL_MS);
	void poll();

	const shutdown = (signal: string) => {
		logger.info({ signal }, 'Shutting down worker gracefully');
		shuttingDown = true;
		clearInterval(timer);
		healthServer.close(() => process.exit(0));
	};

	process.on('SIGINT', () => shutdown('SIGINT'));
	process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
	console.error('Fatal worker startup error:', err);
	process.exit(1);
});

