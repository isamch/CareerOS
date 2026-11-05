import { describe, expect, it } from 'vitest';
import type { UIMessage } from 'ai';

import {
  AGENT_LIMITS,
  clipText,
  conversationTitle,
  isUIMessageList,
  messageText,
  messagesTooLarge,
  trimMessagesForRequest,
} from './agent-utils';

function textMessage(role: 'user' | 'assistant', text: string): UIMessage {
  return { id: `${role}-1`, role, parts: [{ type: 'text', text }] };
}

describe('clipText', () => {
  it('keeps short text and nullish values intact', () => {
    expect(clipText('short')).toBe('short');
    expect(clipText(null)).toBeNull();
    expect(clipText(undefined)).toBeNull();
  });

  it('truncates long text with an ellipsis', () => {
    const result = clipText('a'.repeat(10), 5);
    expect(result).toBe('aaaaa…');
  });
});

describe('messageText', () => {
  it('joins text parts and ignores non-text parts', () => {
    const message: UIMessage = {
      id: 'assistant-1',
      role: 'assistant',
      parts: [
        { type: 'text', text: 'Hello' },
        { type: 'tool-search_applications', toolCallId: 'call-1', state: 'output-available', input: {}, output: {} },
        { type: 'text', text: 'world' },
      ],
    };

    expect(messageText(message)).toBe('Hello\nworld');
  });
});

describe('messagesTooLarge', () => {
  it('rejects too many messages', () => {
    const messages = Array.from({ length: AGENT_LIMITS.maxMessages + 1 }, (_, index) =>
      textMessage('user', `message ${index}`)
    );
    expect(messagesTooLarge(messages)).toBe(true);
  });

  it('rejects too much content', () => {
    const messages = [textMessage('user', 'a'.repeat(AGENT_LIMITS.maxTotalChars + 1))];
    expect(messagesTooLarge(messages)).toBe(true);
  });

  it('accepts a normal short conversation', () => {
    expect(messagesTooLarge([textMessage('user', 'hello')])).toBe(false);
  });
});

describe('trimMessagesForRequest', () => {
  it('keeps only the most recent messages', () => {
    const messages = Array.from({ length: AGENT_LIMITS.maxMessages + 5 }, (_, index) =>
      textMessage('user', `message ${index}`)
    );
    const trimmed = trimMessagesForRequest(messages);
    expect(trimmed).toHaveLength(AGENT_LIMITS.maxMessages);
    expect(trimmed[trimmed.length - 1]).toBe(messages[messages.length - 1]);
  });

  it('drops older messages when the payload is too large', () => {
    const messages = [
      textMessage('user', 'a'.repeat(AGENT_LIMITS.maxTotalChars)),
      textMessage('assistant', 'short reply'),
      textMessage('user', 'latest question'),
    ];
    const trimmed = trimMessagesForRequest(messages);
    expect(trimmed[trimmed.length - 1]).toBe(messages[2]);
    expect(trimmed).not.toContain(messages[0]);
  });
});

describe('conversationTitle', () => {
  it('collapses whitespace and trims to a short title', () => {
    expect(conversationTitle('  Show   my\ninterviews  ')).toBe('Show my interviews');
  });

  it('falls back for empty text', () => {
    expect(conversationTitle('   ')).toBe('New conversation');
  });
});

describe('isUIMessageList', () => {
  it('accepts messages with roles and parts', () => {
    expect(isUIMessageList([textMessage('user', 'hi')])).toBe(true);
  });

  it('rejects malformed payloads', () => {
    expect(isUIMessageList([{ role: 'user' }])).toBe(false);
    expect(isUIMessageList('not-an-array')).toBe(false);
  });
});
