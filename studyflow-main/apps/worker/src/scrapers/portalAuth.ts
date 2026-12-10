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

export async function loginToPortal(
	baseUrl: string,
	username: string,
	password: string,
	logger: Logger,
): Promise<PortalAuthSession> {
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

