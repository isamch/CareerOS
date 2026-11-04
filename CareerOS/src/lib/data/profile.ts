import { db, handleError, required } from './core';
import { Role, type User } from '@/lib/types';
import type { ProfileRow } from '@/lib/supabase/database.types';

export type ProfilePatch = Partial<
  Pick<ProfileRow, 'name' | 'career_field' | 'company' | 'bio' | 'avatar' | 'timezone'>
>;

export function toUser(row: ProfileRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as Role,
    career_field: row.career_field ?? undefined,
    company: row.company ?? undefined,
    bio: row.bio ?? undefined,
    avatar: row.avatar ?? undefined,
    timezone: row.timezone,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getProfile(userId: string): Promise<User | null> {
  const { data, error } = await db().from('profiles').select('*').eq('id', userId).maybeSingle();
  handleError(error, 'Could not load the profile');
  return data ? toUser(required(data, 'Could not update the profile')) : null;
}

export async function updateProfile(patch: ProfilePatch): Promise<User> {
  const { data, error } = await db()
    .from('profiles')
    .update(patch as never)
    .eq('id', (await db().auth.getUser()).data.user?.id ?? '')
    .select('*')
    .single();
  handleError(error, 'Could not update the profile');
  return toUser(required(data, 'Could not update the profile'));
}

export async function updateUserProfile(userId: string, patch: ProfilePatch): Promise<User> {
  const { data, error } = await db()
    .from('profiles')
    .update(patch as never)
    .eq('id', userId)
    .select('*')
    .single();
  handleError(error, 'Could not update the user');
  return toUser(required(data, 'Could not update the user'));
}

export async function listUsers(): Promise<User[]> {
  const { data, error } = await db().from('profiles').select('*').order('created_at', {
    ascending: false,
  });
  handleError(error, 'Could not load the users');
  return (data ?? []).map(toUser);
}

export async function deleteUser(userId: string): Promise<void> {
  const { error } = await db().from('profiles').delete().eq('id', userId);
  handleError(error, 'Could not delete the user');
}
