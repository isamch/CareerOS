-- Enforce strict per-user data isolation.
-- Removes the admin bypass from user-owned data tables so every account
-- (including ADMIN) can only read/write its own rows.
-- Safe to re-run: policies are dropped and recreated.

-- ============ ROOT USER-OWNED TABLES ============
drop policy if exists "projects_rw" on public.projects;
create policy "projects_rw" on public.projects for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "cvs_rw" on public.cvs;
create policy "cvs_rw" on public.cvs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "companies_rw" on public.companies;
create policy "companies_rw" on public.companies for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "applications_rw" on public.applications;
create policy "applications_rw" on public.applications for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "tasks_rw" on public.tasks;
create policy "tasks_rw" on public.tasks for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "events_rw" on public.events;
create policy "events_rw" on public.events for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "goals_rw" on public.goals;
create policy "goals_rw" on public.goals for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notifications_rw" on public.notifications;
create policy "notifications_rw" on public.notifications for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ AGENT CONVERSATIONS (missing policy) ============
drop policy if exists "agent_conversations_rw" on public.agent_conversations;
create policy "agent_conversations_rw" on public.agent_conversations for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ STORAGE: only the owner can read CV files ============
drop policy if exists "cvs_select" on storage.objects;
create policy "cvs_select" on storage.objects for select to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (auth.uid())::text);

-- ============ ADMIN: counts only (no personal content) ============
create or replace function public.admin_user_overview(target uuid)
returns json language plpgsql stable security definer set search_path = public as $$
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

grant execute on function public.admin_user_overview(uuid) to authenticated;
