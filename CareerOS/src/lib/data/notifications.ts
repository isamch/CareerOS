import { db, getCurrentUserId, handleError, required } from './core';
import { toNotification } from './mappers';
import type { Notification } from '@/lib/types';
import type { NotificationRow } from '@/lib/supabase/database.types';

export type NotificationInput = Partial<
  Omit<NotificationRow, 'id' | 'user_id' | 'created_at'>
> &
  Pick<NotificationRow, 'title' | 'message' | 'type'>;

export async function listNotifications(): Promise<Notification[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  handleError(error, 'Could not load notifications');
  return (data ?? []).map(toNotification);
}

export async function createNotification(input: NotificationInput): Promise<Notification> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('notifications')
    .insert({ ...input, user_id: userId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not create the notification');
  return toNotification(required(data, 'Could not create the notification'));
}

export async function setNotificationRead(id: string, isRead: boolean): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('notifications').update({ is_read: isRead }).eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not update the notification');
}

export async function markAllNotificationsRead(): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  handleError(error, 'Could not update the notifications');
}

export async function deleteNotification(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('notifications').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the notification');
}
