import { tool } from 'ai';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import { clipText } from './agent-utils';

type Client = SupabaseClient<Database>;
type CompanyRef = { id: string; name: string };

const APPLICATION_STATUSES = ['APPLIED', 'INTERVIEW', 'OFFER', 'ACCEPTED', 'REJECTED'] as const;
const TASK_TYPES = ['LEARNING', 'APPLYING', 'PREPARATION', 'NETWORKING', 'OTHER'] as const;
const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
const EVENT_TYPES = ['INTERVIEW', 'TASK', 'REMINDER', 'DEADLINE'] as const;
const EVENT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
const GOAL_STATUSES = ['ACTIVE', 'COMPLETED', 'FAILED'] as const;
const CUSTOM_FIELD_ENTITY_TYPES = ['company', 'application', 'task'] as const;

const isoDate = z
  .string()
  .describe('ISO 8601 date/time, for example 2026-03-14T10:00:00Z.');

const contactMethod = z.object({
  type: z.string().min(1).describe('For example LinkedIn, Email or Phone.'),
  value: z.string().min(1),
});
const contactMethods = z.array(contactMethod).describe('Ways to reach this contact.');

const companyId = z.string().uuid().describe('Existing company id.');
const companyName = z.string().min(1).describe('Company name. A new company is created if it does not exist.');

function fail(message: string) {
  return { ok: false as const, error: message };
}

export interface AgentToolOptions {
  userName?: string;
  userId?: string;
}

