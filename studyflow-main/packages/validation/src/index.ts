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

export const signupSchema = z.object({
	name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
	email: z.string().trim().email('Enter a valid email address'),
	password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const forgotPasswordSchema = z.object({
	email: z.string().trim().email('Enter a valid email address'),
});

export const portalConnectSchema = z.object({
	username: z.string().trim().min(3, 'eCampus roll number is required').max(32),
	password: z.string().min(1, 'eCampus password is required').max(128),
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
});

export const marksInputSchema = z.object({
	mid1: z.coerce.number().min(0).max(100).default(0),
	mid2: z.coerce.number().min(0).max(100).default(0),
	tut1: z.coerce.number().min(0).max(100).default(0),
	tut2: z.coerce.number().min(0).max(100).default(0),
	project: z.coerce.number().min(0).max(100).default(0),
	final_exam: z.coerce.number().min(0).max(100).default(0),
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

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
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

