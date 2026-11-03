import { db, handleError } from './core';
import type { UserRole } from '@/lib/supabase/database.types';

export type AdminUserOverview = {
  applications: number;
  companies: number;
  tasks: number;
  events: number;
  goals: number;
  cvs: number;
};

export async function adminUserOverview(userId: string): Promise<AdminUserOverview> {
  const { data, error } = await db().rpc('admin_user_overview', { target: userId });
  handleError(error, 'Could not load the user overview');
  return (
    (data as AdminUserOverview | null) ?? {
      applications: 0,
      companies: 0,
      tasks: 0,
      events: 0,
      goals: 0,
      cvs: 0,
    }
  );
}

export async function setUserRole(userId: string, role: UserRole): Promise<void> {
  const { error } = await db().rpc('set_user_role', {
    target: userId,
    new_role: role,
  });
  handleError(error, 'Could not update the role');
}
