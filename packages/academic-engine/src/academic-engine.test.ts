import { describe, expect, it } from 'vitest';
import {
	calculateCGPA,
	calculateDerivedMarks,
	calculateHabitStreak,
	calculateMinimumRequiredFinal,
	calculateProductivityScore,
	generateSwotReport,
	predictHypotheticalCGPA,
} from './index.js';

describe('gradeCalc & cgpaCalc', () => {
	it('computes derived marks accurately', () => {
		const res = calculateDerivedMarks({
			mid1: 20,
			mid2: 15,
			tut1: 5,
			tut2: 5,
			project: 5,
			final_exam: 80,
		});
		expect(res.internal_total).toBe(50);
		expect(res.internal_converted).toBe(40);
		expect(res.final_converted).toBe(48);
		expect(res.total_score).toBe(88);
		expect(res.grade).toBe('A+');
		expect(res.grade_points).toBe(9);
	});

	it('detects impossible target grade instead of clamping feasibility to true', () => {
		// internalConverted = 20; to reach O (90), raw required = (90 - 20) / 0.6 = 116.67 (> 100)
		const impossible = calculateMinimumRequiredFinal(20, 'O');
		expect(impossible.feasible).toBe(false);
		expect(impossible.rawRequiredMarks).toBeCloseTo(116.67, 2);
		expect(impossible.achievedAlready).toBe(false);

		const alreadyMet = calculateMinimumRequiredFinal(40, 'C');
		expect(alreadyMet.feasible).toBe(true);
		expect(alreadyMet.achievedAlready).toBe(true);
		expect(alreadyMet.requiredFinalMarks).toBe(0);
	});

	it('calculates credit-weighted CGPA and hypothetical prediction', () => {
		const subjects = [
			{
				id: 's1',
				credits: 4,
				marks: { mid1: 25, mid2: 25, tut1: 0, tut2: 0, project: 0, final_exam: 50 },
				derived: { grade_points: 8 },
			},
			{
				id: 's2',
				credits: 2,
				marks: { mid1: 20, mid2: 20, tut1: 0, tut2: 0, project: 0, final_exam: 50 },
				derived: { grade_points: 7 },
			},
		];
		expect(calculateCGPA(subjects)).toBe(7.67);
		const predicted = predictHypotheticalCGPA(subjects, { s2: 95 });
		expect(predicted).toBeGreaterThan(7.67);
	});
});

describe('habitStreak', () => {
	it('preserves active streak ending yesterday when today is not yet completed', () => {
		const completions = [
			{ completed_date: '2026-12-10', completed: true },
			{ completed_date: '2026-12-09', completed: true },
			{ completed_date: '2026-12-08', completed: true },
		];
		expect(calculateHabitStreak(completions, 'Daily', '2026-12-11')).toBe(3);
	});

	it('returns 0 when both today and yesterday are missed for Daily habit', () => {
		const completions = [{ completed_date: '2026-12-09', completed: true }];
		expect(calculateHabitStreak(completions, 'Daily', '2026-12-11')).toBe(0);
	});

	it('handles Weekdays frequency across weekends', () => {
		// 2026-12-14 is Monday; 2026-12-11 is Friday
		const completions = [
			{ completed_date: '2026-12-11', completed: true },
			{ completed_date: '2026-12-10', completed: true },
		];
		expect(calculateHabitStreak(completions, 'Weekdays', '2026-12-14')).toBe(2);
	});
});

describe('productivityCalc & swotEngine', () => {
	it('computes weighted productivity score', () => {
		const res = calculateProductivityScore({
			tasks: [
				{ due_date: '2026-12-11', completed: true },
				{ due_date: '2026-12-11', completed: false },
			],
			habits: [
				{ completions: [{ completed_date: '2026-12-11', completed: true }] },
			],
			studyHoursToday: 2.5,
			todayKey: '2026-12-11',
		});
		// tasks=50 (0.4*50=20), habits=100 (0.3*100=30), study=50 (0.3*50=15) => 65
		expect(res.totalScore).toBe(65);
	});

	it('does not treat missing attendance as 0% in SWOT', () => {
		const swot = generateSwotReport([{ name: 'Algorithms', totalScore: 85, grade: 'A+' }], []);
		expect(swot.strengths).toHaveLength(1);
		expect(swot.strengths[0]?.attendance).toBeNull();
		expect(swot.weaknesses).toHaveLength(0);
		expect(swot.threats).toHaveLength(0);
	});
});

