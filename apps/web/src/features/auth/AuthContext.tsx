import { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { migrateLegacyLocalStorage } from '@/lib/legacyMigration';

interface AuthContextValue {
	user: User | null;
	session: Session | null;
	isLoading: boolean;
	isAuthenticated: boolean;
	signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [session, setSession] = useState<Session | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const queryClient = useQueryClient();

	useEffect(() => {
		let active = true;

		void supabase.auth.getSession().then(({ data }) => {
			if (!active) return;
			setSession(data.session ?? null);
			setIsLoading(false);
			if (data.session?.user) {
				void migrateLegacyLocalStorage(data.session.user.id);
			}
		});

		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((event, nextSession) => {
			setSession(nextSession);
			setIsLoading(false);

			if (event === 'SIGNED_OUT') {
				queryClient.clear();
			} else if (event === 'SIGNED_IN' && nextSession?.user) {
				void migrateLegacyLocalStorage(nextSession.user.id);
			}
		});

		return () => {
			active = false;
			subscription.unsubscribe();
		};
	}, [queryClient]);

	const signOut = async () => {
		await supabase.auth.signOut();
		queryClient.clear();
	};

	return (
		<AuthContext.Provider
			value={{
				user: session?.user ?? null,
				session,
				isLoading,
				isAuthenticated: Boolean(session?.user),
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

