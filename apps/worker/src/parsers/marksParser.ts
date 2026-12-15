import * as cheerio from 'cheerio';
import type { ScrapedCAMark } from '@studyflow/types';

function parseMarkValue(raw: string | null | undefined): number | null {
	if (raw === null || raw === undefined) return null;
	const cleaned = String(raw).trim();
	if (cleaned === '' || cleaned === '-' || cleaned === '*' || cleaned === 'N/A') return null;
	const num = Number.parseFloat(cleaned);
	return Number.isNaN(num) ? null : num;
}

const FIELD_MAP: Record<string, string> = {
	'course code': 'code',
	code: 'code',
	'course title': 'subject',
	subject: 'subject',
	'course name': 'subject',
	ca1: 'ca1',
	'ca 1': 'ca1',
	t1: 'ca1',
	lt1: 'ca1',
	ca2: 'ca2',
	'ca 2': 'ca2',
	t2: 'ca2',
	lt2: 'ca2',
	assignment: 'assignment',
	assign: 'assignment',
	ap: 'assignment',
	'tutorial 1': 'tut1',
	tut1: 'tut1',
	'tut 1': 'tut1',
	'tutorial 2': 'tut2',
	tut2: 'tut2',
	'tut 2': 'tut2',
	presentation: 'presentation',
	seminar: 'presentation',
	total: 'internalTotal',
	'internal total': 'internalTotal',
	'conv. total': 'convertedTotal',
	'conv total': 'convertedTotal',
	'final internal': 'convertedTotal',
	remarks: 'remarks',
	note: 'remarks',
	status: 'remarks',
};

function buildColumnMap(headers: string[]): Record<string, number> {
	const colIndex: Record<string, number> = {};
	headers.forEach((header, idx) => {
		const h = header.toLowerCase().trim();
		for (const [key, field] of Object.entries(FIELD_MAP)) {
			if ((h.includes(key) || h === key) && colIndex[field] === undefined) {
				colIndex[field] = idx;
			}
		}
	});
	return colIndex;
}

export function parseCAMarksHtml(html: string): ScrapedCAMark[] {
	if (!html) return [];
	const $ = cheerio.load(html);
	const results: ScrapedCAMark[] = [];

	const tables = $('table.table-bordered, table.table-striped, table')
		.filter((_i, t) => $(t).find('tr').length >= 2)
		.toArray();

	tables.forEach((table, tableIdx) => {
		const rows = $(table).find('tr').toArray();
		if (rows.length < 2) return;

		const allHeaders: string[] = [];
		$(rows[0])
			.find('th, td')
			.each((_i, cell) => {
				allHeaders.push($(cell).text().trim().toLowerCase());
			});

		const isMarksTable = allHeaders.some(
			(h) =>
				h.includes('course') ||
				h.includes('subject') ||
				h.includes('code') ||
				h.includes('ca') ||
				h.includes('mark') ||
				h.includes('tut') ||
				h.includes('lt'),
		);
		if (!isMarksTable) return;

		const colIndex = buildColumnMap(allHeaders);
		const isLab = allHeaders.some(
			(h) => h.includes('lt1') || h.includes('lt2') || h.includes('lt '),
		);

		rows.slice(1).forEach((row, rowIdx) => {
			const cells = $(row).find('td');
			if (cells.length < 2) return;

			const getCellText = (fieldName: string): string | null => {
				const idx = colIndex[fieldName];
				if (idx === undefined) return null;
				const cell = cells[idx];
				if (!cell) return null;
				const text = $(cell).text().trim();
				return text === '' || text === '-' ? null : text;
			};

			const subjectText = getCellText('subject');
			const codeText = getCellText('code');
			if (!subjectText && !codeText) return;

			if (
				subjectText &&
				(subjectText.toLowerCase().includes('course') ||
					subjectText.toLowerCase() === 'subject' ||
					subjectText.toLowerCase() === 'title')
			) {
				return;
			}

			const ca1 = parseMarkValue(getCellText('ca1'));
			const ca2 = parseMarkValue(getCellText('ca2'));

			results.push({
				subject: subjectText ?? codeText ?? `Subject ${tableIdx}-${rowIdx}`,
				code: codeText ?? '',
				type: isLab ? 'lab' : 'theory',
				ca1,
				ca2,
				mid1: ca1,
				mid2: ca2,
				assignment: parseMarkValue(getCellText('assignment')),
				tut1: parseMarkValue(getCellText('tut1')),
				tut2: parseMarkValue(getCellText('tut2')),
				presentation: parseMarkValue(getCellText('presentation')),
				internalTotal: parseMarkValue(getCellText('internalTotal')),
				convertedTotal: parseMarkValue(getCellText('convertedTotal')),
				remarks: getCellText('remarks'),
			});
		});
	});

	return results;
}

