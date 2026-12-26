import type {
  ApplicationContactRow,
  ApplicationRow,
  CommentRow,
  CompanyEmployeeRow,
  CompanyRow,
  CustomFieldRow,
  CvRow,
  EventRow,
  GoalNoteRow,
  GoalRow,
  NotificationRow,
  ProjectRow,
  TaskRow,
} from '@/lib/supabase/database.types';
import {
  ApplicationStatus,
  EventPriority,
  EventType,
  GoalStatus,
  NotificationType,
  TaskPriority,
  TaskStatus,
  TaskType,
  type Application,
  type ApplicationContact,
  type ContactMethod,
  type Comment,
  type Company,
  type CV,
  type CustomField,
  type Employee,
  type Event,
  type Goal,
  type GoalNote,
  type Notification,
  type Project,
  type Task,
} from '@/lib/types';

export function toCompany(row: CompanyRow): Company {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    website: row.website ?? undefined,
    linkedin: row.linkedin ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    hr_email: row.hr_email ?? undefined,
    industry: row.industry ?? undefined,
    size: row.size ?? undefined,
    location: row.location ?? undefined,
    description: row.description ?? undefined,
    notes: row.notes ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toEmployee(row: CompanyEmployeeRow): Employee {
  return {
    id: row.id,
    company_id: row.company_id,
    name: row.name,
    role: row.role ?? '',
    email: row.email ?? undefined,
    linkedin: row.linkedin ?? undefined,
    methods: (row.methods as ContactMethod[] | null) ?? [],
    notes: row.notes ?? undefined,
  };
}

export function toCustomField(row: CustomFieldRow): CustomField {
  return {
    id: row.id,
    key: row.key,
    value: row.value,
    section: row.section ?? undefined,
  };
}

export function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    user_id: row.user_id,
    user_name: row.user_name,
    text: row.text,
    created_at: row.created_at,
  };
}

export function toCv(row: CvRow): CV {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    file_path: row.file_path,
    file_size: row.file_size,
    mime_type: row.mime_type,
    category: row.category ?? undefined,
    experience_level: row.experience_level ?? undefined,
    target_roles: row.target_roles ?? undefined,
    notes: row.notes ?? undefined,
    created_at: row.created_at,
  };
}

export function toApplication(
  row: ApplicationRow,
  company?: Company,
  customFields?: CustomField[]
): Application {
  return {
    id: row.id,
    user_id: row.user_id,
    company_id: row.company_id ?? '',
    cv_id: row.cv_id ?? undefined,
    position: row.position,
    status: row.status as ApplicationStatus,
    work_model: row.work_model ?? undefined,
    salary_range: row.salary_range ?? undefined,
    source: row.source ?? undefined,
    job_description: row.job_description ?? undefined,
    notes: row.notes ?? undefined,
    applied_at: row.applied_at,
    updated_at: row.updated_at,
    company,
    custom_fields: customFields ?? [],
  };
}

export function toContact(row: ApplicationContactRow): ApplicationContact {
  return {
    id: row.id,
    name: row.name,
    role: row.role ?? undefined,
    methods: (row.methods as ContactMethod[] | null) ?? [],
    date_contacted: row.date_contacted ?? undefined,
  };
}

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    user_id: row.user_id,
    project_id: row.project_id ?? undefined,
    title: row.title,
    description: row.description ?? undefined,
    type: row.type as TaskType,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    progress: row.progress,
    due_date: row.due_date ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    description: row.description ?? undefined,
    color: row.color,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    type: row.type as EventType,
    date: row.date,
    end_date: row.end_date ?? undefined,
    description: row.description ?? undefined,
    location: row.location ?? undefined,
    meeting_url: row.meeting_url ?? undefined,
    duration_minutes: row.duration_minutes ?? undefined,
    priority: (row.priority as EventPriority | null) ?? undefined,
    preparation_notes: row.preparation_notes ?? undefined,
    organizer: row.organizer ?? undefined,
    application_id: row.application_id ?? undefined,
    task_id: row.task_id ?? undefined,
    created_at: row.created_at,
  };
}

export function toGoalNote(row: GoalNoteRow): GoalNote {
  return {
    id: row.id,
    text: row.text,
    created_at: row.created_at,
  };
}

export function toGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    target_value: row.target_value,
    current_value: row.current_value,
    deadline: row.deadline ?? undefined,
    status: row.status as GoalStatus,
    linked_to: row.linked_to ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.type as NotificationType,
    title: row.title,
    message: row.message,
    is_read: row.is_read,
    created_at: row.created_at,
  };
}
