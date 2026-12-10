import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types.js';

export type TypedSupabaseClient = SupabaseClient<Database>;

export function createBrowserSupabaseClient(url: string, anonKey: string): TypedSupabaseClient {
	return createClient<Database>(url, anonKey, {
		auth: {
			persistSession: true,
			autoRefreshToken: true,
			detectSessionInUrl: true,
		},
	});
}

export function createAdminSupabaseClient(
	url: string,
	serviceRoleKey: string,
): TypedSupabaseClient {
	return createClient<Database>(url, serviceRoleKey, {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
		},
	});
}

export * from './database.types.js';

