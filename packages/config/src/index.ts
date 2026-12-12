export interface GradeBand {
	min: number;
	grade: string;
	points: number;
}

export const DEFAULT_GRADE_SCALE: readonly GradeBand[] = [
	{ min: 90, grade: 'O', points: 10 },
	{ min: 80, grade: 'A+', points: 9 },
	{ min: 70, grade: 'A', points: 8 },
	{ min: 60, grade: 'B+', points: 7 },
	{ min: 50, grade: 'B', points: 6 },
	{ min: 40, grade: 'C', points: 5 },
	{ min: 0, grade: 'F', points: 0 },
] as const;

export const MARK_MAXES = {
	mid1: 30,
	mid2: 30,
	tut1: 6,
	tut2: 6,
	project: 8,
	finalExam: 100,
	internalTotal: 50,
	internalConverted: 40,
	finalConverted: 60,
	total: 100,
} as const;

export const ECAMPUS_URLS = {
	login: '/studzone',
	home: '/studzone/Home/Menu',
	timetable: '/studzone/Attendance/TimeTable',
	subjects: '/studzone/Attendance/courseplan',
	marks: '/studzone/ContinuousAssessment/CAMarksView',
	testTimetable: '/studzone/ContinuousAssessment/CATestTimeTable',
	results: '/studzone/StudentResult.aspx',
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

