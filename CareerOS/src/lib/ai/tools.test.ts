import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/supabase/database.types';
import { createAgentTools } from './tools';

const APPLICATION_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_ID = '22222222-2222-4222-8222-222222222222';
const TASK_ID = '33333333-3333-4333-8333-333333333333';
const EVENT_ID = '44444444-4444-4444-8444-444444444444';
const GOAL_ID = '55555555-5555-4555-8555-555555555555';
const USER_ID = '66666666-6666-4666-8666-666666666666';

function executeTool<TInput, TResult>(
  tool: unknown,
  input: TInput
): Promise<TResult> {
  const executable = tool as { execute: (input: TInput) => Promise<TResult> };
  return executable.execute(input);
}

describe('createAgentTools', () => {
  it('adds the signed-in user name to application notes', async () => {
    const inserted: Record<string, unknown>[] = [];
    const builder = {
      insert(payload: Record<string, unknown>) {
        inserted.push(payload);
        return this;
      },
      select() {
        return this;
      },
      async single() {
        return { data: { id: 'comment-1', ...inserted[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('comments');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam' });
    const result = await executeTool<{ application_id: string; text: string }, { ok: boolean }>(
      tools.add_application_note,
      { application_id: APPLICATION_ID, text: 'Follow up on Monday' }
    );

    expect(result.ok).toBe(true);
    expect(inserted[0]).toMatchObject({
      entity_type: 'application',
      entity_id: APPLICATION_ID,
      user_name: 'Isam',
      text: 'Follow up on Monday',
    });
  });

  it('updates fields on an existing company', async () => {
    const updates: Record<string, unknown>[] = [];
    const builder = {
      update(payload: Record<string, unknown>) {
        updates.push(payload);
        return this;
      },
      eq() {
        return this;
      },
      select() {
        return this;
      },
      async single() {
        return { data: { id: COMPANY_ID, name: 'Instagram', ...updates[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('companies');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam' });
    const result = await executeTool<
      { company_id: string; website: string; industry: string; notes: string },
      { ok: boolean }
    >(tools.update_company, {
      company_id: COMPANY_ID,
      website: 'https://instagram.com',
      industry: 'Social media',
      notes: 'Meta-owned platform',
    });

    expect(result.ok).toBe(true);
    expect(updates[0]).toMatchObject({
      website: 'https://instagram.com',
      industry: 'Social media',
      notes: 'Meta-owned platform',
    });
  });

  it('updates the full editable task fields', async () => {
    const updates: Record<string, unknown>[] = [];
    const builder = {
      update(payload: Record<string, unknown>) {
        updates.push(payload);
        return this;
      },
      eq() {
        return this;
      },
      select() {
        return this;
      },
      async single() {
        return { data: { id: TASK_ID, title: 'Prepare portfolio', ...updates[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('tasks');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam' });
    const result = await executeTool<
      {
        task_id: string;
        title: string;
        type: string;
        project_id: string;
        due_date: null;
      },
      { ok: boolean }
    >(tools.update_task, {
      task_id: TASK_ID,
      title: 'Prepare portfolio',
      type: 'PREPARATION',
      project_id: '77777777-7777-4777-8777-777777777777',
      due_date: null,
    });

    expect(result.ok).toBe(true);
    expect(updates[0]).toMatchObject({
      title: 'Prepare portfolio',
      type: 'PREPARATION',
      project_id: '77777777-7777-4777-8777-777777777777',
      due_date: null,
    });
  });

  it('updates an event with the remaining editable fields', async () => {
    const updates: Record<string, unknown>[] = [];
    const builder = {
      update(payload: Record<string, unknown>) {
        updates.push(payload);
        return this;
      },
      eq() {
        return this;
      },
      select() {
        return this;
      },
      async single() {
        return { data: { id: EVENT_ID, title: 'Interview', ...updates[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('events');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam' });
    const result = await executeTool<
      {
        event_id: string;
        title: string;
        duration_minutes: number;
        priority: string;
        preparation_notes: string;
      },
      { ok: boolean }
    >(tools.update_event, {
      event_id: EVENT_ID,
      title: 'Interview',
      duration_minutes: 45,
      priority: 'HIGH',
      preparation_notes: 'Review the job description',
    });

    expect(result.ok).toBe(true);
    expect(updates[0]).toMatchObject({
      title: 'Interview',
      duration_minutes: 45,
      priority: 'HIGH',
      preparation_notes: 'Review the job description',
    });
  });

  it('adds a goal note', async () => {
    const inserted: Record<string, unknown>[] = [];
    const builder = {
      insert(payload: Record<string, unknown>) {
        inserted.push(payload);
        return this;
      },
      select() {
        return this;
      },
      async single() {
        return { data: { id: 'note-1', ...inserted[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('goal_notes');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam' });
    const result = await executeTool<
      { goal_id: string; text: string },
      { ok: boolean }
    >(tools.add_goal_note, { goal_id: GOAL_ID, text: 'Reached 5 applications' });

    expect(result.ok).toBe(true);
    expect(inserted[0]).toMatchObject({
      goal_id: GOAL_ID,
      text: 'Reached 5 applications',
    });
  });

  it('creates a custom field when it does not exist', async () => {
    const inserted: Record<string, unknown>[] = [];
    const builder = {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      async maybeSingle() {
        return { data: null, error: null };
      },
      insert(payload: Record<string, unknown>) {
        inserted.push(payload);
        return this;
      },
      async single() {
        return { data: { id: 'field-1', ...inserted[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('custom_fields');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam' });
    const result = await executeTool<
      {
        entity_type: string;
        entity_id: string;
        key: string;
        value: string;
        section: string;
      },
      { ok: boolean }
    >(tools.set_custom_field, {
      entity_type: 'company',
      entity_id: COMPANY_ID,
      key: 'Priority',
      value: 'High',
      section: 'Pipeline',
    });

    expect(result.ok).toBe(true);
    expect(inserted[0]).toMatchObject({
      entity_type: 'company',
      entity_id: COMPANY_ID,
      key: 'Priority',
      value: 'High',
      section: 'Pipeline',
    });
  });

  it('reads only the signed-in user profile', async () => {
    const filters: Array<[string, unknown]> = [];
    const builder = {
      select() {
        return this;
      },
      eq(column: string, value: unknown) {
        filters.push([column, value]);
        return this;
      },
      async maybeSingle() {
        return {
          data: {
            id: USER_ID,
            name: 'Isam',
            email: 'isam@example.com',
            role: 'ADMIN',
            timezone: 'Africa/Casablanca',
            notify_application_updates: true,
            notify_goal_alerts: true,
          },
          error: null,
        };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('profiles');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam', userId: USER_ID });
    const result = await executeTool<
      Record<string, never>,
      { ok: boolean; profile: { role: string; name: string } }
    >(tools.get_profile, {});

    expect(result.ok).toBe(true);
    expect(result.profile).toMatchObject({ role: 'ADMIN', name: 'Isam' });
    expect(filters).toContainEqual(['id', USER_ID]);
  });

  it('updates the profile only for the signed-in user', async () => {
    const updates: Record<string, unknown>[] = [];
    const filters: Array<[string, unknown]> = [];
    const builder = {
      update(payload: Record<string, unknown>) {
        updates.push(payload);
        return this;
      },
      eq(column: string, value: unknown) {
        filters.push([column, value]);
        return this;
      },
      select() {
        return this;
      },
      async single() {
        return { data: { id: USER_ID, ...updates[0] }, error: null };
      },
    };

    const supabase = {
      from(table: string) {
        expect(table).toBe('profiles');
        return builder;
      },
    } as unknown as SupabaseClient<Database>;

    const tools = createAgentTools(supabase, { userName: 'Isam', userId: USER_ID });
    const result = await executeTool<
      { bio: string; notify_goal_alerts: boolean },
      { ok: boolean }
    >(tools.update_profile, {
      bio: 'Backend developer',
      notify_goal_alerts: false,
    });

    expect(result.ok).toBe(true);
    expect(filters).toContainEqual(['id', USER_ID]);
    expect(updates[0]).toMatchObject({
      bio: 'Backend developer',
      notify_goal_alerts: false,
    });
  });

  it('exposes the editing tools and keeps delete tools out', () => {
    const supabase = {} as SupabaseClient<Database>;
    const tools = createAgentTools(supabase, { userName: 'Isam' });

    expect(tools).toHaveProperty('create_application');
    expect(tools).toHaveProperty('update_application');
    expect(tools).toHaveProperty('add_application_contact');
    expect(tools).toHaveProperty('update_application_contact');
    expect(tools).toHaveProperty('create_goal');
    expect(tools).toHaveProperty('update_goal');
    expect(tools).toHaveProperty('add_goal_note');
    expect(tools).toHaveProperty('create_company');
    expect(tools).toHaveProperty('update_company');
    expect(tools).toHaveProperty('get_company');
    expect(tools).toHaveProperty('add_company_contact');
    expect(tools).toHaveProperty('update_company_contact');
    expect(tools).toHaveProperty('create_task');
    expect(tools).toHaveProperty('update_task');
    expect(tools).toHaveProperty('create_project');
    expect(tools).toHaveProperty('update_project');
    expect(tools).toHaveProperty('create_event');
    expect(tools).toHaveProperty('update_event');
    expect(tools).toHaveProperty('set_custom_field');
    expect(tools).toHaveProperty('update_cv');
    expect(tools).toHaveProperty('get_profile');
    expect(tools).toHaveProperty('update_profile');
    expect(tools).toHaveProperty('mark_notification_read');
    expect(tools).toHaveProperty('list_cvs');
    expect(tools).not.toHaveProperty('delete_application');
    expect(tools).not.toHaveProperty('delete_company');
    expect(tools).not.toHaveProperty('delete_task');
    expect(tools).not.toHaveProperty('delete_event');
    expect(tools).not.toHaveProperty('delete_goal');
  });
});
