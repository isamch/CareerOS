const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export function getSupabaseUrl(): string {
  if (!SUPABASE_URL) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL is missing. Copy .env.example to .env.local and fill it in.'
    );
  }
  return SUPABASE_URL;
}

export function getSupabasePublishableKey(): string {
  if (!SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing. Copy .env.example to .env.local and fill it in.'
    );
  }
  return SUPABASE_PUBLISHABLE_KEY;
}
