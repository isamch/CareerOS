-- Allow applications to exist without a linked company (unlink support).
alter table public.applications alter column company_id drop not null;

alter table public.applications drop constraint if exists applications_company_id_fkey;
alter table public.applications
  add constraint applications_company_id_fkey
  foreign key (company_id) references public.companies(id) on delete set null;
