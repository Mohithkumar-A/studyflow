import type { Database, Json, TypedSupabaseClient } from '@studyflow/database';
import { calculateDerivedMarks } from '@studyflow/academic-engine';
import type {
	ScrapedCAMark,
	ScrapedExam,
	ScrapedSubject,
	ScrapedTimetableSession,
	StudentInfo,
} from '@studyflow/types';
import type { ParsedSemesterResult } from '../parsers/resultsParser.js';

export interface ScrapeBundle {
	caMarks: ScrapedCAMark[];
	timetable: ScrapedTimetableSession[];
	subjects: ScrapedSubject[];
	examTimetable: ScrapedExam[];
	studentInfo: StudentInfo;
	results: { semesters: ParsedSemesterResult[]; cumulativeCGPA: number | null };
	partialFailures: string[];
}

/**
 * Idempotently persists scraped portal data into Supabase PostgreSQL.
 * Preserves manual records (source = 'manual') and avoids wiping valid
 * last-known-good data when an individual page fetch failed.
 */
export async function persistScrapeBundle(
	supabase: TypedSupabaseClient,
	userId: string,
	bundle: ScrapeBundle,
): Promise<number> {
	const nowIso = new Date().toISOString();
	const recordsFetched =
		bundle.caMarks.length +
		bundle.timetable.length +
		bundle.subjects.length +
		bundle.examTimetable.length;

	// 1. Update portal_snapshots (preserving prior fields if a partial fetch failed)
	const snapshotPatch: Database['public']['Tables']['portal_snapshots']['Insert'] = {
		user_id: userId,
		last_synced: nowIso,
		sync_status: 'success',
		student_info: bundle.studentInfo as unknown as Json,
	};
	if (bundle.caMarks.length > 0) snapshotPatch.ca_marks = bundle.caMarks as unknown as Json;
	if (bundle.subjects.length > 0) snapshotPatch.raw_subjects = bundle.subjects as unknown as Json;
	if (bundle.timetable.length > 0) snapshotPatch.raw_timetable = bundle.timetable as unknown as Json;
	if (bundle.examTimetable.length > 0) snapshotPatch.raw_exams = bundle.examTimetable as unknown as Json;

	await supabase.from('portal_snapshots').upsert(snapshotPatch, { onConflict: 'user_id' });

	// 2. Replace portal-only timetable entries (only when timetable fetch succeeded with data)
	if (bundle.timetable.length > 0) {
		await supabase
			.from('timetable_entries')
			.delete()
			.eq('user_id', userId)
			.eq('source', 'portal');

		await supabase.from('timetable_entries').insert(
			bundle.timetable.map((t) => ({
				user_id: userId,
				day: t.day,
				period: t.period,
				time_slot: t.time,
				subject: t.subject,
				code: t.code,
				classroom: t.classroom,
				faculty: t.faculty,
				is_lab: t.isLab,
				is_continuation: t.isContinuation,
				source: 'portal' as const,
			})),
		);
	}

	// 3. Upsert subjects (preserving manual subjects)
	for (const s of bundle.subjects) {
		const { data: existing } = await supabase
			.from('subjects')
			.select('id, source')
			.eq('user_id', userId)
			.eq('semester', 1)
			.eq('code', s.code)
			.maybeSingle();

		if (existing) {
			if (existing.source === 'portal') {
				await supabase
					.from('subjects')
					.update({ name: s.name, credits: s.credits, is_lab: s.isLab })
					.eq('id', existing.id);
			}
		} else {
			await supabase.from('subjects').insert({
				user_id: userId,
				semester: 1,
				name: s.name,
				code: s.code,
				credits: s.credits,
				faculty: s.faculty,
				is_lab: s.isLab,
				source: 'portal',
			});
		}
	}

	// 4. Merge CA marks into assessments
	for (const m of bundle.caMarks) {
		const { data: subject } = await supabase
			.from('subjects')
			.select('id')
			.eq('user_id', userId)
			.or(m.code ? `code.eq.${m.code},name.eq.${m.subject}` : `name.eq.${m.subject}`)
			.limit(1)
			.maybeSingle();

		if (!subject) continue;

		const { data: existingAssessment } = await supabase
			.from('assessments')
			.select('*')
			.eq('subject_id', subject.id)
			.maybeSingle();

		const nextMarks = {
			mid1: m.mid1 ?? Number(existingAssessment?.mid1 ?? 0),
			mid2: m.mid2 ?? Number(existingAssessment?.mid2 ?? 0),
			tut1: m.tut1 ?? Number(existingAssessment?.tut1 ?? 0),
			tut2: m.tut2 ?? Number(existingAssessment?.tut2 ?? 0),
			project: Number(existingAssessment?.project ?? 0),
			final_exam: Number(existingAssessment?.final_exam ?? 0),
		};

		const derived = calculateDerivedMarks(nextMarks);

		await supabase.from('assessments').upsert(
			{
				user_id: userId,
				subject_id: subject.id,
				...nextMarks,
				assignment: m.assignment,
				presentation: m.presentation,
				...derived,
				source: 'portal',
			},
			{ onConflict: 'subject_id' },
		);
	}

	// 5. Replace portal-only exam schedules (only when exam fetch returned data)
	if (bundle.examTimetable.length > 0) {
		await supabase
			.from('exam_schedules')
			.delete()
			.eq('user_id', userId)
			.eq('source', 'portal');

		await supabase.from('exam_schedules').insert(
			bundle.examTimetable.map((ex) => ({
				user_id: userId,
				exam_name: ex.examName,
				subject: ex.subject,
				code: ex.code,
				exam_date: ex.date,
				time_slot: ex.time,
				venue: ex.venue,
				slot_no: ex.slotNo,
				source: 'portal' as const,
			})),
		);
	}

	// 6. Upsert normalized semester results
	if (bundle.results.semesters.length > 0) {
		for (const sem of bundle.results.semesters) {
			const { data: semRow } = await supabase
				.from('semester_results')
				.upsert(
					{
						user_id: userId,
						semester_index: sem.semesterIndex,
						sem_cgpa: sem.semCGPA,
						total_credits: sem.totalCredits,
						cumulative_cgpa: bundle.results.cumulativeCGPA,
						scraped_at: nowIso,
						source: 'portal',
					},
					{ onConflict: 'user_id,semester_index' },
				)
				.select('id')
				.single();

			if (semRow) {
				await supabase
					.from('subject_results')
					.delete()
					.eq('semester_result_id', semRow.id);

				if (sem.subjects.length > 0) {
					await supabase.from('subject_results').insert(
						sem.subjects.map((sub) => ({
							user_id: userId,
							semester_result_id: semRow.id,
							code: sub.code,
							name: sub.name,
							credits: sub.credits,
							grade: sub.grade,
							grade_points: sub.gradePoints,
							total: sub.total,
						})),
					);
				}
			}
		}
	}

	return recordsFetched;
}

