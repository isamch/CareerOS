import { db, getCurrentUserId, handleError, required } from './core';
import { toCompany, toEmployee } from './mappers';
import { listCustomFieldsForEntities } from './comments';
import type { Company, Employee } from '@/lib/types';
import type { CompanyRow } from '@/lib/supabase/database.types';

export type CompanyInput = Partial<Omit<CompanyRow, 'id' | 'user_id' | 'created_at' | 'updated_at'>> &
  Pick<CompanyRow, 'name'>;

export async function listCompanies(): Promise<Company[]> {
  const userId = await getCurrentUserId();
  const [{ data, error }, customFields] = await Promise.all([
    db().from('companies').select('*').eq('user_id', userId).order('created_at', {
      ascending: false,
    }),
    listCustomFieldsForEntities('company'),
  ]);
  handleError(error, 'Could not load companies');
  return (data ?? []).map((row) => ({
    ...toCompany(row),
    custom_fields: customFields.get(row.id) ?? [],
  }));
}

export async function getCompany(id: string): Promise<Company | null> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('companies')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  handleError(error, 'Could not load the company');
  if (!data) return null;
  const customFields = await listCustomFieldsForEntities('company', [id]);
  return { ...toCompany(required(data, 'Could not save the company')), custom_fields: customFields.get(id) ?? [] };
}

export async function createCompany(input: CompanyInput): Promise<Company> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('companies')
    .insert({ ...input, user_id: userId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not create the company');
  return toCompany(required(data, 'Could not save the company'));
}

export async function updateCompany(
  id: string,
  patch: Partial<CompanyInput>
): Promise<Company> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('companies')
    .update(patch as never)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single();
  handleError(error, 'Could not update the company');
  const row = required(data, 'Could not save the company');
  const customFields = await listCustomFieldsForEntities('company', [id]);
  return { ...toCompany(row), custom_fields: customFields.get(id) ?? [] };
}

export async function deleteCompany(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('companies').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the company');
}

export async function listCompanyEmployees(companyId: string): Promise<Employee[]> {
  const { data, error } = await db()
    .from('company_employees')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the company contacts');
  return (data ?? []).map(toEmployee);
}

export async function createCompanyEmployee(
  companyId: string,
  input: Partial<Employee> & { name: string }
): Promise<Employee> {
  const { data, error } = await db()
    .from('company_employees')
    .insert({ ...input, company_id: companyId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not add the contact');
  return toEmployee(required(data, 'Could not save the contact'));
}

export async function updateCompanyEmployee(
  id: string,
  patch: Partial<Employee>
): Promise<Employee> {
  const { data, error } = await db()
    .from('company_employees')
    .update(patch as never)
    .eq('id', id)
    .select('*')
    .single();
  handleError(error, 'Could not update the contact');
  return toEmployee(required(data, 'Could not save the contact'));
}

export async function deleteCompanyEmployee(id: string): Promise<void> {
  const { error } = await db().from('company_employees').delete().eq('id', id);
  handleError(error, 'Could not delete the contact');
}
