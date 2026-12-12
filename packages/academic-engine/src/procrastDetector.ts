import type { ProcrastinationInsight } from '@studyflow/types';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function analyzeProcrastination(
	tasks: readonly { due_date: string | null; due_time: string; completed: boolean }[],
	habits: readonly { completions: readonly { completed_date: string; completed: boolean }[] }[],
	now: Date = new Date(),
): ProcrastinationInsight[] {
	const insights: ProcrastinationInsight[] = [];
	const cutoffMs = now.getTime() - 14 * 24 * 60 * 60 * 1000;

	const recentTasks = tasks.filter((t) => {
		if (!t.due_date) return false;
		const ts = Date.parse(t.due_date);
		return !Number.isNaN(ts) && ts >= cutoffMs;
	});

	const timeSlotMap = new Map<string, { total: number; incomplete: number }>();
	for (const task of recentTasks) {
		if (!task.due_time) continue;
		const hour = Number.parseInt(task.due_time.split(':')[0] ?? '', 10);
		if (Number.isNaN(hour)) continue;
		const slot = `${hour}:00-${hour + 1}:00`;
		const entry = timeSlotMap.get(slot) ?? { total: 0, incomplete: 0 };
		entry.total += 1;
		if (!task.completed) entry.incomplete += 1;
		timeSlotMap.set(slot, entry);
	}

	let worstSlot: { slot: string; total: number; incomplete: number; rate: number } | null = null;
	for (const [slot, data] of timeSlotMap.entries()) {
		if (data.total < 3) continue;
		const rate = data.incomplete / data.total;
		if (!worstSlot || rate > worstSlot.rate) {
			worstSlot = { slot, ...data, rate };
		}
	}

	if (worstSlot && worstSlot.rate > 0.5) {
		insights.push({
			type: 'time_slot',
			title: 'Peak Procrastination Window',
			message: `You frequently skip tasks during ${worstSlot.slot} (${worstSlot.incomplete}/${worstSlot.total} incomplete).`,
			recommendation: 'Schedule lighter review tasks or a planned break during this window.',
			severity: worstSlot.rate > 0.75 ? 'high' : 'medium',
		});
	}

	const dayMap = new Map<number, { total: number; incomplete: number }>();
	for (const task of recentTasks) {
		if (!task.due_date) continue;
		const dt = new Date(task.due_date);
		if (Number.isNaN(dt.getTime())) continue;
		const dow = dt.getUTCDay();
		const entry = dayMap.get(dow) ?? { total: 0, incomplete: 0 };
		entry.total += 1;
		if (!task.completed) entry.incomplete += 1;
		dayMap.set(dow, entry);
	}

	let worstDay: { day: string; rate: number } | null = null;
	for (const [dow, data] of dayMap.entries()) {
		if (data.total < 2) continue;
		const rate = data.incomplete / data.total;
		if (!worstDay || rate > worstDay.rate) {
			worstDay = { day: DAYS[dow] ?? 'Unknown', rate };
		}
	}

	if (worstDay && worstDay.rate > 0.6) {
		insights.push({
			type: 'day_of_week',
			title: 'Weak Day Pattern',
			message: `${worstDay.day}s show the highest task skip rate (${Math.round(worstDay.rate * 100)}% incomplete).`,
			recommendation: `Plan fewer high-effort tasks on ${worstDay.day}s and use it for catch-up.`,
			severity: worstDay.rate > 0.8 ? 'high' : 'medium',
		});
	}

	if (habits.length > 0) {
		const missedCount = habits.reduce(
			(acc, h) => acc + h.completions.filter((c) => !c.completed).length,
			0,
		);
		if (missedCount >= 3) {
			insights.push({
				type: 'habit_drop',
				title: 'Habit Consistency Dip',
				message: `${missedCount} missed habit check-ins recorded recently.`,
				recommendation: 'Reduce friction by shrinking habit targets on busy days.',
				severity: missedCount >= 7 ? 'high' : 'medium',
			});
		}
	}

	return insights;
}

