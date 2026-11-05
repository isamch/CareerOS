import { db, getCurrentUserId, handleError, required } from './core';
import { AGENT_LIMITS } from '@/lib/ai/agent-utils';
import type { AgentConversation, AgentMessage } from '@/lib/types';
import type { AgentConversationRow, AgentMessageRow, Json } from '@/lib/supabase/database.types';

function toConversation(row: AgentConversationRow): AgentConversation {
  return {
    id: row.id,
    title: row.title,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function toAgentMessage(row: AgentMessageRow): AgentMessage {
  return {
    id: row.id,
    conversation_id: row.conversation_id,
    role: row.role,
    content: row.content,
    parts: Array.isArray(row.parts) ? row.parts : [],
    created_at: row.created_at,
  };
}

export async function listAgentConversations(): Promise<AgentConversation[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('agent_conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(AGENT_LIMITS.maxConversations);
  handleError(error, 'Could not load the conversations');
  return (data ?? []).map(toConversation);
}

export async function getAgentConversation(id: string): Promise<AgentConversation | null> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('agent_conversations')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  handleError(error, 'Could not load the conversation');
  return data ? toConversation(data) : null;
}

export async function createAgentConversation(title: string): Promise<AgentConversation> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('agent_conversations')
    .insert({ title, user_id: userId } as never)
    .select('*')
    .single();
  handleError(error, 'Could not create the conversation');
  return toConversation(required(data, 'Could not create the conversation'));
}

export async function deleteAgentConversation(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('agent_conversations').delete().eq('id', id).eq('user_id', userId);
  handleError(error, 'Could not delete the conversation');
}

export async function listAgentMessages(conversationId: string): Promise<AgentMessage[]> {
  const userId = await getCurrentUserId();
  const { data, error } = await db()
    .from('agent_messages')
    .select('*')
    .eq('user_id', userId)
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(AGENT_LIMITS.maxLoadedMessages);
  handleError(error, 'Could not load the messages');
  return (data ?? []).slice().reverse().map(toAgentMessage);
}

export async function saveAgentMessage(input: {
  conversationId: string;
  role: AgentMessageRow['role'];
  content: string;
  parts: unknown[];
}): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db().from('agent_messages').insert({
    ...input,
    user_id: userId,
    conversation_id: input.conversationId,
    role: input.role,
    content: input.content,
    parts: input.parts as Json,
  } as never);
  handleError(error, 'Could not save the message');
}

export async function touchAgentConversation(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await db()
    .from('agent_conversations')
    .update({ updated_at: new Date().toISOString() } as never)
    .eq('id', id)
    .eq('user_id', userId);
  handleError(error, 'Could not update the conversation');
}
