import { db, getCurrentUserId, handleError, required } from './core';
import { toProject, toTask } from './mappers';
import type { Project, Task } from '@/lib/types';
import type { ProjectRow, TaskRow } from '@/lib/supabase/database.types';

export type TaskInput = Partial<Omit<TaskRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>> &
  Pick<TaskRow, 'title'>;

export type ProjectInput = Partial<Omit<ProjectRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>> &
  Pick<ProjectRow, 'name'>;

export async function listTasks(): Promise<Task[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('tasks').select('*').eq('user_id', userId).order('created_at', {
    ascending: false,
  });
  handleError(error, 'Could not load tasks');
  return (data ?? []).map(toTask);
}

export async function getTask(id: string): Promise<Task | null> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('tasks')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  handleError(error, 'Could not load the task');
  return data ? toTask(required(data, 'Could not create the task')) : null;
}

export async function createTask(input: TaskInput): Promise<Task> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('tasks').insert({ ...input, user_id: userId } as never).select('*').single();
  handleError(error, 'Could not create the task');
  return toTask(required(data, 'Could not create the task'));
}

export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<Task> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('tasks')
    .update(patch as never)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();
  handleError(error, 'Could not update the task');
  return toTask(required(data, 'Could not create the task'));
}

export async function deleteTask(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('tasks').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the task');
}

export async function listProjects(): Promise<Project[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('projects').select('*').eq('user_id', userId).order('created_at', {
    ascending: false,
  });
  handleError(error, 'Could not load projects');
  return (data ?? []).map(toProject);
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('projects')
    .insert({ ...input, user_id: userId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not create the project');
  return toProject(required(data, 'Could not create the project'));
}

export async function updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('projects')
    .update(patch as never)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();
  handleError(error, 'Could not update the project');
  return toProject(required(data, 'Could not create the project'));
}

export async function deleteProject(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('projects').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the project');
}
