import { db, handleError } from './core';
import type { UserRole } from '@/lib/supabase/database.types';

export async function setUserRole(userId: string, role: UserRole): Promise<void> {
  const { error } = await db().rpc('set_user_role', {
    target: userId,
    new_role: role,
  });
  handleError(error, 'Could not update the role');
}
