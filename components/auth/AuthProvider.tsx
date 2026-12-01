'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isDemoMode, supabase } from '@/lib/supabase';
import { UserRole } from '@/lib/types';

export interface UserProfile {
  id: string;
  full_name: string;
  role: UserRole;
  district_id: string | null;
  municipality: string | null;
  badge_number: string | null;
  phone: string | null;
}

interface SignUpInput {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  district_id?: string;
  badge_number?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  canRespondField: boolean;
  canManageJoc: boolean;
  isProvincialAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (input: SignUpInput) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_PROFILE_KEY = 'nc_pdmc_demo_profile_v1';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (authUser: User) => {
    if (!supabase) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (data) {
      setProfile(data as UserProfile);
    } else {
      const meta = authUser.user_metadata || {};
      setProfile({
        id: authUser.id,
        full_name: (meta.full_name as string) || authUser.email || 'PDMC Officer',
        role: (meta.role as UserRole) || 'district_officer',
        district_id: (meta.district_id as string) || null,
        municipality: null,
        badge_number: (meta.badge_number as string) || null,
        phone: null,
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode || !supabase) {
      try {
        const raw = window.localStorage.getItem(DEMO_PROFILE_KEY);
        if (raw) setProfile(JSON.parse(raw) as UserProfile);
      } catch {
        // Ignore storage errors
      }
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        loadProfile(sessionUser).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        loadProfile(sessionUser);
      } else {
        setProfile(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (isDemoMode || !supabase) {
      const demoProf: UserProfile = {
        id: 'demo-officer',
        full_name: email.split('@')[0] || 'Provincial Duty Officer',
        role: 'provincial_admin',
        district_id: null,
        municipality: null,
        badge_number: 'NC-JOC-001',
        phone: null,
      };
      setProfile(demoProf);
      window.localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(demoProf));
      return { error: null };
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    if (isDemoMode || !supabase) {
      const demoProf: UserProfile = {
        id: 'demo-officer',
        full_name: input.full_name,
        role: input.role,
        district_id: input.district_id || null,
        municipality: null,
        badge_number: input.badge_number || null,
        phone: null,
      };
      setProfile(demoProf);
      window.localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(demoProf));
      return { error: null, needsConfirmation: false };
    }

    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.full_name,
          role: input.role,
          district_id: input.district_id || null,
          badge_number: input.badge_number || null,
        },
      },
    });

    if (error) return { error: error.message };

    // Upsert profile if session is immediately active
    if (data.session && data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: input.full_name,
        role: input.role,
        district_id: input.district_id || null,
        badge_number: input.badge_number || null,
      });
    }

    return { error: null, needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (isDemoMode || !supabase) {
      setProfile(null);
      window.localStorage.removeItem(DEMO_PROFILE_KEY);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }, []);

  const role = profile?.role;
  const canRespondField =
    role === 'field_responder' || role === 'district_officer' || role === 'provincial_admin';
  const canManageJoc = role === 'district_officer' || role === 'provincial_admin';
  const isProvincialAdmin = role === 'provincial_admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        canRespondField,
        canManageJoc,
        isProvincialAdmin,
        signIn,
        signUp,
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
