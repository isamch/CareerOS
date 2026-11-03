import { db, getCurrentUserId, handleError, required } from './core';
import { toEvent } from './mappers';
import type { Event } from '@/lib/types';
import type { EventRow } from '@/lib/supabase/database.types';

export type EventInput = Partial<Omit<EventRow, 'id' | 'user_id' | 'created_at'>> &
  Pick<EventRow, 'title' | 'date' | 'type'>;

export async function listEvents(): Promise<Event[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('events').select('*').eq('user_id', userId).order('date', {
    ascending: true,
  });
  handleError(error, 'Could not load events');
  return (data ?? []).map(toEvent);
}

export async function getEvent(id: string): Promise<Event | null> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('events')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  handleError(error, 'Could not load the event');
  return data ? toEvent(required(data, 'Could not create the event')) : null;
}

export async function createEvent(input: EventInput): Promise<Event> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('events').insert({ ...input, user_id: userId } as never).select('*').single();
  handleError(error, 'Could not create the event');
  return toEvent(required(data, 'Could not create the event'));
}

export async function updateEvent(id: string, patch: Partial<EventInput>): Promise<Event> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('events')
    .update(patch as never)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();
  handleError(error, 'Could not update the event');
  return toEvent(required(data, 'Could not create the event'));
}

export async function deleteEvent(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('events').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the event');
}
