import { describe, expect, it } from 'vitest';
import {
	findCurrentAndNextClass,
	getTimeGreeting,
	parseTimeSlotMinutes,
	type TimetableRow,
} from './dashboardHelpers';

function makeEntry(overrides: Partial<TimetableRow>): TimetableRow {
	return {
		id: '1',
		user_id: 'u1',
		day: 'Monday',
		period: 1,
		time_slot: '8.30 - 9.20',
		subject: 'Algorithms',
		code: '23XT31',
		classroom: 'F204',
		faculty: '',
		is_lab: false,
		is_continuation: false,
		source: 'portal',
		created_at: '',
		updated_at: '',
		...overrides,
	};
}

describe('dashboardHelpers', () => {
	it('returns appropriate greeting for hour of day', () => {
		expect(getTimeGreeting(8)).toBe('Good morning');
		expect(getTimeGreeting(14)).toBe('Good afternoon');
		expect(getTimeGreeting(20)).toBe('Good evening');
	});

	it('parses morning and college afternoon time slots', () => {
		expect(parseTimeSlotMinutes('8.30 - 9.20')).toEqual({ start: 8 * 60 + 30, end: 9 * 60 + 20 });
		expect(parseTimeSlotMinutes('1.40 - 2.30')).toEqual({ start: 13 * 60 + 40, end: 14 * 60 + 30 });
		expect(parseTimeSlotMinutes('invalid')).toBeNull();
	});

	it('identifies current and next class while ignoring continuations', () => {
		const entries = [
			makeEntry({ id: 'a', period: 1, time_slot: '8.30 - 9.20', subject: 'Math' }),
			makeEntry({ id: 'b', period: 2, time_slot: '9.20 - 10.10', subject: 'OS Lab', is_lab: true }),
			makeEntry({
				id: 'b2',
				period: 3,
				time_slot: '10.30 - 11.20',
				subject: 'OS Lab',
				is_continuation: true,
			}),
			makeEntry({ id: 'c', period: 5, time_slot: '1.40 - 2.30', subject: 'DBMS' }),
		];

		const status = findCurrentAndNextClass(entries, 'Monday', 9 * 60 + 30);
		expect(status.current?.id).toBe('b');
		expect(status.next?.id).toBe('c');
		expect(status.todayCount).toBe(3);
		expect(status.remainingCount).toBe(1);
	});
});
