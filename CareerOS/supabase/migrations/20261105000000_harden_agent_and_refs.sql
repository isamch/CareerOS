begin;

revoke update on public.profiles from anon, authenticated;
grant update (
  name,
  career_field,
  bio,
  avatar,
  timezone,
  notify_application_updates,
  notify_goal_alerts
) on public.profiles to authenticated;

drop policy if exists "agent_messages_rw" on public.agent_messages;
create policy "agent_messages_rw" on public.agent_messages for all
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.agent_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.agent_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

create or replace function public.notify_application_status()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  enabled boolean;
  company_name text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  select p.notify_application_updates into enabled
  from public.profiles p
  where p.id = new.user_id;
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

drop trigger if exists trg_application_status_notify on public.applications;
create trigger trg_application_status_notify
after update of status on public.applications
for each row execute function public.notify_application_status();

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

drop trigger if exists trg_guard_application_refs on public.applications;
create trigger trg_guard_application_refs
before insert or update on public.applications
for each row execute function public.guard_application_refs();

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

drop trigger if exists trg_guard_task_refs on public.tasks;
create trigger trg_guard_task_refs
before insert or update on public.tasks
for each row execute function public.guard_task_refs();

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

drop trigger if exists trg_guard_event_refs on public.events;
create trigger trg_guard_event_refs
before insert or update on public.events
for each row execute function public.guard_event_refs();

commit;
