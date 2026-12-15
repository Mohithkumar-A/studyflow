import { describe, expect, it } from 'vitest';
import {
	calculateDerivedMarks,
	calculateHabitStreak,
	calculateMinimumRequiredFinal,
	calculateProductivityScore,
	calculateSGPA,
	calculateTheoryInternal,
	calculateLabInternal,
	convertCAto30,
	evaluateCourse,
	generateSwotReport,
	getGradeFromMarks,
	optimizeOngoingSemesterTargets,
	predictOngoingSemesterGPA,
	validateAssessmentMarks,
} from './index.js';

describe('PSG Tech Theory Internal Verification Records (Section 3.6 & 23)', () => {
	const records = [
		{ mid1: 28.5, mid2: 21.75, project: 8, tut1: 6, tut2: 5.5, expected: 36 },
		{ mid1: 18.75, mid2: 26.25, project: 8, tut1: 5, tut2: 4.75, expected: 32 },
		{ mid1: 17.25, mid2: 24.75, project: 7, tut1: 5, tut2: 4, expected: 30 },
		{ mid1: 23.25, mid2: 24.75, project: 8, tut1: 4.8, tut2: 6, expected: 34 },
		{ mid1: 16.12, mid2: 19.88, project: 7, tut1: 3.5, tut2: 5, expected: 27 },
	] as const;

	it.each(records)(
		'matches eCampus theory internal record ($expected/40)',
		({ mid1, mid2, project, tut1, tut2, expected }) => {
			const res = calculateTheoryInternal({
				mid1,
				mid2,
				ca1_max: 30,
				ca2_max: 30,
				tut1,
				tut2,
				project,
			});
			expect(res.isFinalized).toBe(true);
			expect(res.internal40).toBe(expected);
		},
	);

	it('handles maximum (40/40) and zero (0/40) theory internals and raw-40 equivalence', () => {
		const maxRes = calculateTheoryInternal({
			mid1: 40,
			mid2: 40,
			ca1_max: 40,
			ca2_max: 40,
			tut1: 6,
			tut2: 6,
			project: 8,
		});
		expect(maxRes.ca1Converted).toBe(30);
		expect(maxRes.ca2Converted).toBe(30);
		expect(maxRes.internal40).toBe(40);

		const zeroRes = calculateTheoryInternal({
			mid1: 0,
			mid2: 0,
			ca1_max: 30,
			ca2_max: 30,
			tut1: 0,
			tut2: 0,
			project: 0,
		});
		expect(zeroRes.internal40).toBe(0);

		const rawEq = calculateTheoryInternal({
			mid1: 38,
			mid2: 29,
			ca1_max: 40,
			ca2_max: 40,
			tut1: 6,
			tut2: 5.5,
			project: 8,
		});
		const convEq = calculateTheoryInternal({
			mid1: convertCAto30(38, 40),
			mid2: convertCAto30(29, 40),
			ca1_max: 30,
			ca2_max: 30,
			tut1: 6,
			tut2: 5.5,
			project: 8,
		});
		expect(rawEq.internal40).toBe(convEq.internal40);
		expect(rawEq.internal40).toBe(36);
	});
});

describe('PSG Tech Lab Verification Records (Section 5.2 & 23)', () => {
	it('matches all three eCampus lab records', () => {
		expect(calculateLabInternal({ lt1: 26, lt2: 28 }).internal60).toBe(54);
		expect(calculateLabInternal({ lt1: 22, lt2: 18 }).internal60).toBe(40);
		expect(calculateLabInternal({ lt1: 28, lt2: 28 }).internal60).toBe(56);
	});
});

describe('Grade Scale Boundaries & Required Exam Marks (Section 6, 10, 23)', () => {
	const boundaries: [number, string, number][] = [
		[100, 'O', 10],
		[91, 'O', 10],
		[90, 'A+', 9],
		[81, 'A+', 9],
		[80, 'A', 8],
		[71, 'A', 8],
		[70, 'B+', 7],
		[61, 'B+', 7],
		[60, 'B', 6],
		[56, 'B', 6],
		[55, 'C', 5],
		[50, 'C', 5],
		[49, 'RA', 0],
	];

	it.each(boundaries)('maps %i marks -> %s (%i pts)', (marks, grade, points) => {
		const res = getGradeFromMarks(marks);
		expect(res.grade).toBe(grade);
		expect(res.points).toBe(points);
	});

	it('computes final theory marks and required exam marks accurately', () => {
		const d = calculateDerivedMarks(
			{ mid1: 28.5, mid2: 21.75, ca1_max: 30, ca2_max: 30, tut1: 6, tut2: 5.5, project: 8, final_exam: 80 },
			'theory',
		);
		expect(d.internal_converted).toBe(36);
		expect(d.final_converted).toBe(48);
		expect(d.total_score).toBe(84);
		expect(d.grade).toBe('A+');

		expect(calculateMinimumRequiredFinal(36, 'A+').requiredFinalMarks).toBe(75);
		expect(calculateMinimumRequiredFinal(36, 'O').requiredFinalMarks).toBe(92);

		const unattainableO = calculateMinimumRequiredFinal(27, 'O');
		expect(unattainableO.feasible).toBe(false);
		expect(unattainableO.rawRequiredMarks).toBe(107);
	});
});

