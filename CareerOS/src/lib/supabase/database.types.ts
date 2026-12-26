export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = 'ADMIN' | 'USER';
export type ApplicationStatus = 'APPLIED' | 'INTERVIEW' | 'OFFER' | 'ACCEPTED' | 'REJECTED';
export type TaskType = 'LEARNING' | 'APPLYING' | 'PREPARATION' | 'NETWORKING' | 'OTHER';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type EventType = 'INTERVIEW' | 'TASK' | 'REMINDER' | 'DEADLINE';
export type EventPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'FAILED';
export type NotificationType = 'REMINDER' | 'INSIGHT' | 'GOAL' | 'MOTIVATION' | 'SYSTEM';
export type EntityType = 'company' | 'application' | 'task';

export type ProfileRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  career_field: string | null;
  bio: string | null;
  avatar: string | null;
  timezone: string;
  notify_application_updates: boolean;
  notify_goal_alerts: boolean;
  created_at: string;
  updated_at: string;
};

export type ProjectRow = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  updated_at: string;
};

export type CvRow = {
  id: string;
  user_id: string;
  name: string;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  category: string | null;
  experience_level: string | null;
  target_roles: string | null;
  notes: string | null;
  created_at: string;
};

export type CompanyRow = {
  id: string;
  user_id: string;
  name: string;
  website: string | null;
  linkedin: string | null;
  email: string | null;
  phone: string | null;
  hr_email: string | null;
  industry: string | null;
  size: string | null;
  location: string | null;
  description: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type CompanyEmployeeRow = {
  id: string;
  company_id: string;
  name: string;
  role: string | null;
  email: string | null;
  linkedin: string | null;
  methods: Json;
  notes: string | null;
  created_at: string;
};

export type ApplicationRow = {
  id: string;
  user_id: string;
  company_id: string | null;
  cv_id: string | null;
  position: string;
  status: ApplicationStatus;
  work_model: string | null;
  salary_range: string | null;
  source: string | null;
  job_description: string | null;
  notes: string | null;
  applied_at: string;
  updated_at: string;
};

export type ApplicationContactRow = {
  id: string;
  application_id: string;
  name: string;
  role: string | null;
  methods: Json;
  date_contacted: string | null;
  created_at: string;
};

export type TaskRow = {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  due_date: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type EventRow = {
  id: string;
  user_id: string;
  title: string;
  type: EventType;
  date: string;
  end_date: string | null;
  description: string | null;
  location: string | null;
  meeting_url: string | null;
  duration_minutes: number | null;
  priority: EventPriority | null;
  preparation_notes: string | null;
  organizer: string | null;
  application_id: string | null;
  task_id: string | null;
  created_at: string;
};

export type GoalRow = {
  id: string;
  user_id: string;
  title: string;
  target_value: number;
  current_value: number;
  deadline: string | null;
  status: GoalStatus;
  linked_to: string | null;
  created_at: string;
  updated_at: string;
};

export type GoalNoteRow = {
  id: string;
  goal_id: string;
  text: string;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export type CommentRow = {
  id: string;
  user_id: string;
  user_name: string;
  entity_type: EntityType;
  entity_id: string;
  text: string;
  created_at: string;
};

export type CustomFieldRow = {
  id: string;
  user_id: string;
  entity_type: EntityType;
  entity_id: string;
  key: string;
  value: string;
  section: string | null;
  created_at: string;
};

export type AgentConversationRow = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type AgentMessageRow = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  parts: Json;
  created_at: string;
};

type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, Omit<ProfileRow, 'created_at' | 'updated_at' | 'role'> & { role?: UserRole }>;
      projects: Table<ProjectRow, Omit<ProjectRow, 'id' | 'created_at' | 'updated_at' | 'user_id'> & { id?: string; user_id?: string }>;
      cvs: Table<CvRow, Omit<CvRow, 'id' | 'created_at' | 'user_id'> & { id?: string; user_id?: string }>;
      companies: Table<CompanyRow, Omit<CompanyRow, 'id' | 'created_at' | 'updated_at' | 'user_id'> & { id?: string; user_id?: string }>;
      company_employees: Table<CompanyEmployeeRow, Omit<CompanyEmployeeRow, 'id' | 'created_at' | 'company_id'> & { id?: string; company_id?: string }>;
      applications: Table<ApplicationRow, Omit<ApplicationRow, 'id' | 'created_at' | 'updated_at' | 'user_id' | 'applied_at'> & { id?: string; user_id?: string; applied_at?: string }>;
      application_contacts: Table<ApplicationContactRow, Omit<ApplicationContactRow, 'id' | 'created_at' | 'application_id'> & { id?: string; application_id?: string }>;
      tasks: Table<TaskRow, Omit<TaskRow, 'id' | 'created_at' | 'updated_at' | 'user_id' | 'sort_order'> & { id?: string; user_id?: string; sort_order?: number }>;
      events: Table<EventRow, Omit<EventRow, 'id' | 'created_at' | 'user_id' | 'date'> & { id?: string; user_id?: string; date?: string }>;
      goals: Table<GoalRow, Omit<GoalRow, 'id' | 'created_at' | 'updated_at' | 'user_id'> & { id?: string; user_id?: string }>;
      goal_notes: Table<GoalNoteRow, Omit<GoalNoteRow, 'id' | 'created_at' | 'goal_id'> & { id?: string; goal_id?: string }>;
      notifications: Table<NotificationRow, Omit<NotificationRow, 'id' | 'created_at' | 'user_id'> & { id?: string; user_id?: string }>;
      comments: Table<CommentRow, Omit<CommentRow, 'id' | 'created_at' | 'user_id' | 'entity_id' | 'entity_type'> & { id?: string; user_id?: string; entity_id?: string; entity_type?: EntityType }>;
      custom_fields: Table<CustomFieldRow, Omit<CustomFieldRow, 'id' | 'created_at' | 'user_id' | 'entity_id' | 'entity_type'> & { id?: string; user_id?: string; entity_id?: string; entity_type?: EntityType }>;
      agent_conversations: Table<AgentConversationRow, Omit<AgentConversationRow, 'id' | 'created_at' | 'updated_at' | 'user_id'> & { id?: string; user_id?: string }>;
      agent_messages: Table<AgentMessageRow, Omit<AgentMessageRow, 'id' | 'created_at' | 'user_id' | 'conversation_id'> & { id?: string; user_id?: string; conversation_id?: string }>;
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      set_user_role: { Args: { target: string; new_role: UserRole }; Returns: undefined };
      admin_user_overview: { Args: { target: string }; Returns: Json };
      owns_entity: { Args: { p_type: EntityType; p_id: string }; Returns: boolean };
    };
    Enums: {
      user_role: UserRole;
      application_status: ApplicationStatus;
      task_type: TaskType;
      task_status: TaskStatus;
      task_priority: TaskPriority;
      event_type: EventType;
      event_priority: EventPriority;
      goal_status: GoalStatus;
      notification_type: NotificationType;
      entity_type: EntityType;
    };
    CompositeTypes: Record<string, never>;
  };
};
