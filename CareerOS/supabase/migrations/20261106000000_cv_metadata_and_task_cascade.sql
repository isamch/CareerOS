-- Store CV categorization/notes and cascade task deletion with projects.

begin;

alter table public.cvs
  add column if not exists category text,
  add column if not exists experience_level text,
  add column if not exists target_roles text,
  add column if not exists notes text;

alter table public.tasks drop constraint if exists tasks_project_id_fkey;
alter table public.tasks
  add constraint tasks_project_id_fkey
  foreign key (project_id) references public.projects(id) on delete cascade;

commit;
