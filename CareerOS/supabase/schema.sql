-- CareerOS — Supabase schema
-- Run this in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query -> Run).
-- Safe to re-run: it drops and recreates everything.
--
-- Note: the admin role is NOT granted here. After creating the user in
-- Authentication -> Users, run:
--   update profiles set role = 'ADMIN' where email = 'isamchajia@gmail.com';

-- ============ RESET (safe to re-run) ============
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists agent_messages cascade;
drop table if exists agent_conversations cascade;
drop table if exists custom_fields cascade;
drop table if exists comments cascade;
drop table if exists notifications cascade;
drop table if exists goal_notes cascade;
drop table if exists goals cascade;
drop table if exists events cascade;
drop table if exists tasks cascade;
drop table if exists application_contacts cascade;
drop table if exists applications cascade;
drop table if exists cvs cascade;
drop table if exists company_employees cascade;
drop table if exists companies cascade;
drop table if exists projects cascade;
drop table if exists profiles cascade;
drop type if exists entity_type cascade;
drop type if exists user_role cascade;
drop type if exists application_status cascade;
drop type if exists task_type cascade;
drop type if exists task_status cascade;
drop type if exists task_priority cascade;
drop type if exists event_type cascade;
drop type if exists event_priority cascade;
drop type if exists goal_status cascade;
drop type if exists notification_type cascade;
drop function if exists public.set_user_role(uuid, user_role) cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.set_updated_at() cascade;
drop function if exists public.handle_new_user() cascade;

-- ============ ENUMS ============
create type user_role as enum ('ADMIN','USER');
create type application_status as enum ('APPLIED','INTERVIEW','OFFER','ACCEPTED','REJECTED');
create type task_type as enum ('LEARNING','APPLYING','PREPARATION','NETWORKING','OTHER');
create type task_status as enum ('TODO','IN_PROGRESS','DONE');
create type task_priority as enum ('LOW','MEDIUM','HIGH','URGENT');
create type event_type as enum ('INTERVIEW','TASK','REMINDER','DEADLINE');
create type event_priority as enum ('LOW','MEDIUM','HIGH');
create type goal_status as enum ('ACTIVE','COMPLETED','FAILED');
create type notification_type as enum ('REMINDER','INSIGHT','GOAL','MOTIVATION','SYSTEM');
create type entity_type as enum ('company','application','task');

-- ============ TABLES ============
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role user_role not null default 'USER',
  career_field text,
  bio text,
  avatar text,
  timezone text not null default 'UTC',
  notify_application_updates boolean not null default true,
  notify_goal_alerts boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  name text not null,
  description text,
  color text not null default '#6366f1',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table cvs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  name text not null,
  file_path text not null,
  file_size bigint,
  mime_type text default 'application/pdf',
  category text,
  experience_level text,
  target_roles text,
  notes text,
  created_at timestamptz not null default now()
);

create table companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  name text not null,
  website text,
  linkedin text,
  email text,
  phone text,
  hr_email text,
  industry text,
  size text,
  location text,
  description text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table company_employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  role text,
  email text,
  linkedin text,
  methods jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);

