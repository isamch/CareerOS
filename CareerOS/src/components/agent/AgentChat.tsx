'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { usePathname, useRouter } from 'next/navigation';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '@/contexts/AuthContext';
import { trimMessagesForRequest } from '@/lib/ai/agent-utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { useToast } from '@/components/ui/Toast';
import {
  deleteAgentConversation,
  getAgentConversation,
  listAgentConversations,
  listAgentMessages,
} from '@/lib/data';
import type { AgentConversation } from '@/lib/types';
import { formatRelativeDate, getInitials } from '@/lib/utils';
import {
  Bot,
  Building2,
  CalendarClock,
  Check,
  ClipboardList,
  Copy,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';

const SUGGESTIONS = [
  { label: 'Show my interviews this week', icon: CalendarClock },
  { label: 'Which applications need a follow-up?', icon: ClipboardList },
  { label: 'Summarize my job search progress', icon: Sparkles },
  { label: 'List the companies I track', icon: Building2 },
];

function messageText(message: UIMessage): string {
  return message.parts
    .filter((part): part is Extract<UIMessage['parts'][number], { type: 'text' }> => part.type === 'text')
    .map((part) => part.text)
    .join('\n')
    .trim();
}

const markdownComponents: Components = {
  p: ({ children }) => (
    <p className="text-sm leading-relaxed text-foreground">{children}</p>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="my-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-1 list-decimal space-y-1 pl-5 text-sm leading-relaxed">{children}</ol>
  ),
  li: ({ children }) => <li className="marker:text-primary">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  em: ({ children }) => <em className="italic text-foreground/90">{children}</em>,
  code: ({ className, children }) => (
    <code
      className={`rounded bg-background/70 px-1 py-0.5 font-mono text-[0.85em] ${className ?? ''}`}
    >
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-lg border border-border bg-background/70 p-3 text-xs">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-2 overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-background/50">{children}</thead>,
  th: ({ children }) => (
    <th className="border-b border-border px-2 py-1.5 text-left font-semibold">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border-t border-border/60 px-2 py-1.5 align-top">{children}</td>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-1 border-l-2 border-primary/40 pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-3 border-border" />,
  h1: ({ children }) => <p className="text-sm font-semibold text-foreground">{children}</p>,
  h2: ({ children }) => <p className="text-sm font-semibold text-foreground">{children}</p>,
  h3: ({ children }) => <p className="text-sm font-semibold text-foreground">{children}</p>,
};

function MarkdownText({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {text}
      </ReactMarkdown>
    </div>
  );
}

function ConversationList({
  conversations,
  conversationId,
  onOpen,
  onDelete,
}: {
  conversations: AgentConversation[];
  conversationId: string | null;
  onOpen: (conversation: AgentConversation) => void;
  onDelete: (conversation: AgentConversation) => void;
}) {
  if (conversations.length === 0) {
    return <p className="px-2 py-4 text-xs text-muted-foreground">No conversations yet.</p>;
  }

  return (
    <div className="space-y-1">
      {conversations.map((conversation) => (
        <div
          key={conversation.id}
          className={`group flex items-start gap-2 rounded-lg px-2 py-2 transition-colors ${
            conversation.id === conversationId
              ? 'bg-primary/10 text-primary'
              : 'hover:bg-muted/60 text-foreground'
          }`}
        >
          <button
            onClick={() => onOpen(conversation)}
            className="flex-1 min-w-0 text-left"
          >
            <span className="flex items-center gap-2 text-xs font-medium truncate">
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              {conversation.title}
            </span>
            <span className="block pl-5.5 text-[10px] text-muted-foreground mt-0.5">
              {formatRelativeDate(conversation.updated_at)}
            </span>
          </button>
          <button
            onClick={() => onDelete(conversation)}
            title="Delete conversation"
            className="p-1 rounded text-muted-foreground opacity-100 transition hover:bg-destructive/15 hover:text-destructive md:opacity-0 md:group-hover:opacity-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function toUIMessages(rows: { id: string; role: string; content: string; parts: unknown[] }[]): UIMessage[] {
  return rows
    .filter((row) => row.role === 'user' || row.role === 'assistant')
    .map((row) => {
      const parts = Array.isArray(row.parts) && row.parts.length > 0
        ? (row.parts as UIMessage['parts'])
        : ([{ type: 'text', text: row.content }] as UIMessage['parts']);
      return { id: row.id, role: row.role as 'user' | 'assistant', parts };
    });
}

function MessagePart({ part, isUser }: { part: UIMessage['parts'][number]; isUser?: boolean }) {
  if (part.type === 'text') {
    if (!part.text.trim()) return null;
    if (!isUser) return <MarkdownText text={part.text} />;
    return (
      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
        {part.text}
      </p>
    );
  }

  if (part.type.startsWith('tool-')) {
    const state = (part as { state?: string }).state;
    const name = part.type.slice('tool-'.length).replace(/_/g, ' ');
    const failed = state === 'output-error' || state === 'output-denied';
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
        <Wrench className="w-3 h-3" />
        {name}
        {state === 'output-available' ? (
          <Check className="w-3 h-3 text-success" />
        ) : failed ? (
          <X className="w-3 h-3 text-destructive" />
        ) : (
          <RefreshCw className="w-3 h-3 animate-spin" />
        )}
      </span>
    );
  }

  if (part.type === 'reasoning' && !isUser) {
    return null;
  }

  return null;
}

export function AgentChat({
  initialConversationId,
}: {
  initialConversationId?: string;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversationId ?? null
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgentConversation | null>(null);
  const [loadingConversation, setLoadingConversation] = useState(
    Boolean(initialConversationId)
  );
  const [isDeletingConversation, setIsDeletingConversation] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const resizeInput = useCallback(() => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, []);

  useEffect(() => {
    resizeInput();
  }, [input, resizeInput]);

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await listAgentConversations());
    } catch (error) {
      console.error('Could not load the conversations', error);
    }
  }, []);

  useEffect(() => {
    void refreshConversations();
  }, [refreshConversations]);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/agent',
        prepareSendMessagesRequest: ({ messages }) => ({
          body: {
            conversationId,
            messages: trimMessagesForRequest(messages),
          },
        }),
        fetch: async (input, init) => {
          const response = await fetch(input, init);
          const newId = response.headers.get('x-conversation-id');
          if (newId && newId !== conversationId) {
            setConversationId(newId);
          }
          return response;
        },
      }),
    [conversationId]
  );

  const { messages, sendMessage, setMessages, status, stop, regenerate, error } = useChat({
    transport,
    onFinish: () => {
      void refreshConversations();
    },
  });

  const isBusy = status === 'submitted' || status === 'streaming';
  const hasMessages = messages.length > 0;

  useEffect(() => {
    if (!initialConversationId) return;

    let cancelled = false;

    Promise.all([
      getAgentConversation(initialConversationId),
      listAgentMessages(initialConversationId),
    ])
      .then(([conversation, rows]) => {
        if (cancelled) return;
        if (!conversation) {
          toast.error('Conversation not found.');
          router.replace('/agent');
          return;
        }
        setMessages(toUIMessages(rows));
      })
      .catch((loadError) => {
        if (cancelled) return;
        toast.error(
          loadError instanceof Error ? loadError.message : 'Could not load the conversation'
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingConversation(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialConversationId, router, setMessages, toast]);

  useEffect(() => {
    if (isBusy || !conversationId || pathname !== '/agent') return;

    const timer = window.setTimeout(() => {
      router.replace(`/agent/chat/${conversationId}`, { scroll: false });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [conversationId, isBusy, pathname, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, status]);

  const openConversation = (conversation: AgentConversation) => {
    if (isBusy || conversation.id === conversationId) return;
    setMobileSidebarOpen(false);
    router.push(`/agent/chat/${conversation.id}`);
  };

  const startNewChat = () => {
    if (isBusy) return;
    setConversationId(null);
    setMessages([]);
    setInput('');
    setMobileSidebarOpen(false);

    if (pathname !== '/agent') {
      router.push('/agent');
      return;
    }

    inputRef.current?.focus();
  };

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || isBusy) return;
    setInput('');
    void sendMessage({ text: value });
  };

  const copyMessage = async (message: UIMessage) => {
    const text = messageText(message);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(message.id);
      setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 1500);
    } catch {
      // clipboard not available
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || isDeletingConversation) return;
    setIsDeletingConversation(true);
    try {
      await deleteAgentConversation(deleteTarget.id);
      setConversations((prev) => prev.filter((conversation) => conversation.id !== deleteTarget.id));
      if (conversationId === deleteTarget.id) startNewChat();
      setDeleteTarget(null);
      toast.success('Conversation deleted.');
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : 'Could not delete the conversation');
    } finally {
      setIsDeletingConversation(false);
    }
  };

  return (
    <DashboardLayout
      title="AI Agent"
      subtitle="Your career copilot, connected to your real data"
    >
      <div className="flex h-[calc(100vh-11rem)] min-h-[520px] gap-4">
        {sidebarOpen && (
          <Card padding="none" className="hidden md:flex w-64 shrink-0 flex-col overflow-hidden">
            <div className="p-3 border-b border-border">
              <Button className="w-full" onClick={startNewChat} disabled={isBusy}>
                <Plus className="w-4 h-4" /> New chat
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              <ConversationList
                conversations={conversations}
                conversationId={conversationId}
                onOpen={(conversation) => void openConversation(conversation)}
                onDelete={setDeleteTarget}
              />
            </div>
          </Card>
        )}

        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <button
              aria-label="Close conversations"
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <Card
              padding="none"
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-hidden rounded-none"
            >
              <div className="flex items-center justify-between border-b border-border px-3 py-3">
                <span className="text-sm font-semibold text-foreground">Conversations</span>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  title="Close conversations"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="border-b border-border p-3">
                <Button className="w-full" onClick={startNewChat} disabled={isBusy}>
                  <Plus className="h-4 w-4" /> New chat
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                <ConversationList
                  conversations={conversations}
                  conversationId={conversationId}
                  onOpen={(conversation) => {
                    setMobileSidebarOpen(false);
                    void openConversation(conversation);
                  }}
                  onDelete={(conversation) => {
                    setMobileSidebarOpen(false);
                    setDeleteTarget(conversation);
                  }}
                />
              </div>
            </Card>
          </div>
        )}

        <Card padding="none" className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                title="Show conversations"
                className="flex rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted md:hidden"
              >
                <MessageSquare className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSidebarOpen((open) => !open)}
                title={sidebarOpen ? 'Hide conversations' : 'Show conversations'}
                className="hidden md:flex p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>
              <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Bot className="w-4 h-4 text-primary" />
                CareerOS Copilot
              </span>
              {loadingConversation && <RefreshCw className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
            </div>
            <Button variant="ghost" size="sm" onClick={startNewChat} disabled={isBusy} className="md:hidden">
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
            {!hasMessages && (
              <div className="h-full flex flex-col items-center justify-center gap-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Hi{user?.name ? ` ${user.name.split(' ')[0]}` : ''}, what should we tackle?
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    I can read and update your applications, tasks, events and goals.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion.label}
                      onClick={() => submit(suggestion.label)}
                      className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-left text-xs font-medium text-foreground hover:border-primary/40 hover:bg-primary/5 transition-colors"
                    >
                      <suggestion.icon className="w-4 h-4 text-primary shrink-0" />
                      {suggestion.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div className={`max-w-[85%] ${isUser ? 'items-end' : ''}`}>
                    <div
                      className={`rounded-2xl px-4 py-2.5 space-y-2 ${
                        isUser
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted/40 border border-border'
                      }`}
                    >
                      {message.parts.map((part, index) => (
                        <MessagePart key={`${message.id}-${index}`} part={part} isUser={isUser} />
                      ))}
                    </div>
                    {!isUser && (
                      <div className="mt-1 flex items-center gap-1">
                        <button
                          onClick={() => void copyMessage(message)}
                          className="p-1 rounded text-muted-foreground hover:bg-muted transition-colors"
                          title="Copy"
                        >
                          {copiedId === message.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                        {message.id === messages[messages.length - 1]?.id && !isBusy && (
                          <button
                            onClick={() => void regenerate()}
                            className="p-1 rounded text-muted-foreground hover:bg-muted transition-colors"
                            title="Regenerate"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="w-8 h-8 rounded-full bg-muted text-foreground flex items-center justify-center text-xs font-bold shrink-0">
                      {getInitials(user?.name ?? 'Me')}
                    </div>
                  )}
                </div>
              );
            })}

            {status === 'submitted' && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="rounded-2xl bg-muted/40 border border-border px-4 py-3 flex gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error.message || 'The agent failed to answer. Check your OpenRouter key and try again.'}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="border-t border-border p-3">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    submit(input);
                  }
                }}
                rows={1}
                placeholder="Ask about your applications, tasks, events or goals..."
                className="flex-1 max-h-40 min-h-[42px] resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              {isBusy ? (
                <Button variant="outline" onClick={stop} title="Stop">
                  <Square className="w-4 h-4" />
                </Button>
              ) : (
                <Button onClick={() => submit(input)} disabled={!input.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              )}
            </div>
            <p className="mt-2 px-1 text-[10px] text-muted-foreground">
              The agent can create and update your data. Review important changes.
            </p>
          </div>
        </Card>
      </div>

      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={isDeletingConversation}
        title="Delete conversation"
        description={`Are you sure you want to delete "${deleteTarget?.title ?? 'this conversation'}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}
