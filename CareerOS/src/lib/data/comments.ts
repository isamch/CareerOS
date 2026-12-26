import { db, getCurrentUserId, handleError, required } from './core';
import { toComment, toCustomField } from './mappers';
import type { Comment, CustomField } from '@/lib/types';
import type { EntityType } from '@/lib/supabase/database.types';

export async function listComments(entityType: EntityType, entityId: string): Promise<Comment[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('comments')
    .select('*')
    .eq('user_id', userId)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the comments');
  return (data ?? []).map(toComment);
}

export async function createComment(
  entityType: EntityType,
  entityId: string,
  text: string,
  userName: string
): Promise<Comment> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('comments')
    .insert({ entity_type: entityType, entity_id: entityId, text, user_name: userName, user_id: userId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not add the comment');
  return toComment(required(data, 'Could not add the comment'));
}

export async function deleteComment(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('comments').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the comment');
}

export async function listCustomFields(
  entityType: EntityType,
  entityId: string
): Promise<CustomField[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('custom_fields')
    .select('*')
    .eq('user_id', userId)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the custom fields');
  return (data ?? []).map(toCustomField);
}

export async function listCustomFieldsForEntities(
  entityType: EntityType,
  entityIds?: string[]
): Promise<Map<string, CustomField[]>> {
  const userId = await getCurrentUserId();
  if (entityIds && entityIds.length === 0) return new Map();

  let query = db()
    .from('custom_fields')
    .select('*')
    .eq('user_id', userId)
    .eq('entity_type', entityType);
  if (entityIds) query = query.in('entity_id', entityIds);

  const { data, error } = await query.order('created_at', { ascending: true });
  handleError(error, 'Could not load the custom fields');

  const map = new Map<string, CustomField[]>();
  for (const row of data ?? []) {
    const field = toCustomField(row);
    const list = map.get(row.entity_id) ?? [];
    list.push(field);
    map.set(row.entity_id, list);
  }
  return map;
}

export async function saveCustomFields(
  entityType: EntityType,
  entityId: string,
  fields: CustomField[]
): Promise<CustomField[]> {
  const userId = await getCurrentUserId();
  const { data: existing, error: readError } = await db()
    .from('custom_fields')
    .select('id')
    .eq('user_id', userId)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId);
  handleError(readError, 'Could not load the custom fields');

  const existingIds = new Set((existing ?? []).map((row) => row.id));
  const keptIds = new Set(fields.map((field) => field.id).filter((id) => existingIds.has(id)));
  const removedIds = [...existingIds].filter((id) => !keptIds.has(id));

  if (removedIds.length > 0) {
    const { error } = await db().from('custom_fields').delete().eq('user_id', userId).in('id', removedIds);
    handleError(error, 'Could not remove the custom fields');
  }

  const inserted = fields.filter((field) => !existingIds.has(field.id));
  if (inserted.length > 0) {
    const { error } = await db().from('custom_fields').insert(
      inserted.map((field) => ({
        user_id: userId,
        entity_type: entityType,
        entity_id: entityId,
        key: field.key,
        value: field.value,
        section: field.section ?? null,
      })) as never
    );
    handleError(error, 'Could not save the custom fields');
  }

  const updates = fields.filter((field) => existingIds.has(field.id));
  if (updates.length > 0) {
    await Promise.all(
      updates.map(async (field) => {
        const { error } = await db()
          .from('custom_fields')
          .update({
            key: field.key,
            value: field.value,
            section: field.section ?? null,
          } as never)
          .eq('id', field.id)
          .eq('user_id', userId);
        handleError(error, 'Could not update the custom fields');
      })
    );
  }

  const { data, error } = await db()
    .from('custom_fields')
    .select('*')
    .eq('user_id', userId)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the custom fields');

  return (data ?? []).map(toCustomField);
}

export async function deleteCustomField(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('custom_fields').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the custom field');
}
