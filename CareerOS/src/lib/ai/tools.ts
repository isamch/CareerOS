import { tool } from 'ai';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

type Client = SupabaseClient<Database>;

const APPLICATION_STATUSES = ['APPLIED', 'INTERVIEW', 'OFFER', 'ACCEPTED', 'REJECTED'] as const;
const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
const EVENT_TYPES = ['INTERVIEW', 'TASK', 'REMINDER', 'DEADLINE'] as const;
const GOAL_STATUSES = ['ACTIVE', 'COMPLETED', 'FAILED'] as const;

const isoDate = z
  .string()
  .describe('ISO 8601 date/time, for example 2026-03-14T10:00:00Z.');

function fail(message: string) {
  return { ok: false as const, error: message };
}

export function createAgentTools(supabase: Client) {
  return {
    get_overview: tool({
      description:
        'Get a snapshot of the user job search: counts of applications by status, open tasks, upcoming events, companies, active goals and unread notifications.',
      inputSchema: z.object({}),
      execute: async () => {
        const [applications, tasks, events, companies, goals, notifications] = await Promise.all([
          supabase.from('applications').select('id, status, applied_at'),
          supabase.from('tasks').select('id, status, due_date'),
          supabase.from('events').select('id, title, type, date').gte('date', new Date().toISOString()),
          supabase.from('companies').select('id'),
          supabase.from('goals').select('id, title, current_value, target_value, status'),
          supabase.from('notifications').select('id, is_read'),
        ]);

        const firstError =
          applications.error ?? tasks.error ?? events.error ?? companies.error ?? goals.error ?? notifications.error;
        if (firstError) return fail(firstError.message);

        const byStatus: Record<string, number> = {};
        for (const row of applications.data ?? []) {
          byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
        }

        const upcoming = [...(events.data ?? [])]
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(0, 5);

        return {
          ok: true as const,
          applications: {
            total: applications.data?.length ?? 0,
            by_status: byStatus,
          },
          tasks: {
            total: tasks.data?.length ?? 0,
            open: (tasks.data ?? []).filter((task) => task.status !== 'DONE').length,
          },
          upcoming_events: upcoming,
          companies: companies.data?.length ?? 0,
          goals: (goals.data ?? []).map((goal) => ({
            title: goal.title,
            progress: `${goal.current_value}/${goal.target_value}`,
            status: goal.status,
          })),
          unread_notifications: (notifications.data ?? []).filter((n) => !n.is_read).length,
        };
      },
    }),

    search_applications: tool({
      description:
        'Search the user applications. Filter by status, by company name or by a keyword in the position, and limit the number of results.',
      inputSchema: z.object({
        status: z.enum(APPLICATION_STATUSES).optional(),
        company: z.string().optional().describe('Company name (case-insensitive, partial match).'),
        keyword: z.string().optional().describe('Keyword to match against the position.'),
        limit: z.number().int().min(1).max(50).default(10),
      }),
      execute: async ({ status, company, keyword, limit }) => {
        let query = supabase
          .from('applications')
          .select('id, position, status, company_id, applied_at, work_model, salary_range, source, job_description, notes')
          .order('applied_at', { ascending: false })
          .limit(limit);

        if (status) query = query.eq('status', status);
        if (keyword) query = query.ilike('position', `%${keyword}%`);

        const { data, error } = await query;
        if (error) return fail(error.message);

        const companyIds = [...new Set((data ?? []).map((row) => row.company_id).filter((id): id is string => Boolean(id)))];
        const { data: companies, error: companyError } = companyIds.length
          ? await supabase.from('companies').select('id, name, industry, location, website').in('id', companyIds)
          : { data: [], error: null };
        if (companyError) return fail(companyError.message);

        const byId = new Map((companies ?? []).map((row) => [row.id, row]));
        const rows = (data ?? [])
          .map((row) => ({ ...row, company: row.company_id ? byId.get(row.company_id) ?? null : null }))
          .filter((row) => !company || row.company?.name?.toLowerCase().includes(company.toLowerCase()));

        return { ok: true as const, count: rows.length, applications: rows };
      },
    }),

    get_application: tool({
      description:
        'Get the full details of one application by id, including company, contacts, comments and linked events.',
      inputSchema: z.object({ application_id: z.string().uuid() }),
      execute: async ({ application_id }) => {
        const { data: application, error } = await supabase
          .from('applications')
          .select('*')
          .eq('id', application_id)
          .maybeSingle();
        if (error) return fail(error.message);
        if (!application) return fail('Application not found.');

        const [company, contacts, comments, events] = await Promise.all([
          application.company_id
            ? supabase.from('companies').select('*').eq('id', application.company_id).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
          supabase.from('application_contacts').select('*').eq('application_id', application_id),
          supabase
            .from('comments')
            .select('*')
            .eq('entity_type', 'application')
            .eq('entity_id', application_id)
            .order('created_at', { ascending: false }),
          supabase.from('events').select('*').eq('application_id', application_id).order('date'),
        ]);

        const relatedError = company.error ?? contacts.error ?? comments.error ?? events.error;
        if (relatedError) return fail(relatedError.message);

        return {
          ok: true as const,
          application,
          company: company.data ?? null,
          contacts: contacts.data ?? [],
          comments: comments.data ?? [],
          events: events.data ?? [],
        };
      },
    }),

    update_application_status: tool({
      description: 'Change the status of an application.',
      inputSchema: z.object({
        application_id: z.string().uuid(),
        status: z.enum(APPLICATION_STATUSES),
      }),
      execute: async ({ application_id, status }) => {
        const { data, error } = await supabase
          .from('applications')
          .update({ status })
          .eq('id', application_id)
          .select('id, position, status')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, application: data };
      },
    }),

    add_application_note: tool({
      description: 'Add a comment/note to an application.',
      inputSchema: z.object({
        application_id: z.string().uuid(),
        text: z.string().min(1),
      }),
      execute: async ({ application_id, text }) => {
        const { data, error } = await supabase
          .from('comments')
          .insert({ entity_type: 'application', entity_id: application_id, text } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, comment: data };
      },
    }),

    list_tasks: tool({
      description: 'List the user tasks, optionally filtered by status.',
      inputSchema: z.object({
        status: z.enum(TASK_STATUSES).optional(),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      execute: async ({ status, limit }) => {
        let query = supabase
          .from('tasks')
          .select('id, title, description, type, status, priority, progress, due_date, project_id')
          .order('due_date', { ascending: true, nullsFirst: false })
          .limit(limit);
        if (status) query = query.eq('status', status);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return { ok: true as const, count: data?.length ?? 0, tasks: data ?? [] };
      },
    }),

    create_task: tool({
      description: 'Create a new task for the user.',
      inputSchema: z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        status: z.enum(TASK_STATUSES).default('TODO'),
        priority: z.enum(TASK_PRIORITIES).default('MEDIUM'),
        due_date: isoDate.optional(),
      }),
      execute: async ({ title, description, status, priority, due_date }) => {
        const { data, error } = await supabase
          .from('tasks')
          .insert({
            title,
            description: description ?? null,
            status,
            priority,
            due_date: due_date ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, task: data };
      },
    }),

    update_task: tool({
      description: 'Update a task status, priority or progress.',
      inputSchema: z.object({
        task_id: z.string().uuid(),
        status: z.enum(TASK_STATUSES).optional(),
        priority: z.enum(TASK_PRIORITIES).optional(),
        progress: z.number().int().min(0).max(100).optional(),
      }),
      execute: async ({ task_id, ...patch }) => {
        const updates = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined));
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');
        if (updates.status === 'DONE' && updates.progress === undefined) updates.progress = 100;

        const { data, error } = await supabase
          .from('tasks')
          .update(updates as never)
          .eq('id', task_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, task: data };
      },
    }),

    list_events: tool({
      description: 'List upcoming events, optionally between two dates.',
      inputSchema: z.object({
        from: isoDate.optional(),
        to: isoDate.optional(),
        type: z.enum(EVENT_TYPES).optional(),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      execute: async ({ from, to, type, limit }) => {
        let query = supabase
          .from('events')
          .select('id, title, type, date, end_date, location, meeting_url, description, priority, application_id, task_id')
          .order('date', { ascending: true })
          .limit(limit);
        query = query.gte('date', from ?? new Date().toISOString());
        if (to) query = query.lte('date', to);
        if (type) query = query.eq('type', type);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return { ok: true as const, count: data?.length ?? 0, events: data ?? [] };
      },
    }),

    create_event: tool({
      description: 'Create a calendar event such as an interview, deadline or reminder.',
      inputSchema: z.object({
        title: z.string().min(1),
        date: isoDate,
        type: z.enum(EVENT_TYPES).default('REMINDER'),
        end_date: isoDate.optional(),
        location: z.string().optional(),
        meeting_url: z.string().optional(),
        description: z.string().optional(),
      }),
      execute: async ({ title, date, type, end_date, location, meeting_url, description }) => {
        const { data, error } = await supabase
          .from('events')
          .insert({
            title,
            date,
            type,
            end_date: end_date ?? null,
            location: location ?? null,
            meeting_url: meeting_url ?? null,
            description: description ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, event: data };
      },
    }),

    list_goals: tool({
      description: 'List the user goals with progress and recent notes.',
      inputSchema: z.object({
        status: z.enum(GOAL_STATUSES).optional(),
      }),
      execute: async ({ status }) => {
        let query = supabase
          .from('goals')
          .select('id, title, target_value, current_value, status, linked_to, deadline')
          .order('created_at', { ascending: false });
        if (status) query = query.eq('status', status);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return { ok: true as const, count: data?.length ?? 0, goals: data ?? [] };
      },
    }),

    update_goal_progress: tool({
      description: 'Set the current value of a goal. The goal is automatically marked COMPLETED when it reaches its target.',
      inputSchema: z.object({
        goal_id: z.string().uuid(),
        current_value: z.number().int().min(0),
      }),
      execute: async ({ goal_id, current_value }) => {
        const { data: goal, error: readError } = await supabase
          .from('goals')
          .select('id, title, target_value, current_value, status')
          .eq('id', goal_id)
          .maybeSingle();
        if (readError) return fail(readError.message);
        if (!goal) return fail('Goal not found.');

        const status = current_value >= goal.target_value ? 'COMPLETED' : goal.status;
        const { data, error } = await supabase
          .from('goals')
          .update({ current_value, status })
          .eq('id', goal_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, goal: data };
      },
    }),

    list_companies: tool({
      description: 'List the companies the user tracks.',
      inputSchema: z.object({
        keyword: z.string().optional().describe('Partial company name.'),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      execute: async ({ keyword, limit }) => {
        let query = supabase
          .from('companies')
          .select('id, name, industry, location, website, hr_email, notes')
          .order('name')
          .limit(limit);
        if (keyword) query = query.ilike('name', `%${keyword}%`);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return { ok: true as const, count: data?.length ?? 0, companies: data ?? [] };
      },
    }),

    list_notifications: tool({
      description: 'List the most recent notifications and how many are unread.',
      inputSchema: z.object({
        unread_only: z.boolean().default(false),
        limit: z.number().int().min(1).max(50).default(10),
      }),
      execute: async ({ unread_only, limit }) => {
        let query = supabase
          .from('notifications')
          .select('id, title, message, type, is_read, created_at')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (unread_only) query = query.eq('is_read', false);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return { ok: true as const, notifications: data ?? [] };
      },
    }),
  };
}
