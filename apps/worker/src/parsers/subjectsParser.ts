import * as cheerio from 'cheerio';
import type { ScrapedSubject } from '@studyflow/types';

export function parseSubjectsHtml(html: string): ScrapedSubject[] {
	if (!html) return [];
	const $ = cheerio.load(html);
	const results: ScrapedSubject[] = [];

	$('div.card.courseplan-card').each((_i, card) => {
		const code = $(card).find('h5.coursecode').text().trim();
		const name = $(card).find('h6.coursename').text().trim();
		if (!code && !name) return;

		const isLab = name.toUpperCase().includes('LAB');
		results.push({
			code: code || '',
			name: name || code || '',
			credits: isLab ? 2 : 3,
			faculty: '',
			isLab,
		});
	});

	return results;
}

