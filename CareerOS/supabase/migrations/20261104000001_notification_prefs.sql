begin;

alter table public.profiles
  add column if not exists notify_application_updates boolean not null default true,
  add column if not exists notify_goal_alerts boolean not null default true;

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

create or replace function public.notify_application_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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
  where c.id = new.company_id;

  insert into public.notifications (user_id, type, title, message)
  values (
    new.user_id,
    'INSIGHT',
    'Application updated',
    format('"%s" at %s is now %s.', new.position, coalesce(company_name, 'your company'), new.status)
  );

  return new;
end;
$$;

drop trigger if exists trg_application_status_notify on public.applications;
create trigger trg_application_status_notify
after update of status on public.applications
for each row execute function public.notify_application_status();

create or replace function public.notify_goal_completed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  enabled boolean;
begin
  if new.status <> 'COMPLETED' or old.status = 'COMPLETED' then
    return new;
  end if;

  select p.notify_goal_alerts into enabled
  from public.profiles p
  where p.id = new.user_id;

  if not coalesce(enabled, true) then
    return new;
  end if;

  insert into public.notifications (user_id, type, title, message)
  values (
    new.user_id,
    'GOAL',
    'Goal completed',
    format('You reached your goal "%s".', new.title)
  );

  return new;
end;
$$;

drop trigger if exists trg_goal_completed_notify on public.goals;
create trigger trg_goal_completed_notify
after update of status on public.goals
for each row execute function public.notify_goal_completed();

commit;
