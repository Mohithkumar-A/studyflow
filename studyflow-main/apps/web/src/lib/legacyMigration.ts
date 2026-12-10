import { supabase } from './supabase';

/**
 * Safely migrates legacy StudyFlow 1.0 localStorage records into Supabase PostgreSQL once per user.
 * Only clears legacy keys after confirmed persistence; idempotent via marker key.
 */
export async function migrateLegacyLocalStorage(userId: string, legacyUserId?: string): Promise<void> {
	const doneKey = `studyflow_v2_migrated_${userId}`;
	if (localStorage.getItem(doneKey) === 'true') return;

	const idCandidates = [...new Set([userId, legacyUserId].filter(Boolean))] as string[];
	const keysToClean: string[] = [];

	for (const id of idCandidates) {
		const rawTasks = localStorage.getItem(`studyflow_tasks_${id}`);
		if (rawTasks) {
			try {
				const parsed = JSON.parse(rawTasks) as Array<Record<string, unknown>>;
				if (Array.isArray(parsed) && parsed.length > 0) {
					const rows = parsed
						.filter((t) => typeof t.taskName === 'string' && t.taskName.trim().length > 0)
						.map((t) => ({
							user_id: userId,
							task_name: String(t.taskName).trim(),
							description: String(t.description ?? ''),
							subject: String(t.subject ?? ''),
							due_date: typeof t.date === 'string' && t.date ? t.date.slice(0, 10) : null,
							due_time: String(t.time ?? ''),
							completed: Boolean(t.completed),
							priority: (['high', 'medium', 'low'].includes(String(t.priority))
								? String(t.priority)
								: 'medium') as 'high' | 'medium' | 'low',
						}));
					if (rows.length > 0) {
						const { error } = await supabase.from('tasks').insert(rows);
						if (!error) keysToClean.push(`studyflow_tasks_${id}`);
					}
				}
			} catch {
				/* skip malformed legacy JSON */
			}
		}

		const rawNotes = localStorage.getItem(`studyflow_notes_${id}`);
		if (rawNotes) {
			try {
				const parsed = JSON.parse(rawNotes) as Array<Record<string, unknown>>;
				if (Array.isArray(parsed) && parsed.length > 0) {
					const rows = parsed
						.filter((n) => typeof n.text === 'string' && n.text.trim().length > 0)
						.map((n) => ({
							user_id: userId,
							text: String(n.text).trim(),
							author: String(n.author ?? ''),
							category: String(n.category ?? ''),
							color_idx: Number(n.colorIdx ?? 0) || 0,
						}));
					if (rows.length > 0) {
						const { error } = await supabase.from('sticky_notes').insert(rows);
						if (!error) keysToClean.push(`studyflow_notes_${id}`);
					}
				}
			} catch {
				/* skip malformed legacy JSON */
			}
		}
	}

	keysToClean.forEach((k) => localStorage.removeItem(k));
	localStorage.setItem(doneKey, 'true');
}

