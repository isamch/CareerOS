import { db, getCurrentUserId, handleError, required } from './core';
import { toCv } from './mappers';
import type { CV } from '@/lib/types';
import type { CvRow } from '@/lib/supabase/database.types';

export const CV_BUCKET = 'cvs';

export type CvInput = Partial<Omit<CvRow, 'id' | 'user_id' | 'created_at'>> &
  Pick<CvRow, 'name' | 'file_path'>;

export async function listCVs(): Promise<CV[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('cvs').select('*').eq('user_id', userId).order('created_at', {
    ascending: false,
  });
  handleError(error, 'Could not load the CVs');
  return (data ?? []).map(toCv);
}

export async function getCV(id: string): Promise<CV | null> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('cvs').select('*').eq('id', id).eq('user_id', userId).maybeSingle();
  handleError(error, 'Could not load the CV');
  return data ? toCv(required(data, 'Could not create the CV')) : null;
}

export async function createCV(input: CvInput): Promise<CV> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('cvs').insert({ ...input, user_id: userId } as never).select('*').single();
  handleError(error, 'Could not create the CV');
  return toCv(required(data, 'Could not create the CV'));
}

export async function updateCV(id: string, patch: Partial<CvInput>): Promise<CV> {
  const userId = await getCurrentUserId();
  const { data, error } = await db().from('cvs').update(patch as never).eq('id', id).eq('user_id', userId).select('*').single();
  handleError(error, 'Could not update the CV');
  return toCv(required(data, 'Could not create the CV'));
}

export async function deleteCV(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { data: cv, error: readError } = await db()
    .from('cvs')
    .select('file_path')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  handleError(readError, 'Could not load the CV');

  if (cv?.file_path) {
    const { error: storageError } = await db()
      .storage.from(CV_BUCKET)
      .remove([cv.file_path]);
    handleError(storageError, 'Could not remove the file');
  }

  const { error } = await db().from('cvs').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the CV');
}

export async function uploadCVFile(file: File, displayName: string): Promise<CV> {
  const userId = await getCurrentUserId();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await db()
    .storage.from(CV_BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });
  handleError(uploadError, 'Could not upload the file');

  return createCV({
    name: displayName || file.name,
    file_path: path,
    file_size: file.size,
    mime_type: file.type || null,
  });
}

export async function getCVDownloadUrl(filePath: string): Promise<string> {
  const { data, error } = await db().storage.from(CV_BUCKET).createSignedUrl(filePath, 60);
  handleError(error, 'Could not create the download link');
  if (!data) {
    throw new Error('Could not create the download link');
  }
  return data.signedUrl;
}
