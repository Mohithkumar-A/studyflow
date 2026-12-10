import { expect, test } from '@playwright/test';

test.describe('StudyFlow 2.0 Public Auth & Navigation Smoke Tests', () => {
	test('redirects root to /login and renders sign-in form', async ({ page }) => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/login/);
		await expect(page.getByRole('heading', { name: 'StudyFlow' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
	});

	test('navigates between login, signup, and forgot-password', async ({ page }) => {
		await page.goto('/login');
		await page.getByRole('link', { name: 'Create account' }).click();
		await expect(page).toHaveURL(/\/signup/);
		await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();

		await page.goto('/login');
		await page.getByRole('link', { name: 'Forgot password?' }).click();
		await expect(page).toHaveURL(/\/forgot-password/);
		await expect(page.getByRole('button', { name: 'Send Reset Link' })).toBeVisible();
	});

	test('protects /dashboard route when unauthenticated', async ({ page }) => {
		await page.goto('/dashboard');
		await expect(page).toHaveURL(/\/login/);
	});
});

