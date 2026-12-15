import type { Database, Json, TypedSupabaseClient } from '@studyflow/database';
import { calculateDerivedMarks } from '@studyflow/academic-engine';
import type {
	AssessmentStatus,
	CourseType,
	ScrapedCAMark,
	ScrapedExam,
	ScrapedSubject,
	ScrapedTimetableSession,
	StudentInfo,
} from '@studyflow/types';
import type { ParsedSemesterResult } from '../parsers/resultsParser.js';
import type { OngoingCourseCreditEntry } from '../parsers/legacyCourseParser.js';

export interface ScrapeBundle {
	caMarks: ScrapedCAMark[];
	timetable: ScrapedTimetableSession[];
	subjects: ScrapedSubject[];
	ongoingCredits: OngoingCourseCreditEntry[];
	examTimetable: ScrapedExam[];
	studentInfo: StudentInfo;
	results: { semesters: ParsedSemesterResult[]; cumulativeCGPA: number | null };
	partialFailures: string[];
}

function normalizeTitle(str: string): string {
	return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Idempotently persists scraped portal data into Supabase PostgreSQL.
 * Preserves manual records (source = 'manual') and stores missing ('*') marks as null.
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

	// 2. Replace portal-only timetable entries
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

	// 3. Merge dynamic ongoing-semester credits from /studzone2/AttWfStudCourseSelection.aspx
	const creditByCode = new Map<string, OngoingCourseCreditEntry>();
	const creditByTitle = new Map<string, OngoingCourseCreditEntry>();
	for (const c of bundle.ongoingCredits) {
		if (c.code) creditByCode.set(c.code.toUpperCase(), c);
		creditByTitle.set(normalizeTitle(c.title), c);
	}

	// 4. Upsert subjects (preserving manual subjects)
	for (const s of bundle.subjects) {
		const matchedCredit =
			(s.code ? creditByCode.get(s.code.toUpperCase()) : undefined) ??
			creditByTitle.get(normalizeTitle(s.name));
		const credits = matchedCredit?.credits ?? s.credits;
		const semester = matchedCredit?.semester ?? s.semester ?? 1;
		const courseType: CourseType =
			credits === 0 ? 'completion' : s.isLab ? 'lab' : 'theory';

		const { data: existing } = await supabase
			.from('subjects')
			.select('id, source')
			.eq('user_id', userId)
			.eq('semester', semester)
			.eq('code', s.code)
			.maybeSingle();

		if (existing) {
			if (existing.source === 'portal') {
				await supabase
					.from('subjects')
					.update({ name: s.name, credits, is_lab: s.isLab, course_type: courseType })
					.eq('id', existing.id);
			}
		} else {
			await supabase.from('subjects').insert({
				user_id: userId,
				semester,
				name: s.name,
				code: s.code,
				credits,
				faculty: s.faculty,
				is_lab: s.isLab,
				course_type: courseType,
				source: 'portal',
			});
		}
	}

	// 5. Merge CA marks into assessments (storing null for pending '*' marks, NEVER 0)
	for (const m of bundle.caMarks) {
		const { data: subject } = await supabase
			.from('subjects')
			.select('id, course_type, is_lab, credits')
			.eq('user_id', userId)
			.or(m.code ? `code.eq.${m.code},name.eq.${m.subject}` : `name.eq.${m.subject}`)
			.limit(1)
			.maybeSingle();

		if (!subject) continue;

		const courseType: CourseType =
			subject.course_type ??
			(subject.credits === 0 ? 'completion' : subject.is_lab || m.type === 'lab' ? 'lab' : 'theory');

		const { data: existingAssessment } = await supabase
			.from('assessments')
			.select('*')
			.eq('subject_id', subject.id)
			.maybeSingle();

		const mid1 = m.ca1 ?? m.mid1 ?? existingAssessment?.mid1 ?? null;
		const mid2 = m.ca2 ?? m.mid2 ?? existingAssessment?.mid2 ?? null;
		const tut1 = m.tut1 ?? existingAssessment?.tut1 ?? null;
		const tut2 = m.tut2 ?? existingAssessment?.tut2 ?? null;
		const project = m.assignment ?? m.presentation ?? existingAssessment?.project ?? null;
		const lt1 = courseType === 'lab' ? (m.ca1 ?? m.mid1 ?? existingAssessment?.lt1 ?? null) : null;
		const lt2 = courseType === 'lab' ? (m.ca2 ?? m.mid2 ?? existingAssessment?.lt2 ?? null) : null;
		const finalExam = existingAssessment?.final_exam ?? null;
		const labRemaining = existingAssessment?.lab_remaining ?? null;

		const isTheoryFinalized =
			courseType === 'theory' &&
			mid1 !== null &&
			mid2 !== null &&
			tut1 !== null &&
			tut2 !== null &&
			project !== null;
		const isLabFinalized = courseType === 'lab' && lt1 !== null && lt2 !== null;

		const anyMarkPresent =
			mid1 !== null ||
			mid2 !== null ||
			tut1 !== null ||
			tut2 !== null ||
			project !== null ||
			lt1 !== null ||
			lt2 !== null;

		const assessmentStatus: AssessmentStatus =
			courseType === 'completion'
				? 'not_applicable'
				: isTheoryFinalized || isLabFinalized
					? 'finalized'
					: anyMarkPresent
						? 'partial'
						: 'pending';

		const derived = calculateDerivedMarks(
			{
				mid1,
				mid2,
				ca1_max: 30,
				ca2_max: 30,
				tut1,
				tut2,
				project,
				lt1,
				lt2,
				lab_remaining: labRemaining,
				final_exam: finalExam,
			},
			courseType,
		);

		await supabase.from('assessments').upsert(
			{
				user_id: userId,
				subject_id: subject.id,
				mid1,
				mid2,
				ca1_max: 30,
				ca2_max: 30,
				tut1,
				tut2,
				project,
				lt1,
				lt2,
				lab_remaining: labRemaining,
				assignment: m.assignment,
				presentation: m.presentation,
				final_exam: finalExam,
				official_internal: m.convertedTotal ?? existingAssessment?.official_internal ?? null,
				assessment_status: assessmentStatus,
				...derived,
				source: 'portal',
			},
			{ onConflict: 'subject_id' },
		);
	}

	// 6. Replace portal-only exam schedules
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

	// 7. Upsert normalized semester results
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
