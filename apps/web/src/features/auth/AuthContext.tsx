import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { migrateLegacyLocalStorage } from '@/lib/legacyMigration';
import { useUiStore } from '@/stores/useUiStore';

export interface UserProfile {
	id: string;
	name: string;
	email: string;
	portal_connected: boolean;
	onboarding_completed: boolean;
	onboarding_completed_at: string | null;
	primary_goal: string | null;
	preferred_focus: string | null;
}

interface AuthContextValue {
	user: User | null;
	session: Session | null;
	profile: UserProfile | null;
	isLoading: boolean;
	isProfileLoading: boolean;
	isAuthenticated: boolean;
	onboardingCompleted: boolean;
	refreshProfile: () => Promise<UserProfile | null>;
	signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfileSafe(user: User): Promise<UserProfile> {
	const fullRes = await supabase
		.from('profiles')
		.select(
			'id, name, email, portal_connected, onboarding_completed, onboarding_completed_at, primary_goal, preferred_focus',
		)
		.eq('id', user.id)
		.maybeSingle();

	if (!fullRes.error && fullRes.data) {
		return fullRes.data as UserProfile;
	}

	// Backward-compatible fallback if onboarding migration has not yet been applied remotely
	const baseRes = await supabase
		.from('profiles')
		.select('id, name, email, portal_connected')
		.eq('id', user.id)
		.maybeSingle();

	if (!baseRes.error && baseRes.data) {
		return {
			...baseRes.data,
			onboarding_completed: true,
			onboarding_completed_at: null,
			primary_goal: null,
			preferred_focus: null,
		};
	}

	return {
		id: user.id,
		name:
			(typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
			user.email?.split('@')[0] ||
			'Student',
		email: user.email ?? '',
		portal_connected: false,
		onboarding_completed: true,
		onboarding_completed_at: null,
		primary_goal: null,
		preferred_focus: null,
	};
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [session, setSession] = useState<Session | null>(null);
	const [profile, setProfile] = useState<UserProfile | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isProfileLoading, setIsProfileLoading] = useState(false);
	const lastUserIdRef = useRef<string | null>(null);
	const queryClient = useQueryClient();

	const loadProfile = useCallback(async (user: User): Promise<UserProfile> => {
		setIsProfileLoading(true);
		try {
			const loaded = await fetchProfileSafe(user);
			setProfile(loaded);
			return loaded;
		} finally {
			setIsProfileLoading(false);
		}
	}, []);

	const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
		if (!session?.user) return null;
		return loadProfile(session.user);
	}, [session?.user, loadProfile]);

	useEffect(() => {
		let active = true;

		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((event, nextSession) => {
			if (!active) return;

			const nextUserId = nextSession?.user?.id ?? null;
			if (event === 'SIGNED_OUT' || (lastUserIdRef.current && lastUserIdRef.current !== nextUserId)) {
				queryClient.clear();
				useUiStore.getState().resetTimer();
				setProfile(null);
			}

			lastUserIdRef.current = nextUserId;
			setSession(nextSession);
			setIsLoading(false);

			if (nextSession?.user && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
				void migrateLegacyLocalStorage(nextSession.user.id);
				void loadProfile(nextSession.user);
			}
		});

		void supabase.auth.getSession().then(({ data }) => {
			if (!active) return;
			const nextUser = data.session?.user ?? null;
			if (nextUser && lastUserIdRef.current !== nextUser.id) {
				lastUserIdRef.current = nextUser.id;
				setSession(data.session);
				void migrateLegacyLocalStorage(nextUser.id);
				void loadProfile(nextUser);
			}
			setIsLoading(false);
		});

		return () => {
			active = false;
			subscription.unsubscribe();
		};
	}, [queryClient, loadProfile]);

	const signOut = useCallback(async () => {
		await supabase.auth.signOut();
		queryClient.clear();
		useUiStore.getState().resetTimer();
		setProfile(null);
		lastUserIdRef.current = null;
	}, [queryClient]);

	return (
		<AuthContext.Provider
			value={{
				user: session?.user ?? null,
				session,
				profile,
				isLoading,
				isProfileLoading,
				isAuthenticated: Boolean(session?.user),
				onboardingCompleted: profile?.onboarding_completed ?? true,
				refreshProfile,
				signOut,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
	return ctx;
}
