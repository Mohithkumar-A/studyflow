import { describe, expect, it } from 'vitest';
import { parseCAMarksHtml } from './marksParser.js';
import { parseSubjectsHtml } from './subjectsParser.js';
import { parseEcampusDate, parseExamTimetableHtml } from './examParser.js';
import { parseTimetableHtml } from './timetableParser.js';
import { parseResultsHtml } from './resultsParser.js';

describe('eCampus HTML parsers', () => {
	it('parses CA marks table cleanly', () => {
		const html = `
		<table class="table table-bordered">
			<tr><th>Course Code</th><th>Course Title</th><th>CA 1</th><th>CA 2</th><th>Tut 1</th><th>Internal Total</th></tr>
			<tr><td>23XT21</td><td>Discrete Structures</td><td>24</td><td>26</td><td>5</td><td>42</td></tr>
		</table>`;
		const marks = parseCAMarksHtml(html);
		expect(marks).toHaveLength(1);
		expect(marks[0]?.code).toBe('23XT21');
		expect(marks[0]?.mid1).toBe(24);
		expect(marks[0]?.mid2).toBe(26);
		expect(marks[0]?.tut1).toBe(5);
	});

	it('parses courseplan subject cards', () => {
		const html = `
		<div class="card courseplan-card">
			<h5 class="coursecode">23XT22</h5>
			<h6 class="coursename">DATA STRUCTURES LAB</h6>
		</div>`;
		const subjects = parseSubjectsHtml(html);
		expect(subjects).toHaveLength(1);
		expect(subjects[0]?.isLab).toBe(true);
		expect(subjects[0]?.credits).toBe(2);
	});

	it('parses eCampus exam dates and Test-card blocks', () => {
		expect(parseEcampusDate('09/APR/26')).toBe('2026-04-09');
		const html = `
		<div class="card-title"><h5>Test 2</h5></div>
		<div class="card Test-card">
			<div class="card-body">
				<p><span class="side-titles">Course Code</span><span class="sol">: 23XT21</span></p>
				<p><span class="side-titles">Course Name</span><span class="sol">: DISCRETE STRUCTURES</span></p>
				<p><span class="side-titles">Test Date</span><span class="sol">: 09/APR/26</span></p>
				<p><span class="side-titles">Slot No</span><span class="sol">: P1</span></p>
				<p><span class="side-titles">Session</span><span class="sol">: 8.30 AM - 10.00 AM</span></p>
			</div>
			<div class="card-footer">12 Days Left</div>
		</div>`;
		const exams = parseExamTimetableHtml(html);
		expect(exams).toHaveLength(1);
		expect(exams[0]?.date).toBe('2026-04-09');
		expect(exams[0]?.daysLeft).toBe(12);
	});

	it('parses timetable with colspan lab continuations', () => {
		const html = `
		<table class="timetable-table">
			<thead><tr><td class="ClassHour">8.30 - 9.20</td><td class="ClassHour">9.20 - 10.10</td></tr></thead>
			<tbody>
				<tr><th>Monday</th><td colspan="2"><b>23XT22</b> DS Lab</td></tr>
			</tbody>
		</table>`;
		const { sessions } = parseTimetableHtml(html);
		expect(sessions).toHaveLength(2);
		expect(sessions[0]?.isLab).toBe(true);
		expect(sessions[0]?.isContinuation).toBe(false);
		expect(sessions[1]?.isContinuation).toBe(true);
	});

	it('parses semester results and calculates CGPA', () => {
		const html = `
		<table>
			<tr><th>Code</th><th>Subject</th><th>Credits</th><th>Grade</th><th>Points</th><th>Total</th></tr>
			<tr><td>23XT11</td><td>Calculus</td><td>4</td><td>A+</td><td>9</td><td>85</td></tr>
		</table>`;
		const res = parseResultsHtml(html);
		expect(res.semesters).toHaveLength(1);
		expect(res.cumulativeCGPA).toBe(9);
	});
});

