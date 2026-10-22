import { createClient } from '@/lib/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

export type Db = SupabaseClient<Database>;

export function db(): Db {
  return createClient();
}

export function fail(message: string): never {
  throw new Error(message);
}

export function handleError(error: { message: string } | null, context: string): void {
  if (error) {
    throw new Error(`${context}: ${error.message}`);
  }
}

export async function getCurrentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await db().auth.getUser();
  handleError(error, 'Could not read the current session');
  if (!user) {
    throw new Error('You must be signed in to perform this action.');
  }
  return user.id;
}

export function required<T>(value: T | null | undefined, context: string): T {
  if (value === null || value === undefined) {
    throw new Error(`${context}: the database returned no row`);
  }
  return value;
}
