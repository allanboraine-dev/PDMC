import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

export const isDemoMode = !supabaseUrl || !supabaseAnonKey;

export const supabase: SupabaseClient | null =
  !isDemoMode ? createClient(supabaseUrl, supabaseAnonKey) : null;
