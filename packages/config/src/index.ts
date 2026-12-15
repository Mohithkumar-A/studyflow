export interface GradeBand {
	min: number;
	grade: string;
	points: number;
}

/**
 * Authoritative PSG College of Technology institutional marks-based grade scale.
 * Note: W (Withdrawal) and SA (Shortage of Attendance) also carry 0 points
 * and are special statuses not assigned automatically from numerical marks.
 */
export const DEFAULT_GRADE_SCALE: readonly GradeBand[] = [
	{ min: 91, grade: 'O', points: 10 },
	{ min: 81, grade: 'A+', points: 9 },
	{ min: 71, grade: 'A', points: 8 },
	{ min: 61, grade: 'B+', points: 7 },
	{ min: 56, grade: 'B', points: 6 },
	{ min: 50, grade: 'C', points: 5 },
	{ min: 0, grade: 'RA', points: 0 },
] as const;

export const PASSING_GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C'] as const;

export const ROLL_DEFAULT_GRADE_POINTS: Record<string, number> = {
	O: 10,
	'A+': 9,
	A: 8,
	'B+': 7,
	B: 6,
	C: 5,
};

export const ROLL_25_GRADE_POINTS: Record<string, number> = {
	O: 10,
	S: 10,
	'A+': 9,
	A: 8,
	'B+': 7,
	B: 6.5,
	'C+': 6,
	C: 5,
};

export const THEORY_MARK_MAXES = {
	ca1Raw: 40,
	ca1Converted: 30,
	ca2Raw: 40,
	ca2Converted: 30,
	tut1: 6,
	tut2: 6,
	assignment: 8,
	internalIntermediate: 50,
	internalFinal: 40,
	finalExam: 100,
	finalWeight: 60,
	total: 100,
} as const;

export const LAB_MARK_MAXES = {
	lt1: 30,
	lt2: 30,
	internalFinal: 60,
	remaining: 40,
	total: 100,
} as const;

/**
 * Effective final-course weightages (%) for Theory courses.
 */
export const THEORY_EFFECTIVE_WEIGHTS = {
	ca1: 12,
	ca2: 12,
	tut1: 4.8,
	tut2: 4.8,
	assignment: 6.4,
	finalExam: 60,
} as const;

export const ECAMPUS_URLS = {
	login: '/studzone',
	home: '/studzone/Home/Menu',
	timetable: '/studzone/Attendance/TimeTable',
	subjects: '/studzone/Attendance/courseplan',
	marks: '/studzone/ContinuousAssessment/CAMarksView',
	testTimetable: '/studzone/ContinuousAssessment/CATestTimeTable',
	results: '/studzone/StudentResult.aspx',
	legacyLogin: '/studzone2/',
	legacyCourseSelection: '/studzone2/AttWfStudCourseSelection.aspx',
	legacyResults: '/studzone2/FrmEpsStudResult.aspx',
} as const;

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const DEFAULT_SCRAPE_INTERVAL_HOURS = 4;
export const DAYS_OF_WEEK = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday',
] as const;

export const DISTRACTION_CATEGORIES = [
	'YouTube',
	'Instagram',
	'Gaming',
	'Social Media',
	'Other',
] as const;

export const HABIT_FREQUENCIES = ['Daily', 'Weekdays', 'Weekends', 'Weekly'] as const;
export const TASK_PRIORITIES = ['high', 'medium', 'low'] as const;
export const REMINDER_FREQUENCIES = ['once', 'daily', 'weekly', 'custom', 'none'] as const;
