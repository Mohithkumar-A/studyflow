import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { TypedSupabaseClient } from '@studyflow/database';
import { portalConnectSchema } from '@studyflow/validation';
import { createAuthHook } from '../../middleware/auth.js';
import { encryptSecret } from '../../security/encrypt.js';

export async function registerPortalRoutes(
	app: FastifyInstance,
	supabaseAdmin: TypedSupabaseClient,
	encryptKey: string,
) {
	const authenticate = createAuthHook(supabaseAdmin);

	// Connect eCampus portal credentials (AES-256-GCM with random 96-bit nonce) & enqueue initial sync
	app.post(
		'/api/portal/connect',
		{
			preHandler: authenticate,
			config: { rateLimit: { max: 10, timeWindow: '10 minutes' } },
		},
		async (request, reply) => {
			const parsed = portalConnectSchema.safeParse(request.body);
			if (!parsed.success) {
				return reply.status(400).send({
					error: 'Validation failed',
					details: parsed.error.flatten().fieldErrors,
				});
			}

			const { username, password } = parsed.data;
			const encryptedUsername = encryptSecret(username.toUpperCase().trim(), encryptKey);
			const encryptedPassword = encryptSecret(password, encryptKey);

			const { error: upsertErr } = await supabaseAdmin.from('portal_accounts').upsert(
				{
					user_id: request.userId,
					encrypted_username: encryptedUsername,
					encrypted_password: encryptedPassword,
					encryption_version: 1,
					session_cookie: null,
					last_login_at: null,
				},
				{ onConflict: 'user_id' },
			);

			if (upsertErr) {
				request.log.error({ err: upsertErr }, 'Failed to save encrypted portal account');
				return reply.status(500).send({ error: 'Failed to store portal credentials' });
			}

			await supabaseAdmin
				.from('profiles')
				.update({ portal_connected: true })
				.eq('id', request.userId);

			await supabaseAdmin.from('portal_snapshots').upsert(
				{
					user_id: request.userId,
					sync_status: 'syncing',
				},
				{ onConflict: 'user_id' },
			);

			const { data: jobId, error: jobErr } = await supabaseAdmin.rpc('enqueue_portal_sync', {
				p_user_id: request.userId,
				p_trigger: 'connect',
				p_delay_seconds: 0,
			});

			if (jobErr) {
				request.log.error({ err: jobErr }, 'Failed to enqueue initial portal sync');
				return reply.status(500).send({ error: 'Portal saved, but sync job failed to enqueue' });
			}

			return reply.status(202).send({
				message: 'Portal credentials saved and synchronization queued',
				jobId,
				status: 'pending',
			});
		},
	);

	// Disconnect portal & remove portal-sourced records (manual records are preserved)
	app.delete('/api/portal/disconnect', { preHandler: authenticate }, async (request, reply) => {
		const userId = request.userId;

		await Promise.all([
			supabaseAdmin.from('portal_accounts').delete().eq('user_id', userId),
			supabaseAdmin.from('portal_snapshots').delete().eq('user_id', userId),
			supabaseAdmin
				.from('timetable_entries')
				.delete()
				.eq('user_id', userId)
				.eq('source', 'portal'),
			supabaseAdmin
				.from('exam_schedules')
				.delete()
				.eq('user_id', userId)
				.eq('source', 'portal'),
			supabaseAdmin.from('profiles').update({ portal_connected: false }).eq('id', userId),
		]);

		return reply.send({ message: 'Portal disconnected successfully' });
	});

	// Enqueue asynchronous manual sync (HTTP 202 Accepted)
	const handleManualSync = async (request: FastifyRequest, reply: FastifyReply) => {
		const { data: account } = await supabaseAdmin
			.from('portal_accounts')
			.select('id')
			.eq('user_id', request.userId)
			.maybeSingle();

		if (!account) {
			return reply.status(400).send({ error: 'Portal not connected' });
		}

		await supabaseAdmin
			.from('portal_snapshots')
			.upsert({ user_id: request.userId, sync_status: 'syncing' }, { onConflict: 'user_id' });

		const { data: jobId, error: jobErr } = await supabaseAdmin.rpc('enqueue_portal_sync', {
			p_user_id: request.userId,
			p_trigger: 'manual',
			p_delay_seconds: 0,
		});

		if (jobErr) {
			return reply.status(500).send({ error: 'Failed to enqueue portal sync job' });
		}

		return reply.status(202).send({
			message: 'Synchronization queued',
			jobId,
			status: 'pending',
		});
	};

	app.post(
		'/api/portal/sync',
		{
			preHandler: authenticate,
			config: { rateLimit: { max: 15, timeWindow: '10 minutes' } },
		},
		handleManualSync,
	);

	app.get(
		'/api/portal/sync',
		{
			preHandler: authenticate,
			config: { rateLimit: { max: 15, timeWindow: '10 minutes' } },
		},
		handleManualSync,
	);

	app.get('/api/portal/status', { preHandler: authenticate }, async (request, reply) => {
		const [{ data: account }, { data: snapshot }, { data: activeJob }] = await Promise.all([
			supabaseAdmin
				.from('portal_accounts')
				.select('id, last_login_at')
				.eq('user_id', request.userId)
				.maybeSingle(),
			supabaseAdmin
				.from('portal_snapshots')
				.select('last_synced, sync_status, ca_marks, raw_timetable, raw_subjects, raw_exams, student_info')
				.eq('user_id', request.userId)
				.maybeSingle(),
			supabaseAdmin
				.from('sync_jobs')
				.select('id, status, trigger_type, attempts, created_at')
				.eq('user_id', request.userId)
				.in('status', ['pending', 'processing'])
				.maybeSingle(),
		]);

		return reply.send({
			isConnected: Boolean(account),
			lastSynced: snapshot?.last_synced ?? null,
			syncStatus: snapshot?.sync_status ?? 'idle',
			studentInfo: snapshot?.student_info ?? {},
			activeJob: activeJob ?? null,
			recordCounts: {
				caMarks: Array.isArray(snapshot?.ca_marks) ? snapshot.ca_marks.length : 0,
				timetable: Array.isArray(snapshot?.raw_timetable) ? snapshot.raw_timetable.length : 0,
				subjects: Array.isArray(snapshot?.raw_subjects) ? snapshot.raw_subjects.length : 0,
				examTimetable: Array.isArray(snapshot?.raw_exams) ? snapshot.raw_exams.length : 0,
			},
		});
	});

	app.get('/api/portal/synchistory', { preHandler: authenticate }, async (request, reply) => {
		const { data } = await supabaseAdmin
			.from('sync_history')
			.select('*')
			.eq('user_id', request.userId)
			.order('created_at', { ascending: false })
			.limit(15);

		return reply.send({ syncHistory: data ?? [] });
	});
}

