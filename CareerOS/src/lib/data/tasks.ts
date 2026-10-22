import { db, handleError, required } from './core';
import { toProject, toTask } from './mappers';
import type { Project, Task } from '@/lib/types';
import type { ProjectRow, TaskRow } from '@/lib/supabase/database.types';

export type TaskInput = Partial<Omit<TaskRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>> &
  Pick<TaskRow, 'title'>;

export type ProjectInput = Partial<Omit<ProjectRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>> &
  Pick<ProjectRow, 'name'>;

export async function listTasks(): Promise<Task[]> {
  const { data, error } = await db().from('tasks').select('*').order('created_at', {
    ascending: false,
  });
  handleError(error, 'Could not load tasks');
  return (data ?? []).map(toTask);
}

export async function getTask(id: string): Promise<Task | null> {
  const { data, error } = await db().from('tasks').select('*').eq('id', id).maybeSingle();
  handleError(error, 'Could not load the task');
  return data ? toTask(required(data, 'Could not create the task')) : null;
}

export async function createTask(input: TaskInput): Promise<Task> {
  const { data, error } = await db().from('tasks').insert(input as never).select('*').single();
  handleError(error, 'Could not create the task');
  return toTask(required(data, 'Could not create the task'));
}

export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<Task> {
  const { data, error } = await db()
    .from('tasks')
    .update(patch as never)
    .eq('id', id)
    .select('*')
    .single();
  handleError(error, 'Could not update the task');
  return toTask(required(data, 'Could not create the task'));
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await db().from('tasks').delete().eq('id', id);
  handleError(error, 'Could not delete the task');
}

export async function listProjects(): Promise<Project[]> {
  const { data, error } = await db().from('projects').select('*').order('created_at', {
    ascending: false,
  });
  handleError(error, 'Could not load projects');
  return (data ?? []).map(toProject);
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const { data, error } = await db()
    .from('projects')
    .insert(input as never)
    .select('*')
    .single();
  handleError(error, 'Could not create the project');
  return toProject(required(data, 'Could not create the project'));
}

export async function updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project> {
  const { data, error } = await db()
    .from('projects')
    .update(patch as never)
    .eq('id', id)
    .select('*')
    .single();
  handleError(error, 'Could not update the project');
  return toProject(required(data, 'Could not create the project'));
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await db().from('projects').delete().eq('id', id);
  handleError(error, 'Could not delete the project');
}
