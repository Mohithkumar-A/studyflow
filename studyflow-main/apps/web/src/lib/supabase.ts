import { createBrowserSupabaseClient } from '@studyflow/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
	console.warn(
		'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Configure .env before connecting.',
	);
}

export const supabase = createBrowserSupabaseClient(
	supabaseUrl || 'http://127.0.0.1:54321',
	supabaseAnonKey || 'placeholder-anon-key',
);