create table applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  company_id uuid references companies(id) on delete set null,
  cv_id uuid references cvs(id) on delete set null,
  position text not null,
  status application_status not null default 'APPLIED',
  work_model text,
  salary_range text,
  source text,
  job_description text,
  notes text,
  applied_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table application_contacts (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  name text not null,
  role text,
  methods jsonb not null default '[]'::jsonb,
  date_contacted timestamptz,
  created_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  title text not null,
  description text,
  type task_type not null default 'OTHER',
  status task_status not null default 'TODO',
  priority task_priority not null default 'MEDIUM',
  progress int not null default 0 check (progress between 0 and 100),
  due_date timestamptz,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  title text not null,
  type event_type not null default 'REMINDER',
  date timestamptz not null,
  end_date timestamptz,
  description text,
  location text,
  meeting_url text,
  duration_minutes int,
  priority event_priority default 'MEDIUM',
  preparation_notes text,
  organizer text,
  application_id uuid references applications(id) on delete cascade,
  task_id uuid references tasks(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  title text not null,
  target_value int not null default 0,
  current_value int not null default 0,
  deadline timestamptz,
  status goal_status not null default 'ACTIVE',
  linked_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table goal_notes (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references goals(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  type notification_type not null default 'SYSTEM',
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  user_name text not null,
  entity_type entity_type not null,
  entity_id uuid not null,
  text text not null,
  created_at timestamptz not null default now()
);

create table custom_fields (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  entity_type entity_type not null,
  entity_id uuid not null,
  key text not null,
  value text not null default '',
  section text,
  created_at timestamptz not null default now()
);

create table agent_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table agent_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references agent_conversations(id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  role text not null check (role in ('user','assistant','system','tool')),
  content text not null default '',
  parts jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- ============ INDEXES ============
create index idx_projects_user on projects(user_id);
create index idx_cvs_user on cvs(user_id);
create index idx_companies_user on companies(user_id);
create index idx_applications_user on applications(user_id);
create index idx_applications_company on applications(company_id);
create index idx_tasks_user on tasks(user_id);
create index idx_tasks_project on tasks(project_id);
create index idx_events_user_date on events(user_id, date);
create index idx_goals_user on goals(user_id);
create index idx_notifications_user_read on notifications(user_id, is_read);
create index idx_comments_entity on comments(entity_type, entity_id);
create index idx_custom_fields_entity on custom_fields(entity_type, entity_id);
create index idx_agent_messages_conversation on agent_messages(conversation_id, created_at);

-- ============ FUNCTIONS ============
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_profiles_updated before update on profiles for each row execute function public.set_updated_at();
create trigger trg_projects_updated before update on projects for each row execute function public.set_updated_at();
create trigger trg_companies_updated before update on companies for each row execute function public.set_updated_at();
create trigger trg_applications_updated before update on applications for each row execute function public.set_updated_at();
create trigger trg_tasks_updated before update on tasks for each row execute function public.set_updated_at();
create trigger trg_goals_updated before update on goals for each row execute function public.set_updated_at();
create trigger trg_agent_conv_updated before update on agent_conversations for each row execute function public.set_updated_at();

-- auto-create a profile row when a user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    'USER'
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- deleting a profile (admin action) also removes the auth account
create or replace function public.delete_auth_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from auth.users where id = old.id;
  return null;
end $$;

create trigger trg_profiles_delete after delete on profiles
for each row execute function public.delete_auth_user();

-- is the current user an admin?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'ADMIN');
$$;

-- admin-only role change (clients cannot escalate their own role)
create or replace function public.set_user_role(target uuid, new_role user_role)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  perform set_config('careeros.role_change_ok', 'on', true);
  update public.profiles set role = new_role where id = target;
  perform set_config('careeros.role_change_ok', '', true);
end $$;

-- rejects any role change that does not come from set_user_role() (or the service role)
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.role is distinct from old.role
     and coalesce(current_setting('careeros.role_change_ok', true), '') <> 'on'
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
  then
    raise exception 'role changes are not allowed';
  end if;
  return new;
end $$;

-- admin-only aggregate counts for a user (no personal content)
create or replace function public.admin_user_overview(target uuid)
returns json language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return json_build_object(
    'applications', (select count(*) from applications where user_id = target),
    'companies', (select count(*) from companies where user_id = target),
    'tasks', (select count(*) from tasks where user_id = target),
    'events', (select count(*) from events where user_id = target),
    'goals', (select count(*) from goals where user_id = target),
    'cvs', (select count(*) from cvs where user_id = target)
  );
end $$;
revoke all on function public.set_user_role(uuid, user_role) from public, anon;
revoke all on function public.admin_user_overview(uuid) from public, anon;
grant execute on function public.set_user_role(uuid, user_role) to authenticated;
grant execute on function public.admin_user_overview(uuid) to authenticated;

-- in-app notifications when an application status changes
create or replace function public.notify_application_status()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  enabled boolean;
  company_name text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  select p.notify_application_updates into enabled from public.profiles p where p.id = new.user_id;
  if not coalesce(enabled, true) then
    return new;
  end if;
  select c.name into company_name
  from public.companies c
  where c.id = new.company_id and c.user_id = new.user_id;
  insert into public.notifications (user_id, type, title, message)
  values (
    new.user_id,
    'INSIGHT',
    'Application updated',
    format('"%s" at %s is now %s.', new.position, coalesce(company_name, 'your company'), new.status)
  );
  return new;
end $$;

-- in-app notification when a goal is completed
create or replace function public.notify_goal_completed()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  enabled boolean;
begin
  if new.status <> 'COMPLETED' or old.status = 'COMPLETED' then
    return new;
  end if;
  select p.notify_goal_alerts into enabled from public.profiles p where p.id = new.user_id;
  if not coalesce(enabled, true) then
    return new;
  end if;
  insert into public.notifications (user_id, type, title, message)
  values (new.user_id, 'GOAL', 'Goal completed', format('You reached your goal "%s".', new.title));
  return new;
end $$;

create trigger trg_application_status_notify after update of status on applications
for each row execute function public.notify_application_status();
create trigger trg_goal_completed_notify after update of status on goals
for each row execute function public.notify_goal_completed();

-- ownership check for polymorphic comments / custom fields
create or replace function public.owns_entity(p_type entity_type, p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select case p_type
    when 'company' then exists (select 1 from companies where id = p_id and user_id = auth.uid())
    when 'application' then exists (select 1 from applications where id = p_id and user_id = auth.uid())
    when 'task' then exists (select 1 from tasks where id = p_id and user_id = auth.uid())
  end;
$$;

create or replace function public.guard_application_refs()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.company_id is not null and not exists (
    select 1 from public.companies
    where id = new.company_id and user_id = new.user_id
  ) then
    raise exception 'company does not belong to the current user';
  end if;

  if new.cv_id is not null and not exists (
    select 1 from public.cvs
    where id = new.cv_id and user_id = new.user_id
  ) then
    raise exception 'cv does not belong to the current user';
  end if;

  return new;
end $$;

create or replace function public.guard_task_refs()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.project_id is not null and not exists (
    select 1 from public.projects
    where id = new.project_id and user_id = new.user_id
  ) then
    raise exception 'project does not belong to the current user';
  end if;

  return new;
end $$;

create or replace function public.guard_event_refs()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.application_id is not null and not exists (
    select 1 from public.applications
    where id = new.application_id and user_id = new.user_id
  ) then
    raise exception 'application does not belong to the current user';
  end if;

  if new.task_id is not null and not exists (
    select 1 from public.tasks
    where id = new.task_id and user_id = new.user_id
  ) then
    raise exception 'task does not belong to the current user';
  end if;

  return new;
end $$;

drop trigger if exists trg_guard_application_refs on public.applications;
create trigger trg_guard_application_refs
before insert or update on public.applications
for each row execute function public.guard_application_refs();

drop trigger if exists trg_guard_task_refs on public.tasks;
create trigger trg_guard_task_refs
before insert or update on public.tasks
for each row execute function public.guard_task_refs();

drop trigger if exists trg_guard_event_refs on public.events;
create trigger trg_guard_event_refs
before insert or update on public.events
for each row execute function public.guard_event_refs();

-- ============ ROW LEVEL SECURITY ============
alter table profiles enable row level security;
alter table projects enable row level security;
alter table cvs enable row level security;
alter table companies enable row level security;
alter table company_employees enable row level security;
alter table applications enable row level security;
alter table application_contacts enable row level security;
alter table tasks enable row level security;
alter table events enable row level security;
alter table goals enable row level security;
alter table goal_notes enable row level security;
alter table notifications enable row level security;
alter table comments enable row level security;
alter table custom_fields enable row level security;
alter table agent_conversations enable row level security;
alter table agent_messages enable row level security;

create policy "profiles_select" on profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles_insert" on profiles for insert with check (id = auth.uid());
create policy "profiles_delete" on profiles for delete using (public.is_admin());
create policy "profiles_update" on profiles for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
-- role can only be changed through set_user_role(), never from the client
revoke update on profiles from anon, authenticated;
grant update (name, career_field, bio, avatar, timezone, notify_application_updates, notify_goal_alerts) on profiles to authenticated;
revoke insert on profiles from anon, authenticated;
grant insert (id, name, email) on profiles to authenticated;

drop trigger if exists trg_profiles_guard_role on profiles;
create trigger trg_profiles_guard_role before update on profiles
for each row execute function public.guard_profile_role();

create policy "projects_rw" on projects for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "cvs_rw" on cvs for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "companies_rw" on companies for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "applications_rw" on applications for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "tasks_rw" on tasks for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "events_rw" on events for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "goals_rw" on goals for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "notifications_rw" on notifications for all   using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- child tables: ownership is derived from the parent row
create policy "employees_rw" on company_employees for all
  using (exists (select 1 from companies c where c.id = company_id and c.user_id = auth.uid()))
  with check (exists (select 1 from companies c where c.id = company_id and c.user_id = auth.uid()));
create policy "app_contacts_rw" on application_contacts for all
  using (exists (select 1 from applications a where a.id = application_id and a.user_id = auth.uid()))
  with check (exists (select 1 from applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "goal_notes_rw" on goal_notes for all
  using (exists (select 1 from goals g where g.id = goal_id and g.user_id = auth.uid()))
  with check (exists (select 1 from goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy "agent_conversations_rw" on agent_conversations for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "agent_messages_rw" on agent_messages for all
  using (
    user_id = auth.uid()
    and exists (select 1 from agent_conversations c where c.id = conversation_id and c.user_id = auth.uid())
  )
  with check (
    user_id = auth.uid()
    and exists (select 1 from agent_conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );

-- polymorphic comments / custom fields
create policy "comments_rw" on comments for all
  using (user_id = auth.uid() and public.owns_entity(entity_type, entity_id))
  with check (user_id = auth.uid() and public.owns_entity(entity_type, entity_id));
create policy "custom_fields_rw" on custom_fields for all
  using (user_id = auth.uid() and public.owns_entity(entity_type, entity_id))
  with check (user_id = auth.uid() and public.owns_entity(entity_type, entity_id));

-- ============ STORAGE (CV files, private bucket) ============
insert into storage.buckets (id, name, public) values ('cvs', 'cvs', false) on conflict (id) do nothing;
update storage.buckets
set file_size_limit = 10485760, allowed_mime_types = array['application/pdf']
where id = 'cvs';

create policy "cvs_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = (auth.uid())::text);
create policy "cvs_select" on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (auth.uid())::text);
create policy "cvs_update" on storage.objects for update to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (auth.uid())::text)
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = (auth.uid())::text);
create policy "cvs_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (auth.uid())::text);

-- ============ REALTIME (optional: live notification badge) ============
-- alter publication supabase_realtime add table notifications;
