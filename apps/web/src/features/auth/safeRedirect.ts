/**
 * Validates that a redirect target is a safe internal relative path.
 * Prevents open-redirect vulnerabilities (//evil.com, http://..., javascript:..., backslashes).
 */
export function getSafeRedirectPath(raw: string | null | undefined, fallback = '/dashboard'): string {
	if (!raw || typeof raw !== 'string') return fallback;
	const trimmed = raw.trim();
	if (!trimmed.startsWith('/')) return fallback;
	if (trimmed.startsWith('//')) return fallback;
	if (trimmed.includes('\\')) return fallback;
	if (/^\/[a-zA-Z]+:/.test(trimmed)) return fallback;
	if (
		trimmed === '/login' ||
		trimmed === '/signup' ||
		trimmed === '/forgot-password' ||
		trimmed === '/reset-password' ||
		trimmed === '/auth/callback'
	) {
		return fallback;
	}
	return trimmed;
}
