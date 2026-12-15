import { describe, expect, it } from 'vitest';
import {
	forgotPasswordSchema,
	loginSchema,
	portalConnectSchema,
	resetPasswordSchema,
	signupSchema,
} from '@studyflow/validation';
import { getSafeRedirectPath } from './safeRedirect';
import { mapAuthError } from './authErrors';

describe('safeRedirect', () => {
	it('allows safe internal paths', () => {
		expect(getSafeRedirectPath('/dashboard/tasks')).toBe('/dashboard/tasks');
		expect(getSafeRedirectPath('/dashboard/grades?tab=target')).toBe('/dashboard/grades?tab=target');
	});

	it('rejects open redirects, protocol-relative URLs, backslashes, and auth loops', () => {
		expect(getSafeRedirectPath('https://evil.com')).toBe('/dashboard');
		expect(getSafeRedirectPath('//evil.com')).toBe('/dashboard');
		expect(getSafeRedirectPath('/\\evil.com')).toBe('/dashboard');
		expect(getSafeRedirectPath('javascript:alert(1)')).toBe('/dashboard');
		expect(getSafeRedirectPath('/login')).toBe('/dashboard');
		expect(getSafeRedirectPath('/signup')).toBe('/dashboard');
		expect(getSafeRedirectPath(null)).toBe('/dashboard');
	});
});

describe('authErrors', () => {
	it('maps invalid credentials cleanly without leaking technical details', () => {
		expect(mapAuthError(new Error('Invalid login credentials'), 'login')).toBe(
			'Incorrect email address or password.',
		);
		expect(mapAuthError(new Error('Email not confirmed'), 'login')).toContain('verify your email');
		expect(mapAuthError(new Error('Failed to fetch'), 'login')).toContain('connection');
	});
});

describe('auth & portal Zod schemas', () => {
	it('validates login and normalizes email', () => {
		const ok = loginSchema.safeParse({ email: '  USER@Example.COM ', password: 'secret' });
		expect(ok.success).toBe(true);
		expect(loginSchema.safeParse({ email: 'bad', password: '' }).success).toBe(false);
	});

	it('enforces signup name, password length, and confirmPassword match', () => {
		expect(
			signupSchema.safeParse({
				name: 'A',
				email: 'user@example.com',
				password: 'password123',
				confirmPassword: 'password123',
			}).success,
		).toBe(false);

		expect(
			signupSchema.safeParse({
				name: 'Student',
				email: 'user@example.com',
				password: 'password123',
				confirmPassword: 'differentpassword',
			}).success,
		).toBe(false);

		expect(
			signupSchema.safeParse({
				name: 'Student',
				email: 'User@Example.com',
				password: 'password123',
				confirmPassword: 'password123',
			}).success,
		).toBe(true);
	});

	it('enforces reset password match and forgot email validation', () => {
		expect(
			resetPasswordSchema.safeParse({ password: 'short', confirmPassword: 'short' }).success,
		).toBe(false);
		expect(
			resetPasswordSchema.safeParse({ password: 'newpassword1', confirmPassword: 'newpassword2' })
				.success,
		).toBe(false);
		expect(
			resetPasswordSchema.safeParse({ password: 'newpassword1', confirmPassword: 'newpassword1' })
				.success,
		).toBe(true);
		expect(forgotPasswordSchema.safeParse({ email: 'invalid' }).success).toBe(false);
	});

	it('requires explicit consent before storing eCampus credentials', () => {
		expect(
			portalConnectSchema.safeParse({
				username: '23XT01',
				password: 'secret',
				consentToStoreCredentials: false,
			}).success,
		).toBe(false);
		expect(
			portalConnectSchema.safeParse({
				username: '23XT01',
				password: 'secret',
				consentToStoreCredentials: true,
			}).success,
		).toBe(true);
	});
});
