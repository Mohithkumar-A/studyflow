import * as cheerio from 'cheerio';
import type { ScrapedExam } from '@studyflow/types';

const MONTHS: Record<string, string> = {
	JAN: '01',
	FEB: '02',
	MAR: '03',
	APR: '04',
	MAY: '05',
	JUN: '06',
	JUL: '07',
	AUG: '08',
	SEP: '09',
	OCT: '10',
	NOV: '11',
	DEC: '12',
};

export function parseEcampusDate(dateStr: string): string | null {
	if (!dateStr) return null;
	const match = dateStr.match(/(\d{1,2})\/([A-Za-z]{3})\/(\d{2,4})/);
	if (!match) return null;
	const day = (match[1] ?? '01').padStart(2, '0');
	const month = MONTHS[(match[2] ?? 'JAN').toUpperCase()] ?? '01';
	const rawYear = match[3] ?? '26';
	const yr = rawYear.length === 2 ? `20${rawYear}` : rawYear;
	return `${yr}-${month}-${day}`;
}

export function parseExamTimetableHtml(html: string): ScrapedExam[] {
	if (!html) return [];
	const $ = cheerio.load(html);
	const results: ScrapedExam[] = [];

	const testHeading =
		$('div.card-title h5, h4, h3')
			.filter((_i, el) => $(el).text().includes('Test'))
			.first()
			.text()
			.trim() || 'CA Test';

	$('div.card.Test-card').each((_i, card) => {
		const body = $(card).find('div.card-body, div.Test-body');
		const getData = (label: string): string => {
			let value = '';
			body.find('p').each((_j, p) => {
				const titleEl = $(p).find('span.side-titles');
				if (titleEl.text().toLowerCase().includes(label.toLowerCase())) {
					const sol = $(p).find('span.sol');
					value = sol.clone().children('span.me-2, span.space').remove().end().text().trim();
					if (!value) {
						value = sol.text().replace(':', '').trim();
					}
				}
			});
			return value;
		};

		const code = getData('Course Code');
		const name = getData('Course Name');
		const dateStr = getData('Test Date');
		const slotNo = getData('Slot No');
		const session = getData('Session');

		const footerText = $(card).find('.card-footer').text().trim();
		const daysMatch = footerText.match(/(\d+)\s*Days?\s*Left/i);
		const daysLeft = daysMatch?.[1] ? Number.parseInt(daysMatch[1], 10) : 0;

		if (!code && !name) return;

		const parsedDate = parseEcampusDate(dateStr);
		if (!parsedDate) return;

		results.push({
			examName: `${testHeading} — ${name || code}`,
			subject: name || code,
			code: code || '',
			date: parsedDate,
			time: session || '',
			slotNo: slotNo || '',
			venue: '',
			daysLeft,
		});
	});

	return results;
}

