import 'dotenv/config';
import { loadApiEnv } from './config/env.js';
import { buildApiApp } from './app.js';

async function main() {
	const env = loadApiEnv();
	const app = await buildApiApp(env);

	const shutdown = async (signal: string) => {
		app.log.info({ signal }, 'Shutting down Fastify API gracefully');
		await app.close();
		process.exit(0);
	};

	process.on('SIGINT', () => void shutdown('SIGINT'));
	process.on('SIGTERM', () => void shutdown('SIGTERM'));

	await app.listen({ port: env.PORT, host: '0.0.0.0' });
}

main().catch((err) => {
	console.error('Fatal API startup error:', err);
	process.exit(1);
});

