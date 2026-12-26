'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { getProfile, updateProfile } from '@/lib/data/profile';
import { Role, type User } from '@/lib/types';
import { setDefaultTimeZone } from '@/lib/utils';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    careerField?: string
  ) => Promise<{ requiresConfirmation: boolean }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({
  children,
  blockUntilReady = true,
}: {
  children: React.ReactNode;
  blockUntilReady?: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = useCallback(async (session: Session) => {
    try {
      let profile = await getProfile(session.user.id);
      const pendingCareerField = session.user.user_metadata?.career_field;
      if (profile && !profile.career_field && typeof pendingCareerField === 'string') {
        try {
          profile = await updateProfile({ career_field: pendingCareerField }, session.user.id);
        } catch (profileError) {
          console.error('Failed to save the career field', profileError);
        }
      }
      if (profile) {
        setDefaultTimeZone(profile.timezone);
        setUser(profile);
        return;
      }
      const created = await updateProfile(
        {
          name:
            session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'User',
        },
        session.user.id
      );
      setDefaultTimeZone(created.timezone);
      setUser(created);
    } catch (error) {
      console.error('Failed to load the profile', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    const initialize = async () => {
      const rawHash = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : '';
      const hashParams = new URLSearchParams(rawHash);
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const hashType = hashParams.get('type');

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!error) {
          window.history.replaceState(
            {},
            '',
            `${window.location.pathname}${window.location.search}`
          );
          if (hashType === 'invite' || hashType === 'recovery') {
            window.location.replace('/reset-password');
            return;
          }
        }
      }

      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session) {
        void loadProfile(data.session);
      } else {
        setIsLoading(false);
      }
    };

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      // Supabase forbids running other supabase calls straight inside this callback.
      window.setTimeout(() => {
        if (cancelled) return;
        if (session) {
          void loadProfile(session);
        } else {
          setDefaultTimeZone(null);
          setUser(null);
          setIsLoading(false);
        }
      }, 0);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const refreshUser = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) return;
    const profile = await getProfile(authUser.id);
    if (profile) {
      setDefaultTimeZone(profile.timezone);
      setUser(profile);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, careerField?: string) => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, career_field: careerField ?? null } },
      });
      if (error) {
        throw new Error(error.message);
      }
      if (!data.session) {
        return { requiresConfirmation: true };
      }
      if (careerField) {
        try {
          await updateProfile({ career_field: careerField }, data.session.user.id);
        } catch (profileError) {
          console.error('Failed to save the career field', profileError);
        }
      }
      return { requiresConfirmation: false };
    },
    []
  );

  const logout = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setDefaultTimeZone(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === Role.ADMIN,
      isLoading,
      refreshUser,
      login,
      register,
      logout,
    }),
    [user, isLoading, refreshUser, login, register, logout]
  );

  if (isLoading && blockUntilReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        Loading...
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
