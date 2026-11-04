-- Harden profile role handling and SECURITY DEFINER functions.
--
-- 1. Clients can only write the public profile columns. `role` is never
--    writable from the API; it can only change through set_user_role().
-- 2. A trigger rejects any role change that does not come from that RPC (or
--    from the service role), as defence in depth on top of the grants.
-- 3. SECURITY DEFINER functions pin pg_temp last so temp objects cannot shadow
--    the real tables.

begin;

-- ---------------------------------------------------------------- functions
alter function public.handle_new_user() set search_path = public, pg_temp;
alter function public.delete_auth_user() set search_path = public, pg_temp;
alter function public.is_admin() set search_path = public, pg_temp;
alter function public.set_user_role(uuid, user_role) set search_path = public, pg_temp;
alter function public.admin_user_overview(uuid) set search_path = public, pg_temp;
alter function public.owns_entity(entity_type, uuid) set search_path = public, pg_temp;

-- ------------------------------------------------------- role change guard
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

drop trigger if exists trg_profiles_guard_role on public.profiles;
create trigger trg_profiles_guard_role
before update on public.profiles
for each row execute function public.guard_profile_role();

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

-- ------------------------------------------------------------ privileges
-- Current employer, optional and free-form (shown on the profile and admin pages).
alter table public.profiles add column if not exists company text;

-- Only the safe, user-editable profile columns may be written by clients.
revoke update on public.profiles from anon, authenticated;
grant update (name, career_field, company, bio, avatar, timezone) on public.profiles to authenticated;

revoke insert on public.profiles from anon, authenticated;
grant insert (id, name, email) on public.profiles to authenticated;

-- Admin-only RPCs should not be callable by anonymous visitors.
revoke all on function public.set_user_role(uuid, user_role) from public, anon;
revoke all on function public.admin_user_overview(uuid) from public, anon;
grant execute on function public.set_user_role(uuid, user_role) to authenticated;
grant execute on function public.admin_user_overview(uuid) to authenticated;

commit;
