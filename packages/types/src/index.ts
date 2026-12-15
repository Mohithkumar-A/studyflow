export type RecordSource = 'manual' | 'portal' | 'system';
export type CourseType = 'theory' | 'lab' | 'completion';
export type AssessmentStatus =
	| 'not_conducted'
	| 'pending'
	| 'partial'
	| 'finalized'
	| 'absent'
	| 'not_applicable';

export type DayOfWeek =
	| 'Monday'
	| 'Tuesday'
	| 'Wednesday'
	| 'Thursday'
	| 'Friday'
	| 'Saturday'
	| 'Sunday';

export type TaskPriority = 'high' | 'medium' | 'low';
export type ReminderFrequency = 'once' | 'daily' | 'weekly' | 'custom' | 'none';
export type HabitFrequency = 'Daily' | 'Weekdays' | 'Weekends' | 'Weekly';
export type DistractionCategory = 'YouTube' | 'Instagram' | 'Gaming' | 'Social Media' | 'Other';
export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';
export type SyncJobStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type SyncTriggerType = 'manual' | 'scheduled' | 'connect';

export interface Profile {
	id: string;
	name: string;
	email: string;
	roll_no: string;
	program: string;
	current_semester: number;
	portal_connected: boolean;
	timezone: string;
	onboarding_completed: boolean;
	onboarding_completed_at: string | null;
	primary_goal: string | null;
	preferred_focus: string | null;
	created_at: string;
	updated_at: string;
}

export interface SubjectMarks {
	mid1: number | null;
	mid2: number | null;
	ca1_max: 30 | 40;
	ca2_max: 30 | 40;
	tut1: number | null;
	tut2: number | null;
	project: number | null;
	lt1: number | null;
	lt2: number | null;
	lab_remaining: number | null;
	final_exam: number | null;
}

export interface DerivedMarks {
	internal_total: number;
	internal_converted: number;
	final_converted: number;
	total_score: number;
	grade: string;
	grade_points: number;
}

export interface Assessment extends SubjectMarks, DerivedMarks {
	id: string;
	user_id: string;
	subject_id: string;
	assignment: number | null;
	presentation: number | null;
	official_internal: number | null;
	official_grade: string | null;
	official_grade_points: number | null;
	assessment_status: AssessmentStatus;
	source: RecordSource;
	created_at: string;
	updated_at: string;
}

export interface SubjectWithAssessment {
	id: string;
	user_id: string;
	semester_id: string | null;
	semester: number;
	name: string;
	code: string;
	credits: number;
	faculty: string;
	is_lab: boolean;
	course_type: CourseType;
	source: RecordSource;
	assessment: Assessment | null;
	created_at: string;
	updated_at: string;
}

export interface Task {
	id: string;
	user_id: string;
	task_name: string;
	description: string;
	subject: string;
	due_date: string | null;
	due_time: string;
	reminder_frequency: ReminderFrequency;
	completed: boolean;
	ignored: boolean;
	priority: TaskPriority;
	created_at: string;
	updated_at: string;
}

export interface HabitCompletion {
	id: string;
	user_id: string;
	habit_id: string;
	completed_date: string;
	completed: boolean;
	created_at: string;
}

export interface HabitWithCompletions {
	id: string;
	user_id: string;
	name: string;
	frequency: HabitFrequency;
	streak: number;
	completions: HabitCompletion[];
	created_at: string;
	updated_at: string;
}

export interface TimetableEntry {
	id: string;
	user_id: string;
	day: DayOfWeek;
	period: number;
	time_slot: string;
	subject: string;
	code: string;
	classroom: string;
	faculty: string;
	is_lab: boolean;
	is_continuation: boolean;
	source: 'manual' | 'portal';
	created_at: string;
	updated_at: string;
}

