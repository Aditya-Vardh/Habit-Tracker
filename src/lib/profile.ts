import { supabase } from './supabase';
import type { Database } from './database.types';
import type { User } from '@supabase/supabase-js';

type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];

/** Ensures a profile row exists (idempotent). Used after sign-in / OAuth. */
export async function ensureUserProfile(user: User, fullName?: string): Promise<void> {
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) return;

  const meta = user.user_metadata as Record<string, string | undefined> | undefined;
  const resolvedName =
    fullName?.trim() ||
    meta?.full_name?.trim() ||
    meta?.name?.trim() ||
    user.email?.split('@')[0] ||
    'User';

  const profile: ProfileInsert = {
    id: user.id,
    email: user.email ?? '',
    full_name: resolvedName,
    username: user.email?.split('@')[0] ?? user.id.slice(0, 8),
    history_started_at: new Date().toISOString(),
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from('profiles').insert(profile as any);
  if (error && !/duplicate|unique/i.test(error.message)) throw error;
}
