import type { Logger } from 'pino';
import type { TypedSupabaseClient } from '@studyflow/database';
import type { SyncJob } from '@studyflow/types';
import { ECAMPUS_URLS } from '@studyflow/config';
import type { WorkerEnv } from '../config/env.js';
import { decryptPortalSecret } from '../security/decrypt.js';
import { loginLegacyToPortal, loginToPortal } from '../scrapers/portalAuth.js';
import { parseCAMarksHtml } from '../parsers/marksParser.js';
import { parseTimetableHtml } from '../parsers/timetableParser.js';
import { parseSubjectsHtml } from '../parsers/subjectsParser.js';
import { parseExamTimetableHtml } from '../parsers/examParser.js';
import { parseResultsHtml } from '../parsers/resultsParser.js';
import {
	parseOngoingCourseCreditsHtml,
	type OngoingCourseCreditEntry,
} from '../parsers/legacyCourseParser.js';
import { persistScrapeBundle } from '../services/syncPersister.js';

function computeBackoffSeconds(attempts: number): number {
	const base = Math.min(300, Math.pow(2, attempts) * 15);
	const jitter = Math.floor(Math.random() * 10);
	return base + jitter;
}

export async function processSyncJob(
	job: SyncJob,
	supabase: TypedSupabaseClient,
	env: WorkerEnv,
	logger: Logger,
): Promise<void> {
	const startedAt = Date.now();
	const jobLogger = logger.child({ jobId: job.id, userId: job.user_id, attempt: job.attempts });

	try {
		const { data: account, error: accErr } = await supabase
			.from('portal_accounts')
			.select('*')
			.eq('user_id', job.user_id)
			.single();

		if (accErr || !account) {
			throw new Error('Portal account credentials not found');
		}

		const username = decryptPortalSecret(account.encrypted_username, env.PORTAL_ENCRYPT_KEY);
		const password = decryptPortalSecret(account.encrypted_password, env.PORTAL_ENCRYPT_KEY);

		const { client, sessionCookie } = await loginToPortal(
			env.ECAMPUS_BASE_URL,
			username,
			password,
			jobLogger,
		);

		await supabase
			.from('portal_accounts')
			.update({ session_cookie: sessionCookie, last_login_at: new Date().toISOString() })
			.eq('user_id', job.user_id);

		const partialFailures: string[] = [];
		const safeGet = async (label: string, path: string): Promise<string> => {
			try {
				const res = await client.get<string>(`${env.ECAMPUS_BASE_URL}${path}`);
				return res.data ?? '';
			} catch (err) {
				partialFailures.push(label);
				jobLogger.warn({ label, err }, 'Partial portal page fetch failed');
				return '';
			}
		};

		const [marksHtml, ttHtml, subjHtml, examHtml, resultsHtml, ongoingCredits] =
			await Promise.all([
				safeGet('marks', ECAMPUS_URLS.marks),
				safeGet('timetable', ECAMPUS_URLS.timetable),
				safeGet('subjects', ECAMPUS_URLS.subjects),
				safeGet('examTimetable', ECAMPUS_URLS.testTimetable),
				safeGet('results', ECAMPUS_URLS.results),
				(async (): Promise<OngoingCourseCreditEntry[]> => {
					try {
						const legacyClient = await loginLegacyToPortal(
							env.ECAMPUS_BASE_URL,
							username,
							password,
							jobLogger,
						);
						const resp = await legacyClient.get<string>(
							`${env.ECAMPUS_BASE_URL}${ECAMPUS_URLS.legacyCourseSelection}`,
						);
						return parseOngoingCourseCreditsHtml(resp.data ?? '');
					} catch (err) {
						partialFailures.push('legacyCredits');
						jobLogger.warn({ err }, 'Legacy /studzone2/ credits fetch failed; using fallback');
						return [];
					}
				})(),
			]);

		const caMarks = parseCAMarksHtml(marksHtml);
		const ttData = parseTimetableHtml(ttHtml);
		const subjects = parseSubjectsHtml(subjHtml);
		const examTimetable = parseExamTimetableHtml(examHtml);
		const results = parseResultsHtml(resultsHtml);

		const recordsFetched = await persistScrapeBundle(supabase, job.user_id, {
			caMarks,
			timetable: ttData.sessions,
			subjects,
			ongoingCredits,
			examTimetable,
			studentInfo: ttData.studentInfo,
			results,
			partialFailures,
		});

		const durationMs = Date.now() - startedAt;

		await Promise.all([
			supabase
				.from('sync_jobs')
				.update({
					status: 'completed',
					locked_at: null,
					locked_by: null,
					records_fetched: recordsFetched,
					completed_at: new Date().toISOString(),
				})
				.eq('id', job.id),
			supabase.from('sync_history').insert({
				user_id: job.user_id,
				job_id: job.id,
				status: partialFailures.length > 0 ? 'partial' : 'success',
				message:
					partialFailures.length > 0
						? `Completed with partial failures: ${partialFailures.join(', ')}`
						: 'Full portal sync completed',
				records_fetched: recordsFetched,
				duration_ms: durationMs,
			}),
		]);

		jobLogger.info({ recordsFetched, durationMs }, 'Sync job completed');
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Unknown worker error';
		const durationMs = Date.now() - startedAt;
		const isPermanent =
			message.includes('invalid credentials') || job.attempts >= job.max_attempts;

		const nextRunAt = new Date(
			Date.now() + computeBackoffSeconds(job.attempts) * 1000,
		).toISOString();

		await Promise.all([
			supabase
				.from('sync_jobs')
				.update({
					status: isPermanent ? 'failed' : 'pending',
					locked_at: null,
					locked_by: null,
					next_run_at: nextRunAt,
					error_message: message,
					completed_at: isPermanent ? new Date().toISOString() : null,
				})
				.eq('id', job.id),
			supabase
				.from('portal_snapshots')
				.upsert({ user_id: job.user_id, sync_status: 'error' }, { onConflict: 'user_id' }),
			supabase.from('sync_history').insert({
				user_id: job.user_id,
				job_id: job.id,
				status: 'error',
				message,
				records_fetched: 0,
				duration_ms: durationMs,
			}),
		]);

		jobLogger.error({ err: message, isPermanent, durationMs }, 'Sync job failed');
	}
}