export interface ExamSchedule {
	id: string;
	user_id: string;
	exam_name: string;
	subject: string;
	code: string;
	exam_date: string;
	time_slot: string;
	venue: string;
	slot_no: string;
	notes: string;
	source: 'manual' | 'portal';
	created_at: string;
	updated_at: string;
}

export interface StudySession {
	id: string;
	user_id: string;
	subject: string;
	session_date: string;
	duration_minutes: number;
	notes: string;
	created_at: string;
}

export interface Distraction {
	id: string;
	user_id: string;
	category: DistractionCategory;
	minutes: number;
	logged_at: string;
	created_at: string;
}

export interface ProductivityLog {
	id: string;
	user_id: string;
	log_date: string;
	tasks_score: number;
	habits_score: number;
	study_score: number;
	total_score: number;
	created_at: string;
	updated_at: string;
}

export interface StickyNote {
	id: string;
	user_id: string;
	text: string;
	author: string;
	category: string;
	color_idx: number;
	created_at: string;
	updated_at: string;
}

export interface SubjectResult {
	id: string;
	user_id: string;
	semester_result_id: string;
	code: string;
	name: string;
	credits: number;
	grade: string | null;
	grade_points: number | null;
	total: number | null;
}

export interface SemesterResult {
	id: string;
	user_id: string;
	semester_index: number;
	sem_cgpa: number | null;
	total_credits: number;
	cumulative_cgpa: number | null;
	scraped_at: string;
	source: RecordSource;
	subject_results?: SubjectResult[];
}

export interface ScrapedCAMark {
	subject: string;
	code: string;
	type: 'theory' | 'lab';
	mid1: number | null;
	mid2: number | null;
	ca1: number | null;
	ca2: number | null;
	assignment: number | null;
	tut1: number | null;
	tut2: number | null;
	presentation: number | null;
	internalTotal: number | null;
	convertedTotal: number | null;
	remarks: string | null;
}

export interface ScrapedTimetableSession {
	day: DayOfWeek;
	period: number;
	time: string;
	subject: string;
	code: string;
	isLab: boolean;
	isContinuation: boolean;
	classroom: string;
	faculty: string;
}

export interface ScrapedSubject {
	name: string;
	code: string;
	credits: number;
	faculty: string;
	isLab: boolean;
	semester?: number;
}

export interface ScrapedExam {
	examName: string;
	subject: string;
	code: string;
	date: string;
	time: string;
	venue: string;
	slotNo: string;
	daysLeft: number;
}

export interface StudentInfo {
	rollNo?: string;
	name?: string;
	program?: string;
	semester?: string;
}

export interface PortalSnapshot {
	id: string;
	user_id: string;
	last_synced: string | null;
	sync_status: SyncStatus;
	student_info: StudentInfo;
	ca_marks: ScrapedCAMark[];
	raw_subjects: ScrapedSubject[];
	raw_timetable: ScrapedTimetableSession[];
	raw_exams: ScrapedExam[];
}

export interface SyncJob {
	id: string;
	user_id: string;
	trigger_type: SyncTriggerType;
	status: SyncJobStatus;
	attempts: number;
	max_attempts: number;
	next_run_at: string;
	error_message: string | null;
	records_fetched: number;
	started_at: string | null;
	completed_at: string | null;
	created_at: string;
}

export interface SyncHistoryEntry {
	id: string;
	user_id: string;
	job_id: string | null;
	status: 'success' | 'error' | 'partial';
	message: string;
	records_fetched: number;
	duration_ms: number;
	created_at: string;
}

export interface SwotItem {
	subject: string;
	score: number;
	grade: string;
	attendance: number | null;
	recommendation: string;
}

export interface SwotReport {
	strengths: SwotItem[];
	weaknesses: SwotItem[];
	opportunities: SwotItem[];
	threats: SwotItem[];
}

export interface ProcrastinationInsight {
	type: 'time_slot' | 'day_of_week' | 'habit_drop';
	title: string;
	message: string;
	recommendation: string;
	severity: 'high' | 'medium' | 'low';
}
