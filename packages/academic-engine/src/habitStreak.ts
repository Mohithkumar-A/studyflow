import type { HabitFrequency } from '@studyflow/types';
import { DEFAULT_TIMEZONE } from '@studyflow/config';

/**
 * Formats a Date into YYYY-MM-DD in the specified timezone (default Asia/Kolkata).
 */
export function toLocalDateKey(date: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).format(date);
}

function addDays(dateKey: string, deltaDays: number): string {
	const [y, m, d] = dateKey.split('-').map(Number);
	const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
	dt.setUTCDate(dt.getUTCDate() + deltaDays);
	return dt.toISOString().slice(0, 10);
}

function getDayOfWeekUtc(dateKey: string): number {
	const [y, m, d] = dateKey.split('-').map(Number);
	return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

function isExpectedDay(dateKey: string, frequency: HabitFrequency): boolean {
	const dow = getDayOfWeekUtc(dateKey); // 0 = Sun .. 6 = Sat
	if (frequency === 'Weekdays') return dow >= 1 && dow <= 5;
	if (frequency === 'Weekends') return dow === 0 || dow === 6;
	return true;
}

/**
 * Calculates active habit streak accurately:
 * - Preserves an active streak ending yesterday if today is not yet completed.
 * - Handles Daily, Weekdays, Weekends, and Weekly frequencies.
 * - Deduplicates completion entries by date.
 */
export function calculateHabitStreak(
	completions: readonly { completed_date: string; completed: boolean }[],
	frequency: HabitFrequency = 'Daily',
	todayKey: string = toLocalDateKey(),
): number {
	const completedSet = new Set<string>();
	for (const entry of completions) {
		if (entry.completed && entry.completed_date) {
			completedSet.add(entry.completed_date.slice(0, 10));
		}
	}

	if (completedSet.size === 0) return 0;

	if (frequency === 'Weekly') {
		// Count consecutive ISO weeks (ending with current or previous week) having >= 1 completion
		const sortedDates = [...completedSet].sort().reverse();
		const latest = sortedDates[0];
		if (!latest) return 0;

		const weekStart = (dk: string): string => {
			const dow = getDayOfWeekUtc(dk);
			const diffToMon = dow === 0 ? -6 : 1 - dow;
			return addDays(dk, diffToMon);
		};

		const currentWeek = weekStart(todayKey);
		const prevWeek = addDays(currentWeek, -7);
		const weeksWithCompletion = new Set(sortedDates.map(weekStart));

		let cursorWeek = weeksWithCompletion.has(currentWeek)
			? currentWeek
			: weeksWithCompletion.has(prevWeek)
				? prevWeek
				: null;

		if (!cursorWeek) return 0;

		let streak = 0;
		while (weeksWithCompletion.has(cursorWeek)) {
			streak++;
			cursorWeek = addDays(cursorWeek, -7);
		}
		return streak;
	}

	// Daily / Weekdays / Weekends
	let cursor = todayKey;
	if (!completedSet.has(todayKey)) {
		cursor = addDays(todayKey, -1);
		// Walk back over non-expected days (e.g., weekend for a Weekdays habit)
		while (!isExpectedDay(cursor, frequency)) {
			cursor = addDays(cursor, -1);
		}
		if (!completedSet.has(cursor)) {
			return 0;
		}
	}

	let streak = 0;
	for (let guard = 0; guard < 3650; guard++) {
		if (!isExpectedDay(cursor, frequency)) {
			cursor = addDays(cursor, -1);
			continue;
		}
		if (completedSet.has(cursor)) {
			streak++;
			cursor = addDays(cursor, -1);
		} else {
			break;
		}
	}

	return streak;
}

