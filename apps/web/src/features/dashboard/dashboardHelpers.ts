import type { Database } from '@studyflow/database';

export type TimetableRow = Database['public']['Tables']['timetable_entries']['Row'];

export interface DailyQuote {
	text: string;
	author: string;
	category: string;
}

export const CURATED_QUOTES: readonly DailyQuote[] = [
	{
		text: 'Success is the sum of small efforts, repeated day in and day out.',
		author: 'Robert Collier',
		category: 'Consistency',
	},
	{
		text: 'Discipline is choosing between what you want now and what you want most.',
		author: 'Abraham Lincoln',
		category: 'Discipline',
	},
	{
		text: 'The secret of getting ahead is getting started.',
		author: 'Mark Twain',
		category: 'Action',
	},
	{
		text: 'It is not that I am so smart, it is just that I stay with problems longer.',
		author: 'Albert Einstein',
		category: 'Persistence',
	},
	{
		text: 'Focus is a matter of deciding what things you are not going to do.',
		author: 'John Carmack',
		category: 'Focus',
	},
	{
		text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
		author: 'Will Durant',
		category: 'Habits',
	},
	{
		text: 'An investment in knowledge pays the best interest.',
		author: 'Benjamin Franklin',
		category: 'Learning',
	},
	{
		text: 'Small daily improvements over time lead to stunning results.',
		author: 'Robin Sharma',
		category: 'Growth',
	},
];

export function getTimeGreeting(hour: number = new Date().getHours()): string {
	if (hour < 12) return 'Good morning';
	if (hour < 17) return 'Good afternoon';
	return 'Good evening';
}

export function getDayNameInTimezone(
	date: Date = new Date(),
	timeZone = 'Asia/Kolkata',
): TimetableRow['day'] {
	const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(date);
	return weekday as TimetableRow['day'];
}

export function getMinutesInTimezone(date: Date = new Date(), timeZone = 'Asia/Kolkata'): number {
	const parts = new Intl.DateTimeFormat('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
		timeZone,
	}).formatToParts(date);

	const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
	const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
	return h * 60 + m;
}

/**
 * Parses eCampus / manual time slots such as "8.30 - 9.20", "10:30 - 11:20", or "1.40 - 2.30".
 * College slots from 1:00 to 6:59 without AM/PM are treated as afternoon (13:00-18:59).
 */
export function parseTimeSlotMinutes(slot: string): { start: number; end: number } | null {
	const match = slot.match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
	if (!match) return null;

	const to24HourMinutes = (rawHour: number, min: number) => {
		let h = rawHour;
		if (h >= 1 && h <= 6) h += 12;
		return h * 60 + min;
	};

	const start = to24HourMinutes(Number(match[1]), Number(match[2]));
	const end = to24HourMinutes(Number(match[3]), Number(match[4]));
	if (Number.isNaN(start) || Number.isNaN(end)) return null;

	return { start, end: end >= start ? end : end + 12 * 60 };
}

export interface NextClassStatus {
	current: TimetableRow | null;
	next: TimetableRow | null;
	todayCount: number;
	remainingCount: number;
}

export function findCurrentAndNextClass(
	entries: TimetableRow[],
	dayName: TimetableRow['day'],
	nowMinutes: number,
): NextClassStatus {
	const todayEntries = entries
		.filter((e) => e.day === dayName && !e.is_continuation)
		.sort((a, b) => {
			const pa = parseTimeSlotMinutes(a.time_slot)?.start ?? a.period * 60;
			const pb = parseTimeSlotMinutes(b.time_slot)?.start ?? b.period * 60;
			return pa - pb;
		});

	let current: TimetableRow | null = null;
	let next: TimetableRow | null = null;
	let remainingCount = 0;

	for (const entry of todayEntries) {
		const parsed = parseTimeSlotMinutes(entry.time_slot);
		if (!parsed) continue;
		if (nowMinutes >= parsed.start && nowMinutes < parsed.end) {
			current = entry;
		} else if (parsed.start > nowMinutes) {
			remainingCount += 1;
			if (!next) next = entry;
		}
	}

	return {
		current,
		next,
		todayCount: todayEntries.length,
		remainingCount,
	};
}
