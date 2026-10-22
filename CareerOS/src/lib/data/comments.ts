import { db, handleError, required } from './core';
import { toComment, toCustomField } from './mappers';
import type { Comment, CustomField } from '@/lib/types';
import type { EntityType } from '@/lib/supabase/database.types';

export async function listComments(entityType: EntityType, entityId: string): Promise<Comment[]> {
  const { data, error } = await db()
    .from('comments')
    .select('*')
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
  const { data, error } = await db()
    .from('comments')
    .insert({ entity_type: entityType, entity_id: entityId, text, user_name: userName } as never)
    .select('*')
    .single();
  handleError(error, 'Could not add the comment');
  return toComment(required(data, 'Could not add the comment'));
}

export async function deleteComment(id: string): Promise<void> {
  const { error } = await db().from('comments').delete().eq('id', id);
  handleError(error, 'Could not delete the comment');
}

export async function listCustomFields(
  entityType: EntityType,
  entityId: string
): Promise<CustomField[]> {
  const { data, error } = await db()
    .from('custom_fields')
    .select('*')
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the custom fields');
  return (data ?? []).map(toCustomField);
}

export async function saveCustomFields(
  entityType: EntityType,
  entityId: string,
  fields: CustomField[]
): Promise<CustomField[]> {
  const { data: existing, error: readError } = await db()
    .from('custom_fields')
    .select('id')
    .eq('entity_type', entityType)
    .eq('entity_id', entityId);
  handleError(readError, 'Could not load the custom fields');

  const existingIds = new Set((existing ?? []).map((row) => row.id));
  const keptIds = new Set(fields.map((field) => field.id).filter((id) => existingIds.has(id)));
  const removedIds = [...existingIds].filter((id) => !keptIds.has(id));

  if (removedIds.length > 0) {
    const { error } = await db().from('custom_fields').delete().in('id', removedIds);
    handleError(error, 'Could not remove the custom fields');
  }

  const inserted = fields.filter((field) => !existingIds.has(field.id));
  if (inserted.length > 0) {
    const { error } = await db().from('custom_fields').insert(
      inserted.map((field) => ({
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
          .eq('id', field.id);
        handleError(error, 'Could not update the custom fields');
      })
    );
  }

  const { data, error } = await db()
    .from('custom_fields')
    .select('*')
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: true });
  handleError(error, 'Could not load the custom fields');

  return (data ?? []).map(toCustomField);
}

export async function deleteCustomField(id: string): Promise<void> {
  const { error } = await db().from('custom_fields').delete().eq('id', id);
  handleError(error, 'Could not delete the custom field');
}
