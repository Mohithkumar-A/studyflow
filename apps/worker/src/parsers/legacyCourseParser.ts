import * as cheerio from 'cheerio';

export interface OngoingCourseCreditEntry {
	code: string;
	title: string;
	semester: number;
	credits: number;
}

/**
 * Parses current/ongoing semester course credits from
 * /studzone2/AttWfStudCourseSelection.aspx (<table id="Prettydatagrid3">).
 */
export function parseOngoingCourseCreditsHtml(html: string): OngoingCourseCreditEntry[] {
	if (!html) return [];
	const $ = cheerio.load(html);
	const table = $('table#Prettydatagrid3');
	if (!table.length) return [];

	const rows = table.find('tr').toArray().slice(1);
	const results: OngoingCourseCreditEntry[] = [];

	for (const row of rows) {
		const cells = $(row).find('td');
		if (cells.length < 7) continue;

		const getText = (idx: number) => (cells[idx] ? $(cells[idx]).text().trim() : '');
		const code = getText(1);
		const title = getText(2);
		const semester = Number.parseInt(getText(4), 10) || 1;
		const credits = Number.parseFloat(getText(6));

		if (!title || Number.isNaN(credits)) continue;
		results.push({ code, title, semester, credits });
	}

	return results;
}
