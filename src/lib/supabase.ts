import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase client – null when no keys are configured (the app then runs fully local/offline in demo mode). */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { persistSession: true, detectSessionInUrl: true } }) : null;
export const hasSupabase = !!supabase;

export async function sendMagicLink(email: string) {
  if (!supabase) return { error: null, demo: true };
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL } });
  return { error: error?.message ?? null, demo: false };
}

export async function signInWithGoogle() {
  if (!supabase) return { error: null, demo: true };
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + import.meta.env.BASE_URL } });
  return { error: error?.message ?? null, demo: false };
}

export async function signOut() { if (supabase) await supabase.auth.signOut(); }

export async function uploadToStorage(bucket: 'avatars' | 'progress-photos', path: string, dataUrl: string) {
  if (!supabase) return null;
  const blob = await (await fetch(dataUrl)).blob();
  const { data, error } = await supabase.storage.from(bucket).upload(path, blob, { upsert: true, contentType: blob.type });
  if (error) return null;
  return data.path;
}
