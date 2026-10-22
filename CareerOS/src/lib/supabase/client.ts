import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublishableKey, getSupabaseUrl } from './config';
import type { Database } from './database.types';

let cached: SupabaseClient<Database> | undefined;

export function createClient(): SupabaseClient<Database> {
  if (!cached) {
    cached = createBrowserClient<Database>(getSupabaseUrl(), getSupabasePublishableKey());
  }
  return cached;
}
