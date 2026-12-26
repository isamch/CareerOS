export enum Role {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export enum ApplicationStatus {
  APPLIED = 'APPLIED',
  INTERVIEW = 'INTERVIEW',
  OFFER = 'OFFER',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export enum TaskType {
  LEARNING = 'LEARNING',
  APPLYING = 'APPLYING',
  PREPARATION = 'PREPARATION',
  NETWORKING = 'NETWORKING',
  OTHER = 'OTHER',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum EventType {
  INTERVIEW = 'INTERVIEW',
  TASK = 'TASK',
  REMINDER = 'REMINDER',
  DEADLINE = 'DEADLINE',
}

export enum EventPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum GoalStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum NotificationType {
  REMINDER = 'REMINDER',
  INSIGHT = 'INSIGHT',
  GOAL = 'GOAL',
  MOTIVATION = 'MOTIVATION',
  SYSTEM = 'SYSTEM',
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  career_field?: string;
  bio?: string;
  avatar?: string;
  timezone: string;
  notify_application_updates: boolean;
  notify_goal_alerts: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomField {
  id: string;
  key: string;
  value: string;
  section?: string;
}

export interface Comment {
  id: string;
  user_id: string;
  user_name: string;
  text: string;
  created_at: string;
}

export interface Employee {
  id: string;
  company_id: string;
  name: string;
  role: string;
  email?: string;
  linkedin?: string;
  methods?: ContactMethod[];
  notes?: string;
}

export interface Company {
  id: string;
  user_id: string;
  name: string;
  website?: string;
  linkedin?: string;
  email?: string;
  phone?: string;
  hr_email?: string;
  industry?: string;
  size?: string;
  location?: string;
  description?: string;
  notes?: string;
  custom_fields?: CustomField[];
  employees?: Employee[];
  comments?: Comment[];
  created_at: string;
  updated_at: string;
}

export interface CV {
  id: string;
  user_id: string;
  name: string;
  file_path: string;
  file_size?: number | null;
  mime_type?: string | null;
  category?: string;
  experience_level?: string;
  target_roles?: string;
  notes?: string;
  created_at: string;
}

export interface ContactMethod {
  id: string;
  type: string;
  value: string;
}

export interface ApplicationContact {
  id: string;
  name: string;
  role?: string;
  methods: ContactMethod[];
  date_contacted?: string;
}

export interface Application {
  id: string;
  user_id: string;
  company_id: string;
  cv_id?: string;
  position: string;
  status: ApplicationStatus;
  work_model?: string;
  salary_range?: string;
  source?: string;
  job_description?: string;
  notes?: string;
  applied_at: string;
  updated_at: string;
  company?: Company;
  custom_fields?: CustomField[];
  comments?: Comment[];
  contacts?: ApplicationContact[];
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  project_id?: string;
  title: string;
  description?: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  due_date?: string;
  custom_fields?: CustomField[];
  comments?: Comment[];
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  user_id: string;
  title: string;
  type: EventType;
  date: string;
  end_date?: string;
  description?: string;
  location?: string;
  meeting_url?: string;
  duration_minutes?: number;
  priority?: EventPriority;
  preparation_notes?: string;
  organizer?: string;
  application_id?: string;
  task_id?: string;
  created_at: string;
}


export interface GoalNote {
  id: string;
  text: string;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  target_value: number;
  current_value: number;
  deadline?: string;
  status: GoalStatus;
  linked_to?: string;
  notes?: GoalNote[];
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
export interface AgentConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AgentMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  parts: unknown[];
  created_at: string;
}
