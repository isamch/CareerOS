'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { useToast } from '@/components/ui/Toast';
import {
  deleteAgentConversation,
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
    return (
      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground">
        {part.text}
      </p>
    );
  }

  if (part.type.startsWith('tool-')) {
    const state = (part as { state?: string }).state;
    const name = part.type.slice('tool-'.length).replace(/_/g, ' ');
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
        <Wrench className="w-3 h-3" />
        {name}
        {state === 'output-available' ? <Check className="w-3 h-3 text-success" /> : <RefreshCw className="w-3 h-3 animate-spin" />}
      </span>
    );
  }

  if (part.type === 'reasoning' && !isUser) {
    return null;
  }

  return null;
}

export default function AgentPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgentConversation | null>(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [isDeletingConversation, setIsDeletingConversation] = useState(false);

  const activeIdRef = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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
        body: () => ({ conversationId: activeIdRef.current }),
        fetch: async (input, init) => {
          const response = await fetch(input, init);
          const newId = response.headers.get('x-conversation-id');
          if (newId && newId !== activeIdRef.current) {
            activeIdRef.current = newId;
            setConversationId(newId);
          }
          return response;
        },
      }),
    []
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
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, status]);

  const openConversation = async (conversation: AgentConversation) => {
    if (isBusy || conversation.id === activeIdRef.current) return;
    setLoadingConversation(true);
    try {
      const rows = await listAgentMessages(conversation.id);
      activeIdRef.current = conversation.id;
      setConversationId(conversation.id);
      setMessages(toUIMessages(rows));
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : 'Could not load the conversation');
    } finally {
      setLoadingConversation(false);
    }
  };

  const startNewChat = () => {
    if (isBusy) return;
    activeIdRef.current = null;
    setConversationId(null);
    setMessages([]);
    setInput('');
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
      if (activeIdRef.current === deleteTarget.id) startNewChat();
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
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {conversations.length === 0 ? (
                <p className="px-2 py-4 text-xs text-muted-foreground">No conversations yet.</p>
              ) : (
                conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={`group flex items-start gap-2 rounded-lg px-2 py-2 transition-colors ${
                      conversation.id === conversationId
                        ? 'bg-primary/10 text-primary'
                        : 'hover:bg-muted/60 text-foreground'
                    }`}
                  >
                    <button
                      onClick={() => void openConversation(conversation)}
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
                      onClick={() => setDeleteTarget(conversation)}
                      title="Delete conversation"
                      className="p-1 rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-destructive/15 hover:text-destructive transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}

        <Card padding="none" className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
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
