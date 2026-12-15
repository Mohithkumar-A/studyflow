/**
 * Maps raw Supabase Auth / network errors to user-friendly, non-sensitive messages
 * without exposing stack traces or unnecessarily enumerating accounts.
 */
export function mapAuthError(err: unknown, context: 'login' | 'signup' | 'reset' | 'general' = 'general'): string {
	const raw =
		err instanceof Error
			? err.message
			: typeof err === 'object' && err !== null && 'message' in err
				? String((err as { message: unknown }).message)
				: '';

	const lower = raw.toLowerCase();

	if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('timeout')) {
		return 'Unable to reach the authentication service. Check your connection and try again.';
	}
	if (lower.includes('rate limit') || lower.includes('too many')) {
		return 'Too many attempts. Please wait a moment before trying again.';
	}
	if (lower.includes('email not confirmed')) {
		return 'Please verify your email address before signing in. Check your inbox for the confirmation link.';
	}
	if (context === 'login' && (lower.includes('invalid login credentials') || lower.includes('invalid credentials'))) {
		return 'Incorrect email address or password.';
	}
	if (context === 'signup' && lower.includes('already registered')) {
		return 'An account with this email may already exist. Try signing in or resetting your password.';
	}
	if (lower.includes('expired') || lower.includes('invalid') && lower.includes('token')) {
		return 'This link has expired or is no longer valid. Please request a new one.';
	}
	if (context === 'reset') {
		return 'Unable to complete the password request. Please request a fresh reset link.';
	}
	return raw || 'Something went wrong. Please try again.';
}
