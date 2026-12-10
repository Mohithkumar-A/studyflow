import { toLocalDateKey } from './habitStreak.js';

export interface ProductivityScoreResult {
	tasksScore: number;
	habitsScore: number;
	studyScore: number;
	totalScore: number;
}

export function calculateProductivityScore(params: {
	tasks: readonly { due_date: string | null; completed: boolean }[];
	habits: readonly { completions: readonly { completed_date: string; completed: boolean }[] }[];
	studyHoursToday: number;
	todayKey?: string;
}): ProductivityScoreResult {
	const today = params.todayKey ?? toLocalDateKey();

	const todayTasks = params.tasks.filter((t) => t.due_date?.slice(0, 10) === today);
	const tasksScore =
		todayTasks.length > 0
			? Math.min(100, (todayTasks.filter((t) => t.completed).length / todayTasks.length) * 100)
			: 0;

	const habitsScore =
		params.habits.length > 0
			? Math.min(
					100,
					(params.habits.filter((h) =>
						h.completions.some((c) => c.completed_date.slice(0, 10) === today && c.completed),
					).length /
						params.habits.length) *
						100,
				)
			: 0;

	const studyScore = Math.min(Math.max(0, params.studyHoursToday) / 5, 1) * 100;
	const totalScore = tasksScore * 0.4 + habitsScore * 0.3 + studyScore * 0.3;

	return {
		tasksScore: Math.round(tasksScore),
		habitsScore: Math.round(habitsScore),
		studyScore: Math.round(studyScore),
		totalScore: Math.round(totalScore),
	};
}

