import { expect, test } from '@playwright/test';

test.describe('StudyFlow 2.0 Auth, Onboarding Guards & Responsive Tests', () => {
	test('redirects root to /login and renders redesigned split-screen login without social login', async ({
		page,
	}) => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/login/);
		await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
		await expect(page.getByLabel('Email address')).toBeVisible();
		await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
		await expect(page.getByRole('button', { name: /google/i })).toHaveCount(0);
	});

	test('toggles password visibility on login', async ({ page }) => {
		await page.goto('/login');
		const pwd = page.getByLabel('Password', { exact: true });
		await expect(pwd).toHaveAttribute('type', 'password');
		await page.getByRole('button', { name: 'Show password' }).click();
		await expect(pwd).toHaveAttribute('type', 'text');
		await page.getByRole('button', { name: 'Hide password' }).click();
		await expect(pwd).toHaveAttribute('type', 'password');
	});

	test('navigates between login, signup (no roll number field), and forgot-password', async ({
		page,
	}) => {
		await page.goto('/login');
		await page.getByRole('link', { name: 'Create account' }).click();
		await expect(page).toHaveURL(/\/signup/);
		await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
		await expect(page.getByLabel('Full name')).toBeVisible();
		await expect(page.getByLabel('Confirm password')).toBeVisible();
		await expect(page.getByLabel(/roll/i)).toHaveCount(0);

		await page.goto('/login');
		await page.getByRole('link', { name: 'Forgot password?' }).click();
		await expect(page).toHaveURL(/\/forgot-password/);
		await expect(page.getByRole('button', { name: 'Send Reset Link' })).toBeVisible();
	});

	test('shows invalid/expired state on /reset-password without recovery session', async ({ page }) => {
		await page.goto('/reset-password');
		await expect(page.getByRole('heading', { name: 'Invalid or expired link' })).toBeVisible();
		await expect(page.getByRole('link', { name: /request a new reset link/i })).toBeVisible();
	});

	test('protects /dashboard and /onboarding when unauthenticated and preserves returnTo', async ({
		page,
	}) => {
		await page.goto('/dashboard/tasks');
		await expect(page).toHaveURL(/\/login\?returnTo=%2Fdashboard%2Ftasks/);

		await page.goto('/onboarding');
		await expect(page).toHaveURL(/\/login/);
	});

	for (const vp of [
		{ name: 'phone portrait', width: 390, height: 844 },
		{ name: 'phone landscape', width: 844, height: 390 },
		{ name: 'tablet portrait', width: 768, height: 1024 },
		{ name: 'tablet landscape', width: 1024, height: 768 },
	]) {
		test(`has no horizontal overflow on /login in ${vp.name} (${vp.width}x${vp.height})`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: vp.width, height: vp.height });
			await page.goto('/login');
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth > document.documentElement.clientWidth,
			);
			expect(overflow).toBe(false);
		});

		test(`has no horizontal overflow on /signup in ${vp.name} (${vp.width}x${vp.height})`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: vp.width, height: vp.height });
			await page.goto('/signup');
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth > document.documentElement.clientWidth,
			);
			expect(overflow).toBe(false);
		});
	}
});
