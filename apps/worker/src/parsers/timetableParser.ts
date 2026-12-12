import * as cheerio from 'cheerio';
import { DAYS_OF_WEEK } from '@studyflow/config';
import type { DayOfWeek, ScrapedTimetableSession, StudentInfo } from '@studyflow/types';

const KNOWN_TIME_SLOTS = [
	'8.30 - 9.20',
	'9.20 - 10.10',
	'10.30 - 11.20',
	'11.20 - 12.10',
	'1.40 - 2.30',
	'2.30 - 3.20',
	'3.30 - 4.20',
];

interface GridCell {
	subjectName: string;
	courseCode: string;
	rawText: string;
	isDayLabel: boolean;
	isLab: boolean;
	isContinuation: boolean;
}

function normalizeDay(raw: string): DayOfWeek | null {
	const cleaned = raw.trim().toLowerCase();
	const found = DAYS_OF_WEEK.find(
		(d) => d.toLowerCase() === cleaned || d.toLowerCase().startsWith(cleaned.slice(0, 3)),
	);
	return found ?? null;
}

export function parseTimetableHtml(html: string): {
	sessions: ScrapedTimetableSession[];
	studentInfo: StudentInfo;
} {
	if (!html) return { sessions: [], studentInfo: {} };
	const $ = cheerio.load(html);
	const sessions: ScrapedTimetableSession[] = [];

	let table = $('table.timetable-table');
	if (!table.length) table = $('table.timetable');
	if (!table.length) {
		table = $('table')
			.filter((_i, t) => $(t).text().includes('Monday') || $(t).text().includes('Tuesday'))
			.first();
	}

	if (!table.length) return { sessions: [], studentInfo: {} };

	let timeSlots: string[] = [];
	table.find('thead td.ClassHour').each((_i, cell) => {
		timeSlots.push($(cell).text().trim());
	});

	if (timeSlots.length === 0) {
		const theadRows = table.find('thead tr').toArray();
		if (theadRows.length >= 2) {
			$(theadRows[1])
				.find('td, th')
				.each((i, cell) => {
					if (i === 0) return;
					const t = $(cell).text().trim();
					if (t && t !== 'Time') timeSlots.push(t);
				});
		}
	}

	if (timeSlots.length === 0) {
		timeSlots = [...KNOWN_TIME_SLOTS];
	}

	const tbodyRows = table.find('tbody tr').toArray();
	if (tbodyRows.length === 0) return { sessions: [], studentInfo: {} };

	const grid: Record<number, Record<number, GridCell>> = {};

	tbodyRows.forEach((row, rowIdx) => {
		if (!grid[rowIdx]) grid[rowIdx] = {};
		let colIdx = 0;

		$(row)
			.find('td, th')
			.each((_cellOrder, cell) => {
				while (grid[rowIdx]?.[colIdx] !== undefined) colIdx++;

				const colspan = Number.parseInt($(cell).attr('colspan') ?? '1', 10) || 1;
				const rowspan = Number.parseInt($(cell).attr('rowspan') ?? '1', 10) || 1;

				const isDayLabel = colIdx === 0 || $(cell).is('th');
				const tooltipText = $(cell).find('span.tooltip-text').text().trim();
				const courseCode = $(cell).find('b').text().trim();
				const rawText = $(cell).text().trim();
				const subjectName = tooltipText || rawText;

				for (let r = 0; r < rowspan; r++) {
					for (let c = 0; c < colspan; c++) {
						const targetRow = rowIdx + r;
						if (!grid[targetRow]) grid[targetRow] = {};
						grid[targetRow][colIdx + c] = {
							subjectName,
							courseCode,
							rawText,
							isDayLabel,
							isLab: colspan > 1,
							isContinuation: c > 0,
						};
					}
				}

				colIdx += colspan;
			});
	});

	for (const rowIdxStr of Object.keys(grid)) {
		const row = grid[Number(rowIdxStr)];
		if (!row) continue;

		const dayCell = row[0];
		if (!dayCell) continue;
		const day = normalizeDay(dayCell.rawText || dayCell.subjectName);
		if (!day) continue;

		for (let periodIdx = 1; periodIdx <= timeSlots.length; periodIdx++) {
			const cell = row[periodIdx];
			if (!cell || cell.isDayLabel) continue;
			const cleanText = cell.subjectName.replace(/\s+/g, ' ').trim();
			if (!cleanText || cleanText === '-' || cleanText === 'Free') continue;

			sessions.push({
				day,
				period: periodIdx,
				time: timeSlots[periodIdx - 1] ?? `Period ${periodIdx}`,
				subject: cleanText,
				code: cell.courseCode,
				isLab: cell.isLab,
				isContinuation: cell.isContinuation,
				classroom: '',
				faculty: '',
			});
		}
	}

	return { sessions, studentInfo: {} };
}

