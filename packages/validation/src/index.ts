import { z } from 'zod';
import {
	DAYS_OF_WEEK,
	DISTRACTION_CATEGORIES,
	HABIT_FREQUENCIES,
	REMINDER_FREQUENCIES,
	TASK_PRIORITIES,
} from '@studyflow/config';

export const loginSchema = z.object({
	email: z.string().trim().email('Enter a valid email address'),
	password: z.string().min(1, 'Password is required'),
	remember: z.boolean().optional().default(true),
});

export const signupSchema = z
	.object({
		name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
		email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
		password: z.string().min(8, 'Password must be at least 8 characters').max(128),
		confirmPassword: z.string().min(1, 'Please confirm your password'),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Passwords do not match',
		path: ['confirmPassword'],
	});

export const forgotPasswordSchema = z.object({
	email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
});

export const resetPasswordSchema = z
	.object({
		password: z.string().min(8, 'Password must be at least 8 characters').max(128),
		confirmPassword: z.string().min(1, 'Please confirm your password'),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: 'Passwords do not match',
		path: ['confirmPassword'],
	});

export const profileUpdateSchema = z.object({
	name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
	primary_goal: z.string().trim().max(120).nullable().optional(),
	preferred_focus: z.string().trim().max(120).nullable().optional(),
	onboarding_completed: z.boolean().optional(),
});

export const onboardingGoals = [
	'Improve consistency',
	'Organize daily work',
	'Improve academic performance',
	'Reduce procrastination',
	'Build better study habits',
] as const;

export const portalConnectSchema = z.object({
	username: z.string().trim().min(3, 'eCampus roll number is required').max(32),
	password: z.string().min(1, 'eCampus password is required').max(128),
	consentToStoreCredentials: z
		.boolean()
		.optional()
		.default(false)
		.refine((v) => v === true, {
			message: 'Please confirm consent to securely store credentials for syncing',
		}),
});

export const taskInputSchema = z.object({
	task_name: z.string().trim().min(1, 'Task name is required').max(200),
	description: z.string().max(2000).optional().default(''),
	subject: z.string().trim().max(120).optional().default(''),
	due_date: z.string().nullable().optional().default(null),
	due_time: z.string().max(20).optional().default(''),
	reminder_frequency: z.enum(REMINDER_FREQUENCIES).optional().default('once'),
	priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
	completed: z.boolean().optional().default(false),
	ignored: z.boolean().optional().default(false),
});

export const habitInputSchema = z.object({
	name: z.string().trim().min(1, 'Habit name is required').max(120),
	frequency: z.enum(HABIT_FREQUENCIES).optional().default('Daily'),
});

export const timetableInputSchema = z.object({
	day: z.enum(DAYS_OF_WEEK),
	period: z.coerce.number().int().min(0).max(12).optional().default(0),
	time_slot: z.string().trim().min(1, 'Time slot is required').max(40),
	subject: z.string().trim().min(1, 'Subject is required').max(160),
	code: z.string().trim().max(30).optional().default(''),
	classroom: z.string().trim().max(60).optional().default(''),
	faculty: z.string().trim().max(120).optional().default(''),
	is_lab: z.boolean().optional().default(false),
});

export const examInputSchema = z.object({
	exam_name: z.string().trim().min(1, 'Exam name is required').max(160),
	subject: z.string().trim().max(160).optional().default(''),
	code: z.string().trim().max(30).optional().default(''),
	exam_date: z.string().min(1, 'Exam date is required'),
	time_slot: z.string().trim().max(60).optional().default(''),
	venue: z.string().trim().max(120).optional().default(''),
	notes: z.string().max(1000).optional().default(''),
});

export const subjectInputSchema = z.object({
	semester: z.coerce.number().int().min(1).max(12).default(1),
	name: z.string().trim().min(1, 'Subject name is required').max(160),
	code: z.string().trim().max(30).optional().default(''),
	credits: z.coerce.number().min(0).max(20).default(3),
	faculty: z.string().trim().max(120).optional().default(''),
	is_lab: z.boolean().optional().default(false),
	course_type: z.enum(['theory', 'lab', 'completion']).optional().default('theory'),
});

const nullableMark = (max: number) =>
	z.preprocess(
		(v) => (v === '' || v === null || v === undefined ? null : Number(v)),
		z.number().min(0, 'Marks cannot be negative').max(max, `Marks cannot exceed ${max}`).nullable(),
	);

export const marksInputSchema = z.object({
	ca1_max: z.union([z.literal(30), z.literal(40)]).default(30),
	ca2_max: z.union([z.literal(30), z.literal(40)]).default(30),
	mid1: nullableMark(40).default(null),
	mid2: nullableMark(40).default(null),
	tut1: nullableMark(6).default(null),
	tut2: nullableMark(6).default(null),
	project: nullableMark(8).default(null),
	lt1: nullableMark(30).default(null),
	lt2: nullableMark(30).default(null),
	lab_remaining: nullableMark(40).default(null),
	final_exam: nullableMark(100).default(null),
});

export const distractionInputSchema = z.object({
	category: z.enum(DISTRACTION_CATEGORIES),
	minutes: z.coerce.number().int().min(1, 'Minutes must be at least 1').max(1440),
	logged_at: z.string().optional(),
});

export const studySessionInputSchema = z.object({
	subject: z.string().trim().max(160).optional().default('General'),
	session_date: z.string().optional(),
	duration_minutes: z.coerce.number().int().min(1, 'Must be at least 1 minute').max(1440),
	notes: z.string().max(1000).optional().default(''),
});

export const stickyNoteInputSchema = z.object({
	text: z.string().trim().min(1, 'Note text is required').max(1000),
	author: z.string().trim().max(120).optional().default(''),
	category: z.string().trim().max(60).optional().default(''),
	color_idx: z.coerce.number().int().min(0).max(10).optional().default(0),
});

export const requiredMarksQuerySchema = z.object({
	subjectId: z.string().uuid('Valid subjectId UUID is required'),
	targetGrade: z.enum(['O', 'A+', 'A', 'B+', 'B', 'C']),
});

export const predictCgpaQuerySchema = z.object({
	subjectId: z.string().uuid('Valid subjectId UUID is required'),
	expectedFinal: z.coerce.number().min(0).max(100),
});

export const targetGpaQuerySchema = z.object({
	targetGpa: z.coerce.number().min(5).max(10),
	semester: z.coerce.number().int().min(1).max(12).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type PortalConnectInput = z.infer<typeof portalConnectSchema>;
export type TaskInput = z.infer<typeof taskInputSchema>;
export type HabitInput = z.infer<typeof habitInputSchema>;
export type TimetableInput = z.infer<typeof timetableInputSchema>;
export type ExamInput = z.infer<typeof examInputSchema>;
export type SubjectInput = z.infer<typeof subjectInputSchema>;
export type MarksInput = z.infer<typeof marksInputSchema>;
export type DistractionInput = z.infer<typeof distractionInputSchema>;
export type StudySessionInput = z.infer<typeof studySessionInputSchema>;
export type StickyNoteInput = z.infer<typeof stickyNoteInputSchema>;
