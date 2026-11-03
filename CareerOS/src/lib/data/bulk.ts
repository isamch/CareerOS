import { db, getCurrentUserId, handleError } from './core';
import type { Database } from '@/lib/supabase/database.types';

export type BulkTable =
  | 'applications'
  | 'companies'
  | 'tasks'
  | 'cvs'
  | 'goals'
  | 'events'
  | 'notifications';

type UpdateOf<T extends BulkTable> = Database['public']['Tables'][T]['Update'];

type BulkError = { message: string } | null;

type BulkQuery = {
  delete: () => {
    in: (column: string, values: string[]) => {
      eq: (column: string, value: string) => Promise<{ error: BulkError }>;
    };
  };
  update: (patch: Record<string, unknown>) => {
    in: (column: string, values: string[]) => {
      eq: (column: string, value: string) => Promise<{ error: BulkError }>;
    };
  };
};

const MAX_SELECTION = 100;

function guard(ids: string[]): boolean {
  if (ids.length === 0) return false;
  if (ids.length > MAX_SELECTION) {
    throw new Error(`Select ${MAX_SELECTION} items or fewer at a time.`);
  }
  return true;
}

function tableQuery(table: BulkTable): BulkQuery {
  return db().from(table as never) as unknown as BulkQuery;
}

export async function bulkDelete(table: BulkTable, ids: string[]): Promise<void> {
  if (!guard(ids)) return;
  const userId = await getCurrentUserId();
  const { error } = await tableQuery(table).delete().in('id', ids).eq('user_id', userId);
  handleError(error, 'Could not delete the selected items');
}

export async function bulkUpdate<T extends BulkTable>(
  table: T,
  ids: string[],
  patch: UpdateOf<T>
): Promise<void> {
  if (!guard(ids)) return;
  const userId = await getCurrentUserId();
  const { error } = await tableQuery(table)
    .update(patch as Record<string, unknown>)
    .in('id', ids)
    .eq('user_id', userId);
  handleError(error, 'Could not update the selected items');
}
