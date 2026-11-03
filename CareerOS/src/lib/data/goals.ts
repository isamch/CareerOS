import { db, getCurrentUserId, handleError, required } from './core';
import { toGoal, toGoalNote } from './mappers';
import type { Goal, GoalNote } from '@/lib/types';
import type { GoalRow } from '@/lib/supabase/database.types';

export type GoalInput = Partial<Omit<GoalRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>> &
  Pick<GoalRow, 'title'>;

export async function listGoals(): Promise<Goal[]> {
  const userId = await getCurrentUserId();
  const [goalsResult, notesResult] = await Promise.all([
    db().from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    db().from('goal_notes').select('*').order('created_at', { ascending: true }),
  ]);
  handleError(goalsResult.error, 'Could not load goals');
  handleError(notesResult.error, 'Could not load the goal notes');

  const notesByGoal = new Map<string, GoalNote[]>();
  for (const row of notesResult.data ?? []) {
    const notes = notesByGoal.get(row.goal_id) ?? [];
    notes.push(toGoalNote(row));
    notesByGoal.set(row.goal_id, notes);
  }

  return (goalsResult.data ?? []).map((row) => ({
    ...toGoal(row),
    notes: notesByGoal.get(row.id) ?? [],
  }));
}

export async function getGoal(id: string): Promise<Goal | null> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('goals')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  handleError(error, 'Could not load the goal');
  return data ? toGoal(required(data, 'Could not create the goal')) : null;
}

export async function createGoal(input: GoalInput): Promise<Goal> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('goals').insert({ ...input, user_id: userId } as never).select('*').single();
  handleError(error, 'Could not create the goal');
  return toGoal(required(data, 'Could not create the goal'));
}

export async function updateGoal(id: string, patch: Partial<GoalInput>): Promise<Goal> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('goals')
    .update(patch as never)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();
  handleError(error, 'Could not update the goal');
  return toGoal(required(data, 'Could not create the goal'));
}

export async function deleteGoal(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('goals').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the goal');
}

export async function listGoalNotes(goalId: string): Promise<GoalNote[]> {
  const { data, error } = await db()
    .from('goal_notes')
    .select('*')
    .eq('goal_id', goalId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the goal notes');
  return (data ?? []).map(toGoalNote);
}

export async function createGoalNote(goalId: string, text: string): Promise<GoalNote> {
  const { data, error } = await db()
    .from('goal_notes')
    .insert({ goal_id: goalId, text } as never)
    .select('*')
    .single();
  handleError(error, 'Could not add the goal note');
  return toGoalNote(required(data, 'Could not add the goal note'));
}

export async function deleteGoalNote(id: string): Promise<void> {
  const { error } = await db().from('goal_notes').delete().eq('id', id);
  handleError(error, 'Could not delete the goal note');
}
