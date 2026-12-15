import axios, { type AxiosInstance } from 'axios';
import { CookieJar } from 'tough-cookie';
import { wrapper } from 'axios-cookiejar-support';
import * as cheerio from 'cheerio';
import { ECAMPUS_URLS } from '@studyflow/config';
import type { Logger } from 'pino';

export interface PortalAuthSession {
	client: AxiosInstance;
	sessionCookie: string;
}

export function isPortalSessionExpired(responseUrl = '', html = ''): boolean {
	return (
		html.includes('name="rollno"') ||
		html.includes('Student Login') ||
		html.includes('Invalid Credentials') ||
		responseUrl.includes('Login')
	);
}

function createCookieClient(): { jar: CookieJar; client: AxiosInstance } {
	const jar = new CookieJar();
	const client = wrapper(
		axios.create({
			jar,
			withCredentials: true,
			maxRedirects: 10,
			timeout: 30000,
			headers: {
				'User-Agent':
					'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0',
				Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
				'Accept-Language': 'en-US,en;q=0.9',
				Connection: 'keep-alive',
			},
		}),
	);
	return { jar, client };
}

export async function loginToPortal(
	baseUrl: string,
	username: string,
	password: string,
	logger: Logger,
): Promise<PortalAuthSession> {
	const { jar, client } = createCookieClient();

	const loginUrl = `${baseUrl}${ECAMPUS_URLS.login}`;
	logger.info({ loginUrl }, 'Fetching eCampus login page');

	const getResp = await client.get<string>(loginUrl);
	const $ = cheerio.load(getResp.data);
	const token = $('input[name="__RequestVerificationToken"]').val();

	const params = new URLSearchParams();
	params.append('rollno', username.toUpperCase().trim());
	params.append('password', password);
	params.append('chkterms', 'on');
	if (typeof token === 'string' && token.length > 0) {
		params.append('__RequestVerificationToken', token);
	}

	const postResp = await client.post<string>(loginUrl, params.toString(), {
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			Referer: loginUrl,
			Origin: baseUrl,
		},
	});

	const finalHtml = postResp.data ?? '';
	if (
		finalHtml.includes('name="rollno"') ||
		finalHtml.includes('Invalid Credentials') ||
		finalHtml.includes('Invalid Roll') ||
		finalHtml.includes('The rollno field is required')
	) {
		throw new Error('eCampus login failed — invalid credentials');
	}

	const cookies = await jar.getCookies(baseUrl);
	const sessionCookie = cookies.find((c) => c.key.toLowerCase().includes('session'));

	return {
		client,
		sessionCookie: sessionCookie ? sessionCookie.value : 'jar-managed',
	};
}

/**
 * Authenticates against the legacy ASP.NET WebForms /studzone2/ portal
 * to retrieve exact per-student course credits from AttWfStudCourseSelection.aspx.
 */
export async function loginLegacyToPortal(
	baseUrl: string,
	username: string,
	password: string,
	logger: Logger,
): Promise<AxiosInstance> {
	const { client } = createCookieClient();
	const loginUrl = `${baseUrl}${ECAMPUS_URLS.legacyLogin}`;
	logger.info({ loginUrl }, 'Fetching legacy /studzone2/ login page');

	const getResp = await client.get<string>(loginUrl);
	const $ = cheerio.load(getResp.data);

	const val = (name: string): string => {
		const v = $(`input[name="${name}"]`).val();
		return typeof v === 'string' ? v : '';
	};

	const params = new URLSearchParams();
	params.append('__EVENTTARGET', '');
	params.append('__EVENTARGUMENT', '');
	params.append('__LASTFOCUS', '');
	params.append('__VIEWSTATE', val('__VIEWSTATE'));
	params.append('__VIEWSTATEGENERATOR', val('__VIEWSTATEGENERATOR'));
	params.append('__EVENTVALIDATION', val('__EVENTVALIDATION'));
	params.append('rdolst', 'S');
	params.append('txtusercheck', username.toUpperCase().trim());
	params.append('txtpwdcheck', password);
	params.append('abcd3', val('abcd3'));

	const postResp = await client.post<string>(loginUrl, params.toString(), {
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			Referer: loginUrl,
			Origin: baseUrl,
		},
	});

	const html = postResp.data ?? '';
	if (html.includes('txtpwdcheck') && html.includes('txtusercheck')) {
		throw new Error('Legacy /studzone2/ login failed — invalid credentials');
	}

	return client;
}
