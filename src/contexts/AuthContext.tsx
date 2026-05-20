import { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { seedDefaultHabitsAndTasks } from '../lib/seedData';
import { ensureUserProfile } from '../lib/profile';
interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  // returns a URL string if Supabase returns one (for manual redirect), otherwise performs redirect itself
  signInWithGoogle: () => Promise<string | void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let hasResponded = false;

    const timeoutId = setTimeout(() => {
      if (isMounted && !hasResponded) {
        console.warn('Auth session check timed out - Supabase may not be configured');
        setLoading(false);
        hasResponded = true;
      }
    }, 5000);

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isMounted) {
        setUser(session?.user ?? null);
        setLoading(false);
        hasResponded = true;
        clearTimeout(timeoutId);

        if (session?.user) {
          ensureUserProfile(session.user).catch(() => {});
          seedDefaultHabitsAndTasks(session.user.id).catch(err => {
            console.warn('Initial seed check failed:', err);
          });
        }
      }
    }).catch((error) => {
      console.warn('Error getting session:', error);
      if (isMounted) {
        setLoading(false);
        hasResponded = true;
        clearTimeout(timeoutId);
      }
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setUser(session?.user ?? null);
        setLoading(false);
        hasResponded = true;
        clearTimeout(timeoutId);

        // Try to seed data whenever a user is signed in
        if (session?.user) {
          ensureUserProfile(session.user).catch(() => {});
          seedDefaultHabitsAndTasks(session.user.id).catch(err => {
            console.warn('Background seed check failed:', err);
          });
        }
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    if (data.user) {
      // Update user state immediately
      setUser(data.user);
      setLoading(false);

      // Create profile
      await ensureUserProfile(data.user, fullName);

      // Seed default habits and tasks for new users
      try {
        await seedDefaultHabitsAndTasks(data.user.id);
      } catch (seedError) {
        console.warn('Could not seed default data:', seedError);
        // Don't fail signup if seeding fails - user can create their own
      }
    }
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Update user state immediately
    if (data.user) {
      setUser(data.user);
      setLoading(false);
      await ensureUserProfile(data.user).catch(() => {});
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const signInWithGoogle = async () => {
    // Prefer explicit VITE_SITE_URL; otherwise return to the exact current page URL.
    const redirectTo =
      (import.meta.env.VITE_SITE_URL as string) ||
      `${window.location.origin}${window.location.pathname}`;
    if (!redirectTo) {
      throw new Error('Missing redirect target; set VITE_SITE_URL or run the app from a logical origin.');
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          prompt: 'select_account',
          access_type: 'offline',
          include_granted_scopes: 'true',
        },
      },
    });

    if (error) {
      const msg = error.message || '';
      if (/unsupported provider/i.test(msg) || /provider is not enabled/i.test(msg)) {
        throw new Error('Google provider is not enabled in Supabase. Enable it under Authentication → Providers and configure Google OAuth credentials and redirect URI.');
      }
      throw error;
    }

    return data.url;
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
