import { db, handleError, required } from './core';
import { toApplication, toCompany, toContact } from './mappers';
import type { Application, ApplicationContact, Company } from '@/lib/types';
import type { ApplicationRow } from '@/lib/supabase/database.types';

export type ApplicationInput = Partial<
  Omit<ApplicationRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>
> &
  Pick<ApplicationRow, 'company_id' | 'position'>;

export async function listApplications(userId?: string): Promise<Application[]> {
  const applicationQuery = db().from('applications').select('*').order('applied_at', {
    ascending: false,
  });
  const [{ data: rows, error }, { data: companyRows }] = await Promise.all([
    userId ? applicationQuery.eq('user_id', userId) : applicationQuery,
    db().from('companies').select('*'),
  ]);
  handleError(error, 'Could not load applications');

  const companies = new Map<string, Company>(
    (companyRows ?? []).map((row) => [row.id, toCompany(row)])
  );

  return (rows ?? []).map((row) =>
    toApplication(row, row.company_id ? companies.get(row.company_id) : undefined)
  );
}

export async function getApplication(id: string): Promise<Application | null> {
  const { data, error } = await db().from('applications').select('*').eq('id', id).maybeSingle();
  handleError(error, 'Could not load the application');
  if (!data) return null;

  const company = data.company_id ? await getCompanyById(data.company_id) : undefined;
  return toApplication(data, company);
}

export async function getCompanyById(id: string): Promise<Company | undefined> {
  const { data, error } = await db().from('companies').select('*').eq('id', id).maybeSingle();
  handleError(error, 'Could not load the company');
  return data ? toCompany(data) : undefined;
}

export async function createApplication(input: ApplicationInput): Promise<Application> {
  const { data, error } = await db()
    .from('applications')
    .insert(input as never)
    .select('*')
    .single();
  handleError(error, 'Could not create the application');
  const row = required(data, 'Could not create the application');
  return toApplication(row, row.company_id ? await getCompanyById(row.company_id) : undefined);
}

export async function updateApplication(
  id: string,
  patch: Partial<ApplicationInput>
): Promise<Application> {
  const { data, error } = await db()
    .from('applications')
    .update(patch as never)
    .eq('id', id)
    .select('*')
    .single();
  handleError(error, 'Could not update the application');
  const row = required(data, 'Could not update the application');
  return toApplication(row, row.company_id ? await getCompanyById(row.company_id) : undefined);
}

export async function deleteApplication(id: string): Promise<void> {
  const { error } = await db().from('applications').delete().eq('id', id);
  handleError(error, 'Could not delete the application');
}

export async function listApplicationContacts(applicationId: string): Promise<ApplicationContact[]> {
  const { data, error } = await db()
    .from('application_contacts')
    .select('*')
    .eq('application_id', applicationId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the contacts');
  return (data ?? []).map(toContact);
}

export async function createApplicationContact(
  applicationId: string,
  input: Partial<ApplicationContact> & { name: string }
): Promise<ApplicationContact> {
  const { data, error } = await db()
    .from('application_contacts')
    .insert({ ...input, application_id: applicationId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not add the contact');
  return toContact(required(data, 'Could not save the contact'));
}

export async function updateApplicationContact(
  id: string,
  patch: Partial<ApplicationContact>
): Promise<ApplicationContact> {
  const { data, error } = await db()
    .from('application_contacts')
    .update(patch as never)
    .eq('id', id)
    .select('*')
    .single();
  handleError(error, 'Could not update the contact');
  return toContact(required(data, 'Could not save the contact'));
}

export async function deleteApplicationContact(id: string): Promise<void> {
  const { error } = await db().from('application_contacts').delete().eq('id', id);
  handleError(error, 'Could not delete the contact');
}
