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
import { Skeleton } from '@/components/ui/Skeleton';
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
  AlertCircle,
  ArrowDown,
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
    <p className="break-words text-sm leading-relaxed text-foreground">{children}</p>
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
    return (
      <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted/70 text-muted-foreground">
          <MessageSquare className="h-4 w-4" />
        </div>
        <p className="text-xs font-medium text-foreground">No conversations yet</p>
        <p className="max-w-[150px] text-[10px] leading-relaxed text-muted-foreground">
          Start a new chat and it will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {conversations.map((conversation) => {
        const active = conversation.id === conversationId;
        return (
          <div
            key={conversation.id}
            className={`group relative flex items-start gap-2 rounded-xl px-2 py-2 transition-all duration-200 ${
              active
                ? 'bg-primary/10 text-primary'
                : 'text-foreground hover:bg-muted/60 hover:translate-x-0.5'
            }`}
          >
            {active && (
              <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <button
              type="button"
              onClick={() => onOpen(conversation)}
              aria-current={active ? 'page' : undefined}
              className="min-w-0 flex-1 text-left"
            >
              <span className="flex items-center gap-2 truncate text-xs font-medium">
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                {conversation.title}
              </span>
              <span className="mt-0.5 block pl-[22px] text-[10px] text-muted-foreground">
                {formatRelativeDate(conversation.updated_at)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(conversation)}
              title="Delete conversation"
              aria-label={`Delete ${conversation.title}`}
              className="rounded-lg p-1 text-muted-foreground opacity-100 transition hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function ConversationListSkeleton() {
  return (
    <div className="space-y-2 px-1 py-1" role="status" aria-label="Loading conversations">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="flex items-start gap-2 rounded-xl px-2 py-2">
          <Skeleton className="mt-0.5 h-3.5 w-3.5 rounded" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3" style={{ width: `${58 + (index % 3) * 10}%` }} />
            <Skeleton className="h-2.5 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ChatSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading conversation">
      <div className="flex gap-2.5 sm:gap-3">
        <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
        <div className="w-full max-w-[78%] space-y-2 rounded-2xl rounded-bl-md border border-border bg-muted/20 p-4">
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      </div>
      <div className="flex justify-end gap-2.5 sm:gap-3">
        <Skeleton className="h-10 w-2/5 max-w-[240px] rounded-2xl rounded-br-md" />
        <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
      </div>
      <div className="flex gap-2.5 sm:gap-3">
        <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
        <div className="w-full max-w-[70%] space-y-2 rounded-2xl rounded-bl-md border border-border bg-muted/20 p-4">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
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
      <span
        className={`inline-flex max-w-full animate-fadeIn items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium motion-reduce:animate-none ${
          failed
            ? 'border-destructive/30 bg-destructive/10 text-destructive'
            : state === 'output-available'
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-border bg-muted/40 text-muted-foreground'
        }`}
      >
        <Wrench className="h-3 w-3 shrink-0" />
        <span className="truncate">{name}</span>
        {state === 'output-available' ? (
          <Check className="h-3 w-3 shrink-0" />
        ) : failed ? (
          <X className="h-3 w-3 shrink-0" />
        ) : (
          <RefreshCw className="h-3 w-3 shrink-0 animate-spin" />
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
  const [loadingConversations, setLoadingConversations] = useState(true);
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
  const [showScrollDown, setShowScrollDown] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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
    } finally {
      setLoadingConversations(false);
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
    if (!mobileSidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileSidebarOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen]);

  const handleScroll = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    setShowScrollDown(element.scrollHeight - element.scrollTop - element.clientHeight > 160);
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  useEffect(() => {
    if (loadingConversation || showScrollDown) return;
    scrollToBottom(status === 'streaming' ? 'auto' : 'smooth');
  }, [messages, status, loadingConversation, showScrollDown, scrollToBottom]);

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
    if (!value || isBusy || loadingConversation) return;
    setInput('');
    setShowScrollDown(false);
    void sendMessage({ text: value });
    inputRef.current?.focus();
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
      fillHeight
      title="AI Agent"
      subtitle="Your career copilot, connected to your real data"
    >
      <div className="flex h-full min-h-0 gap-3 sm:gap-4">
        {sidebarOpen && (
          <Card
            padding="none"
            className="hidden w-64 shrink-0 animate-fadeIn flex-col overflow-hidden motion-reduce:animate-none md:flex"
          >
            <div className="border-b border-border p-3">
              <Button className="w-full" onClick={startNewChat} disabled={isBusy}>
                <Plus className="h-4 w-4" /> New chat
              </Button>
              <div className="mt-3 flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Recent chats
                </span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {loadingConversations ? '…' : conversations.length}
                </span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {loadingConversations ? (
                <ConversationListSkeleton />
              ) : (
                <ConversationList
                  conversations={conversations}
                  conversationId={conversationId}
                  onOpen={(conversation) => void openConversation(conversation)}
                  onDelete={setDeleteTarget}
                />
              )}
            </div>
          </Card>
        )}

        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex animate-fadeIn motion-reduce:animate-none md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Conversations"
          >
            <button
              aria-label="Close conversations"
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <Card
              padding="none"
              className="relative z-10 flex h-full w-72 max-w-[85vw] animate-slideIn flex-col overflow-hidden rounded-none shadow-2xl motion-reduce:animate-none"
            >
              <div className="flex items-center justify-between border-b border-border px-3 py-3">
                <div>
                  <span className="text-sm font-semibold text-foreground">Conversations</span>
                  <p className="text-[10px] text-muted-foreground">
                    {loadingConversations ? 'Loading…' : `${conversations.length} saved chats`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  title="Close conversations"
                  aria-label="Close conversations"
                  className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted"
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
                {loadingConversations ? (
                  <ConversationListSkeleton />
                ) : (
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
                )}
              </div>
            </Card>
          </div>
        )}

        <Card padding="none" className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-card/80 px-3 py-2.5 backdrop-blur sm:px-4 sm:py-3">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                title="Show conversations"
                aria-label="Show conversations"
                className="flex rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted md:hidden"
              >
                <MessageSquare className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen((open) => !open)}
                title={sidebarOpen ? 'Hide conversations' : 'Show conversations'}
                aria-label={sidebarOpen ? 'Hide conversations' : 'Show conversations'}
                className="hidden rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted md:flex"
              >
                {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
              </button>
              <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
                <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Bot className="h-4 w-4" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-success" />
                </span>
                <span className="truncate">CareerOS Copilot</span>
              </span>
              {loadingConversation && (
                <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={startNewChat}
              disabled={isBusy}
              className="shrink-0 md:hidden"
              aria-label="Start new chat"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:space-y-5 sm:px-4 sm:py-5"
            role="log"
            aria-live="polite"
            aria-busy={loadingConversation}
            aria-label="Conversation messages"
          >
            {loadingConversation ? (
              <ChatSkeleton />
            ) : !hasMessages ? (
              <div className="flex h-full min-h-[320px] animate-fadeIn flex-col items-center justify-center gap-6 py-8 text-center motion-reduce:animate-none">
                <div className="relative">
                  <div className="absolute inset-0 rounded-3xl bg-primary/25 blur-2xl" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-white shadow-lg shadow-primary/25">
                    <Sparkles className="h-8 w-8" />
                  </div>
                </div>
                <div className="max-w-md space-y-2">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    Hi{user?.name ? ` ${user.name.split(' ')[0]}` : ''}, what should we tackle?
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Ask about your applications, interviews, follow-ups, tasks or goals. I only
                    use your own CareerOS data.
                  </p>
                </div>
                <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((suggestion, index) => (
                    <button
                      type="button"
                      key={suggestion.label}
                      onClick={() => submit(suggestion.label)}
                      disabled={isBusy}
                      style={{ animationDelay: `${index * 60}ms` }}
                      className="group flex animate-slideUp items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 text-left text-xs font-medium text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:shadow-md disabled:pointer-events-none disabled:opacity-50 motion-reduce:animate-none"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                        <suggestion.icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">{suggestion.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {!loadingConversation &&
              messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <div
                    key={message.id}
                    className={`flex animate-slideUp gap-2.5 motion-reduce:animate-none sm:gap-3 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`flex min-w-0 max-w-[88%] flex-col sm:max-w-[82%] ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`space-y-2 rounded-2xl px-3.5 py-2.5 shadow-sm sm:px-4 ${
                          isUser
                            ? 'rounded-br-md bg-primary text-primary-foreground'
                            : 'rounded-bl-md border border-border bg-muted/30 text-foreground'
                        }`}
                      >
                        {message.parts.map((part, index) => (
                          <MessagePart key={`${message.id}-${index}`} part={part} isUser={isUser} />
                        ))}
                      </div>
                      {!isUser && (
                        <div className="mt-1 flex items-center gap-0.5 opacity-70 transition-opacity hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => void copyMessage(message)}
                            className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            title="Copy"
                            aria-label="Copy message"
                          >
                            {copiedId === message.id ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                          {message.id === messages[messages.length - 1]?.id && !isBusy && (
                            <button
                              type="button"
                              onClick={() => void regenerate()}
                              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              title="Regenerate"
                              aria-label="Regenerate response"
                            >
                              <RefreshCw className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    {isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                        {getInitials(user?.name ?? 'Me')}
                      </div>
                    )}
                  </div>
                );
              })}

            {status === 'submitted' && (
              <div className="flex animate-fadeIn gap-2.5 motion-reduce:animate-none sm:gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-border bg-muted/30 px-4 py-3">
                  <span className="text-[11px] font-medium text-muted-foreground">Thinking</span>
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none [animation-delay:240ms]" />
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex animate-slideUp items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-destructive motion-reduce:animate-none"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold">The agent hit a problem</p>
                  <p className="mt-0.5 break-words text-xs leading-relaxed text-destructive/80">
                    {error.message ||
                      'The agent failed to answer. Check your OpenRouter key and try again.'}
                  </p>
                </div>
                {!isBusy && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void regenerate()}
                    className="shrink-0"
                  >
                    Retry
                  </Button>
                )}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {showScrollDown && (
            <button
              type="button"
              onClick={() => {
                setShowScrollDown(false);
                scrollToBottom();
              }}
              aria-label="Scroll to latest message"
              className="absolute bottom-28 right-4 z-10 flex h-9 w-9 animate-fadeIn items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-lg transition hover:-translate-y-0.5 hover:text-foreground motion-reduce:animate-none"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}

          <div className="border-t border-border bg-card/80 p-3 backdrop-blur sm:p-4">
            <div className="rounded-2xl border border-border bg-background shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10">
              <div className="flex items-end gap-2 p-2">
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
                  disabled={loadingConversation}
                  placeholder={
                    loadingConversation
                      ? 'Loading this conversation…'
                      : 'Ask about your applications, tasks, events or goals...'
                  }
                  aria-label="Message the AI agent"
                  className="max-h-40 min-h-[44px] flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
                {isBusy ? (
                  <Button
                    variant="outline"
                    onClick={stop}
                    title="Stop generating"
                    aria-label="Stop generating"
                    className="h-10 w-10 shrink-0 p-0"
                  >
                    <Square className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={() => submit(input)}
                    disabled={!input.trim() || loadingConversation}
                    title="Send message"
                    aria-label="Send message"
                    className="h-10 w-10 shrink-0 p-0 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] text-muted-foreground">
              <span className="truncate">
                The agent can create and update your data. Review important changes.
              </span>
              <span className="hidden shrink-0 sm:inline">Enter to send · Shift+Enter for a new line</span>
            </div>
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
