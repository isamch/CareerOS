import type { UIMessage } from 'ai';

export const AGENT_LIMITS = {
  maxMessages: 40,
  maxTotalChars: 30_000,
  maxBodyBytes: 1_000_000,
  maxOutputTokens: 1_600,
  maxToolText: 2_000,
  maxLoadedMessages: 100,
  maxConversations: 100,
} as const;

export function clipText(
  value: string | null | undefined,
  max: number = AGENT_LIMITS.maxToolText
): string | null {
  if (value == null) return null;
  if (value.length <= max) return value;
  return `${value.slice(0, max).trimEnd()}…`;
}

export function messageText(message: UIMessage): string {
  return message.parts
    .filter(
      (part): part is Extract<UIMessage['parts'][number], { type: 'text' }> =>
        part.type === 'text'
    )
    .map((part) => part.text)
    .join('\n')
    .trim();
}

function partCharCount(part: UIMessage['parts'][number]): number {
  if (part.type === 'text') return part.text.length;

  try {
    return JSON.stringify(part).length;
  } catch {
    return 0;
  }
}

export function messageCharCount(message: UIMessage): number {
  return message.parts.reduce((total, part) => total + partCharCount(part), 0);
}

export function messagesTooLarge(messages: UIMessage[]): boolean {
  if (messages.length > AGENT_LIMITS.maxMessages) return true;

  let totalChars = 0;
  for (const message of messages) {
    totalChars += messageCharCount(message);
    if (totalChars > AGENT_LIMITS.maxTotalChars) return true;
  }

  return false;
}

export function trimMessagesForRequest(messages: UIMessage[]): UIMessage[] {
  const recent = messages.slice(-AGENT_LIMITS.maxMessages);
  const counts = recent.map(messageCharCount);
  let totalChars = counts.reduce((total, count) => total + count, 0);
  let start = 0;

  while (recent.length - start > 1 && totalChars > AGENT_LIMITS.maxTotalChars) {
    totalChars -= counts[start];
    start += 1;
  }

  return start === 0 ? recent : recent.slice(start);
}

export function conversationTitle(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 60) || 'New conversation';
}

export function isUIMessageList(value: unknown): value is UIMessage[] {
  return (
    Array.isArray(value) &&
    value.every(
      (message) =>
        Boolean(message) &&
        typeof message === 'object' &&
        typeof (message as { role?: unknown }).role === 'string' &&
        Array.isArray((message as { parts?: unknown }).parts)
    )
  );
}