export function createAgentTools(supabase: Client, options: AgentToolOptions = {}) {
  const userName = options.userName?.trim() || 'You';

  async function findOrCreateCompany(input: {
    company_id?: string;
    company_name?: string;
  }): Promise<{ company: CompanyRef } | { error: string }> {
    if (input.company_id) {
      const { data, error } = await supabase
        .from('companies')
        .select('id, name')
        .eq('id', input.company_id)
        .maybeSingle();
      if (error) return { error: error.message };
      if (!data) return { error: 'Company not found.' };
      return { company: data };
    }

    const name = input.company_name?.replace(/\s+/g, ' ').trim();
    if (!name) return { error: 'Provide company_id or company_name.' };

    const { data: matches, error } = await supabase
      .from('companies')
      .select('id, name')
      .ilike('name', `%${name}%`)
      .limit(6);
    if (error) return { error: error.message };

    const exact = (matches ?? []).find(
      (match) => match.name.toLowerCase() === name.toLowerCase()
    );
    if (exact) return { company: exact };

    if ((matches ?? []).length === 1) return { company: matches![0] };
    if ((matches ?? []).length > 1) {
      const names = matches!.map((match) => match.name).join(', ');
      return { error: `Multiple companies match "${name}": ${names}. Use the company id.` };
    }

    const { data: created, error: createError } = await supabase
      .from('companies')
      .insert({ name } as never)
      .select('id, name')
      .single();
    if (createError) return { error: createError.message };
    if (!created) return { error: 'Could not create the company.' };
    return { company: created };
  }

  return {
    get_overview: tool({
      description:
        'Get a snapshot of the user job search: counts of applications by status, open tasks, upcoming events, companies, active goals and unread notifications.',
      inputSchema: z.object({}),
      execute: async () => {
        const [applications, tasks, events, companies, goals, notifications] = await Promise.all([
          supabase.from('applications').select('id, status, applied_at'),
          supabase.from('tasks').select('id, status, due_date'),
          supabase
            .from('events')
            .select('id, title, type, date')
            .gte('date', new Date().toISOString())
            .order('date', { ascending: true })
            .limit(5),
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
          upcoming_events: events.data ?? [],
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
        let companyIds: string[] | null = null;

        if (company) {
          const { data: matchedCompanies, error: companyError } = await supabase
            .from('companies')
            .select('id')
            .ilike('name', `%${company}%`)
            .limit(50);
          if (companyError) return fail(companyError.message);
          companyIds = (matchedCompanies ?? []).map((row) => row.id);
          if (companyIds.length === 0) {
            return { ok: true as const, count: 0, applications: [] };
          }
        }

        let query = supabase
          .from('applications')
          .select('id, position, status, company_id, applied_at, work_model, salary_range, source, notes')
          .order('applied_at', { ascending: false })
          .limit(limit);

        if (status) query = query.eq('status', status);
        if (keyword) query = query.ilike('position', `%${keyword}%`);
        if (companyIds) query = query.in('company_id', companyIds);

        const { data, error } = await query;
        if (error) return fail(error.message);

        const ids = [
          ...new Set(
            (data ?? [])
              .map((row) => row.company_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];
        const { data: companies, error: companyError } = ids.length
          ? await supabase
              .from('companies')
              .select('id, name, industry, location, website')
              .in('id', ids)
          : { data: [], error: null };
        if (companyError) return fail(companyError.message);

        const byId = new Map((companies ?? []).map((row) => [row.id, row]));
        const rows = (data ?? []).map((row) => ({
          ...row,
          notes: clipText(row.notes),
          company: row.company_id ? byId.get(row.company_id) ?? null : null,
        }));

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
          application: {
            ...application,
            job_description: clipText(application.job_description),
            notes: clipText(application.notes),
          },
          company: company.data ?? null,
          contacts: contacts.data ?? [],
          comments: (comments.data ?? []).map((comment) => ({
            ...comment,
            text: clipText(comment.text) ?? '',
          })),
          events: (events.data ?? []).map((event) => ({
            ...event,
            description: clipText(event.description),
            preparation_notes: clipText(event.preparation_notes),
          })),
        };
      },
    }),

    create_application: tool({
      description:
        'Create a job application. Provide an existing company_id or a company_name; a new company is created when the name does not match an existing one.',
      inputSchema: z.object({
        position: z.string().min(1),
        company_id: companyId.optional(),
        company_name: companyName.optional(),
        status: z.enum(APPLICATION_STATUSES).default('APPLIED'),
        work_model: z.string().optional().describe('For example Remote, Hybrid or On-site.'),
        salary_range: z.string().optional(),
        source: z.string().optional().describe('Where the application came from, for example LinkedIn.'),
        job_description: z.string().optional(),
        notes: z.string().optional(),
        cv_id: z.string().uuid().optional().describe('Existing CV id to link.'),
        applied_at: isoDate.optional(),
      }),
      execute: async (input) => {
        const company = await findOrCreateCompany(input);
        if ('error' in company) return fail(company.error);

        const { data, error } = await supabase
          .from('applications')
          .insert({
            company_id: company.company.id,
            position: input.position,
            status: input.status,
            work_model: input.work_model ?? null,
            salary_range: input.salary_range ?? null,
            source: input.source ?? null,
            job_description: input.job_description ?? null,
            notes: input.notes ?? null,
            cv_id: input.cv_id ?? null,
            applied_at: input.applied_at ?? new Date().toISOString(),
          } as never)
          .select('id, position, status, company_id, cv_id, work_model, salary_range, source, applied_at, notes')
          .single();
        if (error) return fail(error.message);
        if (!data) return fail('Could not create the application.');

        return {
          ok: true as const,
          application: { ...data, notes: clipText(data.notes) },
          company: company.company,
        };
      },
    }),

    update_application: tool({
      description:
        'Update application details such as position, status, work model, salary range, source, job description, notes or applied date.',
      inputSchema: z.object({
        application_id: z.string().uuid(),
        position: z.string().min(1).optional(),
        status: z.enum(APPLICATION_STATUSES).optional(),
        company_id: companyId.optional(),
        company_name: companyName.optional(),
        work_model: z.string().nullable().optional(),
        salary_range: z.string().nullable().optional(),
        source: z.string().nullable().optional(),
        job_description: z.string().nullable().optional(),
        notes: z.string().nullable().optional(),
        cv_id: z.string().uuid().nullable().optional().describe('Link an existing CV, or null to unlink it.'),
        applied_at: isoDate.optional(),
      }),
      execute: async ({ application_id, company_id, company_name, cv_id, ...patch }) => {
        let nextCompanyId = company_id;

        if (company_name && !company_id) {
          const company = await findOrCreateCompany({ company_name });
          if ('error' in company) return fail(company.error);
          nextCompanyId = company.company.id;
        }

        const updates = Object.fromEntries(
          Object.entries({
            ...patch,
            ...(nextCompanyId ? { company_id: nextCompanyId } : {}),
            ...(cv_id !== undefined ? { cv_id } : {}),
          }).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('applications')
          .update(updates as never)
          .eq('id', application_id)
          .select('id, position, status, company_id, cv_id, work_model, salary_range, source, applied_at, notes, job_description')
          .single();
        if (error) return fail(error.message);
        if (!data) return fail('Application not found.');

        return {
          ok: true as const,
          application: {
            ...data,
            notes: clipText(data.notes),
            job_description: clipText(data.job_description),
          },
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
          .insert({
            entity_type: 'application',
            entity_id: application_id,
            user_name: userName,
            text,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, comment: data };
      },
    }),

    add_application_contact: tool({
      description: 'Add a contact person to an application.',
      inputSchema: z.object({
        application_id: z.string().uuid(),
        name: z.string().min(1),
        role: z.string().optional().describe('For example Recruiter or Hiring Manager.'),
        methods: contactMethods.default([]),
        date_contacted: isoDate.optional(),
      }),
      execute: async ({ application_id, name, role, methods, date_contacted }) => {
        const { data, error } = await supabase
          .from('application_contacts')
          .insert({
            application_id,
            name,
            role: role ?? null,
            methods: methods as never,
            date_contacted: date_contacted ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, contact: data };
      },
    }),

    update_application_contact: tool({
      description:
        'Update an application contact. Send only the fields that changed. Use null to clear a field.',
      inputSchema: z.object({
        contact_id: z.string().uuid(),
        name: z.string().min(1).optional(),
        role: z.string().nullable().optional(),
        methods: contactMethods.optional(),
        date_contacted: isoDate.nullable().optional(),
      }),
      execute: async ({ contact_id, ...patch }) => {
        const updates = Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('application_contacts')
          .update(updates as never)
          .eq('id', contact_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, contact: data };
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
        return {
          ok: true as const,
          count: data?.length ?? 0,
          tasks: (data ?? []).map((task) => ({
            ...task,
            description: clipText(task.description),
          })),
        };
      },
    }),

    create_task: tool({
      description: 'Create a new task for the user.',
      inputSchema: z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        type: z.enum(TASK_TYPES).default('OTHER'),
        status: z.enum(TASK_STATUSES).default('TODO'),
        priority: z.enum(TASK_PRIORITIES).default('MEDIUM'),
        progress: z.number().int().min(0).max(100).default(0),
        due_date: isoDate.optional(),
        project_id: z.string().uuid().optional().describe('Existing project id. Use list_projects first.'),
      }),
      execute: async ({ title, description, type, status, priority, progress, due_date, project_id }) => {
        const { data, error } = await supabase
          .from('tasks')
          .insert({
            title,
            description: description ?? null,
            type,
            status,
            priority,
            progress,
            due_date: due_date ?? null,
            project_id: project_id ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, task: data };
      },
    }),

    update_task: tool({
      description:
        'Update any editable task field: title, description, type, status, priority, progress, due date or project. Use null to clear description, due date or project.',
      inputSchema: z.object({
        task_id: z.string().uuid(),
        title: z.string().min(1).optional(),
        description: z.string().nullable().optional(),
        type: z.enum(TASK_TYPES).optional(),
        status: z.enum(TASK_STATUSES).optional(),
        priority: z.enum(TASK_PRIORITIES).optional(),
        progress: z.number().int().min(0).max(100).optional(),
        due_date: isoDate.nullable().optional(),
        project_id: z.string().uuid().nullable().optional(),
      }),
      execute: async ({ task_id, ...patch }) => {
        const updates = Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        );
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

    list_projects: tool({
      description: 'List the user task projects so their ids can be used for tasks.',
      inputSchema: z.object({}),
      execute: async () => {
        const { data, error } = await supabase
          .from('projects')
          .select('id, name, description, color')
          .order('created_at', { ascending: false });
        if (error) return fail(error.message);
        return { ok: true as const, count: data?.length ?? 0, projects: data ?? [] };
      },
    }),

    create_project: tool({
      description: 'Create a task project.',
      inputSchema: z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        color: z.string().optional().describe('A hex color such as #6366f1.'),
      }),
      execute: async ({ name, description, color }) => {
        const { data, error } = await supabase
          .from('projects')
          .insert({
            name,
            description: description ?? null,
            ...(color ? { color } : {}),
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, project: data };
      },
    }),

    update_project: tool({
      description: 'Update a project name, description or color.',
      inputSchema: z.object({
        project_id: z.string().uuid(),
        name: z.string().min(1).optional(),
        description: z.string().nullable().optional(),
        color: z.string().optional(),
      }),
      execute: async ({ project_id, ...patch }) => {
        const updates = Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('projects')
          .update(updates as never)
          .eq('id', project_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, project: data };
      },
    }),

    list_events: tool({
      description: 'List upcoming events, optionally between two dates.',
      inputSchema: z.object({
        from: isoDate.optional(),
        to: isoDate.optional(),
        type: z.enum(EVENT_TYPES).optional(),
        include_past: z.boolean().default(false).describe('Set true to include events before today.'),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      execute: async ({ from, to, type, include_past, limit }) => {
        let query = supabase
          .from('events')
          .select('id, title, type, date, end_date, location, meeting_url, description, priority, application_id, task_id')
          .order('date', { ascending: true })
          .limit(limit);
        if (from || !include_past) {
          query = query.gte('date', from ?? new Date().toISOString());
        }
        if (to) query = query.lte('date', to);
        if (type) query = query.eq('type', type);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return {
          ok: true as const,
          count: data?.length ?? 0,
          events: (data ?? []).map((event) => ({
            ...event,
            description: clipText(event.description),
          })),
        };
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
        duration_minutes: z.number().int().min(0).optional(),
        priority: z.enum(EVENT_PRIORITIES).optional(),
        preparation_notes: z.string().optional(),
        organizer: z.string().optional(),
        application_id: z.string().uuid().optional(),
        task_id: z.string().uuid().optional(),
      }),
      execute: async (input) => {
        const { data, error } = await supabase
          .from('events')
          .insert({
            title: input.title,
            date: input.date,
            type: input.type,
            end_date: input.end_date ?? null,
            location: input.location ?? null,
            meeting_url: input.meeting_url ?? null,
            description: input.description ?? null,
            duration_minutes: input.duration_minutes ?? null,
            priority: input.priority ?? null,
            preparation_notes: input.preparation_notes ?? null,
            organizer: input.organizer ?? null,
            application_id: input.application_id ?? null,
            task_id: input.task_id ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, event: data };
      },
    }),

    update_event: tool({
      description:
        'Update any editable event field: title, type, date, end date, location, meeting link, description, duration, priority, preparation notes, organizer, linked application or linked task. Use null to clear a field.',
      inputSchema: z.object({
        event_id: z.string().uuid(),
        title: z.string().min(1).optional(),
        type: z.enum(EVENT_TYPES).optional(),
        date: isoDate.optional(),
        end_date: isoDate.nullable().optional(),
        location: z.string().nullable().optional(),
        meeting_url: z.string().nullable().optional(),
        description: z.string().nullable().optional(),
        duration_minutes: z.number().int().min(0).nullable().optional(),
        priority: z.enum(EVENT_PRIORITIES).nullable().optional(),
        preparation_notes: z.string().nullable().optional(),
        organizer: z.string().nullable().optional(),
        application_id: z.string().uuid().nullable().optional(),
        task_id: z.string().uuid().nullable().optional(),
      }),
      execute: async ({ event_id, ...patch }) => {
        const updates = Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('events')
          .update(updates as never)
          .eq('id', event_id)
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

        const ids = (data ?? []).map((goal) => goal.id);
        const { data: notes, error: notesError } = ids.length
          ? await supabase
              .from('goal_notes')
              .select('id, goal_id, text, created_at')
              .in('goal_id', ids)
              .order('created_at', { ascending: true })
          : { data: [], error: null };
        if (notesError) return fail(notesError.message);

        const notesByGoal = new Map<
          string,
          Array<{ id: string; goal_id: string; text: string; created_at: string }>
        >();
        for (const note of notes ?? []) {
          const list = notesByGoal.get(note.goal_id) ?? [];
          list.push(note);
          notesByGoal.set(note.goal_id, list);
        }

        return {
          ok: true as const,
          count: data?.length ?? 0,
          goals: (data ?? []).map((goal) => ({
            ...goal,
            notes: notesByGoal.get(goal.id) ?? [],
          })),
        };
      },
    }),

    create_goal: tool({
      description: 'Create a new goal with a target value and optional deadline.',
      inputSchema: z.object({
        title: z.string().min(1),
        target_value: z.number().int().min(0).default(0),
        current_value: z.number().int().min(0).default(0),
        deadline: isoDate.optional(),
        linked_to: z.string().optional().describe('What the goal is linked to, for example Applications.'),
      }),
      execute: async ({ title, target_value, current_value, deadline, linked_to }) => {
        const { data, error } = await supabase
          .from('goals')
          .insert({
            title,
            target_value,
            current_value,
            deadline: deadline ?? null,
            linked_to: linked_to ?? null,
            status: current_value >= target_value && target_value > 0 ? 'COMPLETED' : 'ACTIVE',
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, goal: data };
      },
    }),

    update_goal: tool({
      description:
        'Update a goal title, target, current value, deadline, linked entity or status. The goal is marked COMPLETED when current_value reaches target_value.',
      inputSchema: z.object({
        goal_id: z.string().uuid(),
        title: z.string().min(1).optional(),
        target_value: z.number().int().min(0).optional(),
        current_value: z.number().int().min(0).optional(),
        deadline: isoDate.nullable().optional(),
        linked_to: z.string().nullable().optional(),
        status: z.enum(GOAL_STATUSES).optional(),
      }),
      execute: async ({ goal_id, ...patch }) => {
        const { data: goal, error: readError } = await supabase
          .from('goals')
          .select('id, target_value, current_value, status, title')
          .eq('id', goal_id)
          .maybeSingle();
        if (readError) return fail(readError.message);
        if (!goal) return fail('Goal not found.');

        const targetsChanged = patch.target_value !== undefined || patch.current_value !== undefined;
        const effectiveTarget = patch.target_value ?? goal.target_value;
        const effectiveCurrent = patch.current_value ?? goal.current_value;
        const automaticStatus: (typeof GOAL_STATUSES)[number] =
          effectiveTarget > 0 && effectiveCurrent >= effectiveTarget
            ? 'COMPLETED'
            : goal.status === 'COMPLETED' && targetsChanged
              ? 'ACTIVE'
              : goal.status;

        const updates = Object.fromEntries(
          Object.entries({
            ...patch,
            ...(targetsChanged && patch.status === undefined ? { status: automaticStatus } : {}),
          }).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('goals')
          .update(updates as never)
          .eq('id', goal_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, goal: data };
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

        const status =
          goal.target_value > 0 && current_value >= goal.target_value
            ? 'COMPLETED'
            : goal.status === 'COMPLETED'
              ? 'ACTIVE'
              : goal.status;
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

    add_goal_note: tool({
      description: 'Add a progress note to a goal.',
      inputSchema: z.object({
        goal_id: z.string().uuid(),
        text: z.string().min(1),
      }),
      execute: async ({ goal_id, text }) => {
        const { data, error } = await supabase
          .from('goal_notes')
          .insert({ goal_id, text } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, note: data };
      },
    }),

    list_companies: tool({
      description: 'List the companies the user tracks with their saved details.',
      inputSchema: z.object({
        keyword: z.string().optional().describe('Partial company name.'),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      execute: async ({ keyword, limit }) => {
        let query = supabase
          .from('companies')
          .select('id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes')
          .order('name')
          .limit(limit);
        if (keyword) query = query.ilike('name', `%${keyword}%`);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return {
          ok: true as const,
          count: data?.length ?? 0,
          companies: (data ?? []).map((company) => ({
            ...company,
            description: clipText(company.description),
            notes: clipText(company.notes),
          })),
        };
      },
    }),

    get_company: tool({
      description:
        'Get one company with its contacts, comments and custom fields. Use this before updating a company contact so you have the contact id.',
      inputSchema: z.object({ company_id: z.string().uuid() }),
      execute: async ({ company_id }) => {
        const { data: company, error } = await supabase
          .from('companies')
          .select('*')
          .eq('id', company_id)
          .maybeSingle();
        if (error) return fail(error.message);
        if (!company) return fail('Company not found.');

        const [employees, comments, customFields] = await Promise.all([
          supabase
            .from('company_employees')
            .select('*')
            .eq('company_id', company_id)
            .order('created_at', { ascending: true }),
          supabase
            .from('comments')
            .select('*')
            .eq('entity_type', 'company')
            .eq('entity_id', company_id)
            .order('created_at', { ascending: false }),
          supabase
            .from('custom_fields')
            .select('*')
            .eq('entity_type', 'company')
            .eq('entity_id', company_id)
            .order('created_at', { ascending: true }),
        ]);

        const relatedError = employees.error ?? comments.error ?? customFields.error;
        if (relatedError) return fail(relatedError.message);

        return {
          ok: true as const,
          company: {
            ...company,
            description: clipText(company.description),
            notes: clipText(company.notes),
          },
          contacts: employees.data ?? [],
          comments: (comments.data ?? []).map((comment) => ({
            ...comment,
            text: clipText(comment.text) ?? '',
          })),
          custom_fields: customFields.data ?? [],
        };
      },
    }),

    create_company: tool({
      description:
        'Add a company to the tracker. Fails if a company with the same name already exists; use update_company for existing companies.',
      inputSchema: z.object({
        name: z.string().min(1),
        website: z.string().optional(),
        linkedin: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        hr_email: z.string().optional(),
        industry: z.string().optional(),
        size: z.string().optional(),
        location: z.string().optional(),
        description: z.string().optional(),
        notes: z.string().optional(),
      }),
      execute: async ({ name, ...fields }) => {
        const cleanName = name.replace(/\s+/g, ' ').trim();
        const { data: matches, error: readError } = await supabase
          .from('companies')
          .select('id, name')
          .ilike('name', `%${cleanName}%`)
          .limit(6);
        if (readError) return fail(readError.message);

        const exact = (matches ?? []).find(
          (match) => match.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (exact) {
          return fail(
            `A company named "${exact.name}" already exists (id: ${exact.id}). Use update_company to fill in its details.`
          );
        }

        const { data, error } = await supabase
          .from('companies')
          .insert({
            name: cleanName,
            ...Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)),
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, company: data };
      },
    }),

    update_company: tool({
      description:
        'Update an existing company by id. Use this to fill in or fix website, industry, location, HR email, notes and other company details.',
      inputSchema: z.object({
        company_id: z.string().uuid(),
        name: z.string().min(1).optional(),
        website: z.string().nullable().optional(),
        linkedin: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        hr_email: z.string().nullable().optional(),
        industry: z.string().nullable().optional(),
        size: z.string().nullable().optional(),
        location: z.string().nullable().optional(),
        description: z.string().nullable().optional(),
        notes: z.string().nullable().optional(),
      }),
      execute: async ({ company_id, name, ...patch }) => {
        const updates = Object.fromEntries(
          Object.entries({
            ...patch,
            ...(name !== undefined ? { name: name.replace(/\s+/g, ' ').trim() } : {}),
          }).filter(([, value]) => value !== undefined)
        );

        if (Object.keys(updates).length === 0) return fail('Nothing to update.');
        if (updates.name === '') return fail('Company name cannot be empty.');

        const { data, error } = await supabase
          .from('companies')
          .update(updates as never)
          .eq('id', company_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        if (!data) return fail('Company not found.');

        return {
          ok: true as const,
          company: {
            ...data,
            description: clipText(data.description),
            notes: clipText(data.notes),
          },
        };
      },
    }),

    add_company_contact: tool({
      description: 'Add a contact person to a company.',
      inputSchema: z.object({
        company_id: z.string().uuid(),
        name: z.string().min(1),
        role: z.string().optional(),
        email: z.string().optional(),
        linkedin: z.string().optional(),
        methods: contactMethods.default([]),
        notes: z.string().optional(),
      }),
      execute: async ({ company_id, name, role, email, linkedin, methods, notes }) => {
        const { data, error } = await supabase
          .from('company_employees')
          .insert({
            company_id,
            name,
            role: role ?? null,
            email: email ?? null,
            linkedin: linkedin ?? null,
            methods: methods as never,
            notes: notes ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, contact: data };
      },
    }),

    update_company_contact: tool({
      description:
        'Update a company contact. Send only the fields that changed. Use null to clear a field.',
      inputSchema: z.object({
        contact_id: z.string().uuid(),
        name: z.string().min(1).optional(),
        role: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
        linkedin: z.string().nullable().optional(),
        methods: contactMethods.optional(),
        notes: z.string().nullable().optional(),
      }),
      execute: async ({ contact_id, ...patch }) => {
        const updates = Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('company_employees')
          .update(updates as never)
          .eq('id', contact_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, contact: data };
      },
    }),

    set_custom_field: tool({
      description:
        'Create or update one custom field on a company, application or task. This does not delete other custom fields.',
      inputSchema: z.object({
        entity_type: z.enum(CUSTOM_FIELD_ENTITY_TYPES),
        entity_id: z.string().uuid(),
        key: z.string().min(1),
        value: z.string(),
        section: z.string().nullable().optional(),
      }),
      execute: async ({ entity_type, entity_id, key, value, section }) => {
        const { data: existing, error: readError } = await supabase
          .from('custom_fields')
          .select('id')
          .eq('entity_type', entity_type)
          .eq('entity_id', entity_id)
          .eq('key', key)
          .maybeSingle();
        if (readError) return fail(readError.message);

        if (existing) {
          const { data, error } = await supabase
            .from('custom_fields')
            .update({
              value,
              ...(section !== undefined ? { section } : {}),
            } as never)
            .eq('id', existing.id)
            .select('*')
            .single();
          if (error) return fail(error.message);
          return { ok: true as const, custom_field: data };
        }

        const { data, error } = await supabase
          .from('custom_fields')
          .insert({
            entity_type,
            entity_id,
            key,
            value,
            section: section ?? null,
          } as never)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, custom_field: data };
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
        return {
          ok: true as const,
          notifications: (data ?? []).map((notification) => ({
            ...notification,
            message: clipText(notification.message),
          })),
        };
      },
    }),

    mark_notification_read: tool({
      description: 'Mark one notification as read, or mark all notifications as read.',
      inputSchema: z.object({
        notification_id: z.string().uuid().optional(),
        all: z.boolean().default(false),
      }),
      execute: async ({ notification_id, all }) => {
        if (!all && !notification_id) return fail('Provide notification_id or set all to true.');

        let query = supabase.from('notifications').update({ is_read: true }).select('id');
        query = all ? query.eq('is_read', false) : query.eq('id', notification_id!);

        const { data, error } = await query;
        if (error) return fail(error.message);
        return { ok: true as const, updated: data?.length ?? 0 };
      },
    }),

    list_cvs: tool({
      description: 'List the CV files the user uploaded.',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(50).default(20),
      }),
      execute: async ({ limit }) => {
        const { data, error } = await supabase
          .from('cvs')
          .select('id, name, file_size, mime_type, created_at')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) return fail(error.message);
        return { ok: true as const, count: data?.length ?? 0, cvs: data ?? [] };
      },
    }),

    update_cv: tool({
      description: 'Rename an uploaded CV. The file itself cannot be replaced from chat.',
      inputSchema: z.object({
        cv_id: z.string().uuid(),
        name: z.string().min(1),
      }),
      execute: async ({ cv_id, name }) => {
        const { data, error } = await supabase
          .from('cvs')
          .update({ name } as never)
          .eq('id', cv_id)
          .select('*')
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, cv: data };
      },
    }),

    get_profile: tool({
      description:
        'Get the signed-in user profile: name, email, role, career field, bio, timezone and notification preferences. Use this for questions about the user themselves or whether they are an admin. Never use it to look up another user.',
      inputSchema: z.object({}),
      execute: async () => {
        const userId = options.userId;
        if (!userId) return fail('The signed-in user could not be identified.');

        const { data, error } = await supabase
          .from('profiles')
          .select(
            'id, name, email, role, career_field, bio, avatar, timezone, notify_application_updates, notify_goal_alerts'
          )
          .eq('id', userId)
          .maybeSingle();
        if (error) return fail(error.message);
        if (!data) return fail('Profile not found.');
        return { ok: true as const, profile: data };
      },
    }),

    update_profile: tool({
      description:
        'Update the signed-in user profile fields. Never change email, password or role.',
      inputSchema: z.object({
        name: z.string().min(1).optional(),
        career_field: z.string().nullable().optional(),
        bio: z.string().nullable().optional(),
        timezone: z.string().optional().describe('IANA timezone such as Africa/Casablanca.'),
        notify_application_updates: z.boolean().optional(),
        notify_goal_alerts: z.boolean().optional(),
      }),
      execute: async (patch) => {
        const userId = options.userId;
        if (!userId) return fail('The signed-in user could not be identified.');

        const updates = Object.fromEntries(
          Object.entries(patch).filter(([, value]) => value !== undefined)
        );
        if (Object.keys(updates).length === 0) return fail('Nothing to update.');

        const { data, error } = await supabase
          .from('profiles')
          .update(updates as never)
          .eq('id', userId)
          .select(
            'id, name, email, role, career_field, bio, avatar, timezone, notify_application_updates, notify_goal_alerts'
          )
          .single();
        if (error) return fail(error.message);
        return { ok: true as const, profile: data };
      },
    }),
  };
}
