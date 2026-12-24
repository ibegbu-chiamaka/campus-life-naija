import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && key);

/** Null when env vars are absent — the game then runs fully in guest mode. */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, key!)
  : null;
