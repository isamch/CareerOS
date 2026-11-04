import { convertToModelMessages, isStepCount, streamText, type UIMessage } from 'ai';
import { createClient } from '@/lib/supabase/server';
import { getAgentModel, isAgentConfigured } from '@/lib/ai/provider';
import { createAgentTools } from '@/lib/ai/tools';

export const maxDuration = 60;

const MAX_MESSAGES = 30;
const MAX_TOTAL_CHARS = 20_000;
const MAX_BODY_BYTES = 1_000_000;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(userId);

  if (!bucket || bucket.resetAt <= now) {
    if (rateBuckets.size > 5000) {
      rateBuckets.forEach((value, key) => {
        if (value.resetAt <= now) rateBuckets.delete(key);
      });
    }
    rateBuckets.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

function messageText(message: UIMessage): string {
  return message.parts
    .filter((part): part is Extract<UIMessage['parts'][number], { type: 'text' }> => part.type === 'text')
    .map((part) => part.text)
    .join('\n')
    .trim();
}

function uiMessagesTooLarge(messages: UIMessage[]): boolean {
  if (messages.length > MAX_MESSAGES) return true;
  const totalChars = messages.reduce((total, message) => total + messageText(message).length, 0);
  return totalChars > MAX_TOTAL_CHARS;
}

function buildInstructions(): string {
  const today = new Date().toISOString().slice(0, 10);
  return [
    'You are CareerOS Copilot, the assistant inside a job-search tracker.',
    `Today is ${today}.`,
    'You have tools that read and write the signed-in user data (applications, companies, tasks, events, goals, notifications and comments).',
    'Rules:',
    '- Always use the tools to read real data. Never invent applications, companies, dates or numbers.',
    '- Before writing (creating or updating something), make sure the user clearly asked for it. If a target is ambiguous, search first and ask a short clarifying question.',
    '- When you create or update something, confirm what changed with the concrete values you used.',
    '- Keep answers short and scannable: a one-line summary, then a compact bullet list or small table. No long preambles.',
    '- Answer in the language the user writes in. If they write in Moroccan Arabic (Darija), answer in Darija mixed with English technical terms.',
    '- Use ISO dates in tools, but show human-friendly dates in your answer.',
  ].join('\n');
}

export async function POST(req: Request) {
  if (!isAgentConfigured()) {
    return Response.json(
      { error: 'The AI agent is not configured. Add OPENROUTER_API_KEY to .env.local.' },
      { status: 500 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (isRateLimited(user.id)) {
    return Response.json({ error: 'Too many requests. Try again in a minute.' }, { status: 429 });
  }

  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return Response.json({ error: 'Request body is too large.' }, { status: 413 });
  }

  let payload: { messages?: UIMessage[]; conversationId?: string | null };
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (uiMessagesTooLarge(payload.messages ?? [])) {
    return Response.json({ error: 'The conversation is too long for one request.' }, { status: 400 });
  }

  const uiMessages = payload.messages ?? [];
  const lastMessage = uiMessages[uiMessages.length - 1];
  if (!lastMessage || lastMessage.role !== 'user') {
    return Response.json({ error: 'The last message must be from the user.' }, { status: 400 });
  }

  let conversationId = payload.conversationId ?? null;

  if (conversationId && !UUID_RE.test(conversationId)) {
    return Response.json({ error: 'Invalid conversation id.' }, { status: 400 });
  }

  if (conversationId) {
    const { data: conversation, error } = await supabase
      .from('agent_conversations')
      .select('id')
      .eq('id', conversationId)
      .maybeSingle();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!conversation) return Response.json({ error: 'Conversation not found.' }, { status: 404 });
  } else {
    const title = messageText(lastMessage).slice(0, 60) || 'New conversation';
    const { data: conversation, error } = await supabase
      .from('agent_conversations')
      .insert({ title })
      .select('id')
      .single();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    conversationId = conversation.id;
  }

  const userText = messageText(lastMessage);
  const { data: previous } = await supabase
    .from('agent_messages')
    .select('content')
    .eq('conversation_id', conversationId)
    .eq('role', 'user')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (userText && previous?.content !== userText) {
    const { error } = await supabase.from('agent_messages').insert({
      conversation_id: conversationId,
      role: 'user',
      content: userText,
      parts: lastMessage.parts as never,
    });
    if (error) return Response.json({ error: error.message }, { status: 500 });
  }

  const result = streamText({
    model: getAgentModel(),
    instructions: buildInstructions(),
    messages: await convertToModelMessages(uiMessages),
    tools: createAgentTools(supabase),
    stopWhen: isStepCount(8),
    temperature: 0.4,
    onError: ({ error }) => {
      console.error('[agent] stream error', error);
    },
  });

  return result.toUIMessageStreamResponse({
    originalMessages: uiMessages,
    headers: { 'x-conversation-id': conversationId },
    onFinish: async ({ messages }) => {
      const assistant = [...messages].reverse().find((message) => message.role === 'assistant');
      if (assistant) {
        const content = messageText(assistant);
        const { error } = await supabase.from('agent_messages').insert({
          conversation_id: conversationId,
          role: 'assistant',
          content,
          parts: assistant.parts as never,
        });
        if (error) console.error('[agent] could not save the assistant message', error);
      }

      const { error: touchError } = await supabase
        .from('agent_conversations')
        .update({ updated_at: new Date().toISOString() } as never)
        .eq('id', conversationId);
      if (touchError) console.error('[agent] could not touch the conversation', touchError);
    },
  });
}