describe('SGPA Reference Regression & Zero-Credit Handling (Section 8.1 & 23)', () => {
	it('computes Semester 2 SGPA = 8.25 with 24 credits and 198 weighted points while ignoring 0-credit completion course', () => {
		const sem2 = [
			{ credits: 4, gradePoints: 9 },
			{ credits: 4, gradePoints: 8 },
			{ credits: 3, gradePoints: 8 },
			{ credits: 3, gradePoints: 8 },
			{ credits: 4, gradePoints: 8 },
			{ credits: 2, gradePoints: 8 },
			{ credits: 2, gradePoints: 8 },
			{ credits: 2, gradePoints: 9 },
			{ credits: 0, gradePoints: null, isCompletionOnly: true },
		];
		const res = calculateSGPA(sem2);
		expect(res.totalCredits).toBe(24);
		expect(res.weightedPoints).toBe(198);
		expect(res.sgpa).toBe(8.25);

		expect(calculateSGPA([]).sgpa).toBeNull();
	});
});

describe('Validation & Pending Missing Marks (Section 19 & 23)', () => {
	it('rejects negative marks and marks above max, while keeping null as pending', () => {
		expect(validateAssessmentMarks('theory', { mid1: -1, ca1_max: 30 }).length).toBeGreaterThan(0);
		expect(validateAssessmentMarks('theory', { mid1: 35, ca1_max: 30 }).length).toBeGreaterThan(0);
		expect(validateAssessmentMarks('theory', { mid1: null, tut1: null }).length).toBe(0);

		const evalPending = evaluateCourse({
			id: 'c1',
			name: 'Pending Theory',
			code: '23XT31',
			credits: 4,
			courseType: 'theory',
			marks: { mid1: 24, ca1_max: 30, mid2: null, tut1: 5, tut2: null, project: null, final_exam: null },
		});
		expect(evalPending.isInternalFinalized).toBe(false);
		expect(evalPending.minInternal).toBeLessThan(evalPending.maxInternal);
	});
});

describe('Ongoing Semester Predictor & Target Optimizer (Two Core Features)', () => {
	const ongoingCourses = [
		{
			id: 'c1',
			name: 'Algorithms',
			code: '23XT31',
			credits: 4,
			courseType: 'theory' as const,
			marks: { mid1: 24, ca1_max: 30 as const, mid2: null, ca2_max: 30 as const, tut1: 5, tut2: null, project: null, final_exam: null },
		},
		{
			id: 'c2',
			name: 'OS Lab',
			code: '23XT36',
			credits: 2,
			courseType: 'lab' as const,
			marks: { lt1: 26, lt2: null, lab_remaining: null },
		},
	];

	it('predicts min, projected, and max ongoing-semester SGPA from incomplete CA/Tut marks', () => {
		const pred = predictOngoingSemesterGPA(ongoingCourses);
		expect(pred.totalCredits).toBe(6);
		expect(pred.projectedSGPA).not.toBeNull();
		expect(pred.maxSGPA).toBeGreaterThanOrEqual(pred.projectedSGPA ?? 0);
		expect(pred.minSGPA).toBeLessThanOrEqual(pred.projectedSGPA ?? 10);
	});

	it('optimizes target SGPA and populates green obtained + amber target cells for pending CA/Tutorials', () => {
		const opt = optimizeOngoingSemesterTargets(ongoingCourses, 9.0);
		expect(opt.feasible).toBe(true);
		expect(opt.achievedSGPA).toBeGreaterThanOrEqual(9.0);

		const algoPlan = opt.plans.find((p) => p.courseId === 'c1');
		expect(algoPlan?.cells.ca1.status).toBe('obtained');
		expect(algoPlan?.cells.ca1.obtained).toBe(24);
		expect(algoPlan?.cells.ca2.status).toBe('target');
		expect(algoPlan?.cells.ca2.target).toBeGreaterThan(0);
		expect(algoPlan?.cells.tut1.status).toBe('obtained');
		expect(algoPlan?.cells.tut2.status).toBe('target');
	});
});

describe('Habit Streak, Productivity & SWOT', () => {
	it('preserves active streak ending yesterday', () => {
		const completions = [
			{ completed_date: '2026-12-10', completed: true },
			{ completed_date: '2026-12-09', completed: true },
		];
		expect(calculateHabitStreak(completions, 'Daily', '2026-12-11')).toBe(2);
	});

	it('computes weighted productivity score', () => {
		const res = calculateProductivityScore({
			tasks: [
				{ due_date: '2026-12-11', completed: true },
				{ due_date: '2026-12-11', completed: false },
			],
			habits: [{ completions: [{ completed_date: '2026-12-11', completed: true }] }],
			studyHoursToday: 2.5,
			todayKey: '2026-12-11',
		});
		expect(res.totalScore).toBe(65);
	});

	it('does not treat missing attendance as 0% in SWOT', () => {
		const swot = generateSwotReport([{ name: 'Scientific Computing Lab', totalScore: 93.33, grade: 'O' }], []);
		expect(swot.strengths).toHaveLength(1);
		expect(swot.strengths[0]?.attendance).toBeNull();
		expect(swot.weaknesses).toHaveLength(0);
	});
});
