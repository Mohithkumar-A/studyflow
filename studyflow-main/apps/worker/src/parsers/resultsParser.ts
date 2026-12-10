import * as cheerio from 'cheerio';

export interface ParsedSemesterResult {
	semesterIndex: number;
	semCGPA: number | null;
	totalCredits: number;
	subjects: {
		code: string;
		name: string;
		credits: number;
		grade: string | null;
		gradePoints: number | null;
		total: number | null;
	}[];
}

export function parseResultsHtml(html: string): {
	semesters: ParsedSemesterResult[];
	cumulativeCGPA: number | null;
} {
	if (!html) return { semesters: [], cumulativeCGPA: null };
	const $ = cheerio.load(html);
	const semesters: ParsedSemesterResult[] = [];

	$('table').each((_tableIdx, table) => {
		const rows = $(table).find('tr').toArray();
		if (rows.length < 2) return;

		const headers: string[] = [];
		$(rows[0])
			.find('th, td')
			.each((_i, cell) => {
				headers.push($(cell).text().trim().toLowerCase());
			});

		const isResultTable = headers.some(
			(h) =>
				h.includes('grade') ||
				h.includes('credit') ||
				h.includes('subject') ||
				h.includes('gpa') ||
				h.includes('point'),
		);
		if (!isResultTable) return;

		const subjects = rows
			.slice(1)
			.map((row) => {
				const cells = $(row).find('td');
				if (cells.length < 3) return null;
				const getText = (i: number) => (cells[i] ? $(cells[i]).text().trim() : '');

				const credits = Number.parseFloat(getText(2)) || 0;
				const gpRaw = Number.parseFloat(getText(4));
				const totalRaw = Number.parseFloat(getText(5));

				return {
					code: getText(0),
					name: getText(1),
					credits,
					grade: getText(3) || null,
					gradePoints: Number.isNaN(gpRaw) ? null : gpRaw,
					total: Number.isNaN(totalRaw) ? null : totalRaw,
				};
			})
			.filter((s): s is NonNullable<typeof s> => s !== null && s.name.length > 1);

		if (subjects.length === 0) return;

		const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
		const totalGP = subjects.reduce((sum, s) => sum + s.credits * (s.gradePoints ?? 0), 0);
		const semCGPA =
			totalCredits > 0 ? Number.parseFloat((totalGP / totalCredits).toFixed(2)) : null;

		semesters.push({
			semesterIndex: semesters.length + 1,
			subjects,
			semCGPA,
			totalCredits,
		});
	});

	const allSubjects = semesters.flatMap((s) => s.subjects);
	const grandCredits = allSubjects.reduce((sum, s) => sum + s.credits, 0);
	const grandGP = allSubjects.reduce((sum, s) => sum + s.credits * (s.gradePoints ?? 0), 0);
	const cumulativeCGPA =
		grandCredits > 0 ? Number.parseFloat((grandGP / grandCredits).toFixed(2)) : null;

	return { semesters, cumulativeCGPA };
}

