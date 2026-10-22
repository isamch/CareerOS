"use client";
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { getInitials } from '@/lib/utils';

import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  MessageSquare,
  Plus,
  Copy,
  Check,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  CalendarClock,
  ClipboardList,
  Building2,
  BarChart3,
  Square,
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
}

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

const SUGGESTIONS = [
  { label: 'Show my interviews this week', icon: CalendarClock },
  { label: 'Which applications need a follow-up?', icon: ClipboardList },
  { label: 'Summarize my job search progress', icon: BarChart3 },
  { label: 'Add a new company to track', icon: Building2 },
];

const CAPABILITIES = [
  { label: 'Track applications', icon: ClipboardList },
  { label: 'Manage tasks', icon: ClipboardList },
  { label: 'Schedule events', icon: CalendarClock },
  { label: 'Analyze progress', icon: BarChart3 },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function formatDay(d: Date) {
  const today = new Date();
  const isToday = d.toDateString() === today.toDateString();
  if (isToday) return 'Today';
  const yesterday = new Date(today.getTime() - 86400000);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* --- Lightweight markdown renderer (bold, code, lists, headings) --- */
function renderInline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      out.push(
        <strong key={`${key}-b${i}`} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      out.push(
        <code
          key={`${key}-c${i}`}
          className="px-1.5 py-0.5 rounded bg-muted text-foreground text-[0.85em] font-mono"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    last = m.index + token.length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function MessageContent({ content }: { content: string }) {
  const blocks = useMemo(() => {
    const lines = content.split('\n');
    const out: React.ReactNode[] = [];
    let para: string[] = [];
    let bullets: string[] = [];
    let numbers: string[] = [];

    const flushPara = (k: string) => {
      if (!para.length) return;
      out.push(
        <p key={k} className="mb-2 last:mb-0 leading-relaxed">
          {renderInline(para.join(' '), k)}
        </p>
      );
      para = [];
    };
    const flushBullets = (k: string) => {
      if (!bullets.length) return;
      out.push(
        <ul key={k} className="mb-2 space-y-1 list-disc list-inside marker:text-muted-foreground">
          {bullets.map((b, i) => (
            <li key={i} className="leading-relaxed pl-0.5">
              {renderInline(b, `${k}-${i}`)}
            </li>
          ))}
        </ul>
      );
      bullets = [];
    };
    const flushNumbers = (k: string) => {
      if (!numbers.length) return;
      out.push(
        <ol key={k} className="mb-2 space-y-1 list-decimal list-inside marker:text-muted-foreground">
          {numbers.map((n, i) => (
            <li key={i} className="leading-relaxed pl-0.5">
              {renderInline(n, `${k}-${i}`)}
            </li>
          ))}
        </ol>
      );
      numbers = [];
    };

    lines.forEach((line, idx) => {
      const k = `l${idx}`;
      if (line.trim() === '') {
        flushPara(`${k}-p`);
        flushBullets(`${k}-u`);
        flushNumbers(`${k}-o`);
      } else if (/^[-*]\s+/.test(line)) {
        flushPara(`${k}-p`);
        flushNumbers(`${k}-o`);
        bullets.push(line.replace(/^[-*]\s+/, ''));
      } else if (/^\d+\.\s+/.test(line)) {
        flushPara(`${k}-p`);
        flushBullets(`${k}-u`);
        numbers.push(line.replace(/^\d+\.\s+/, ''));
      } else if (/^#{1,3}\s+/.test(line)) {
        flushPara(`${k}-p`);
        flushBullets(`${k}-u`);
        flushNumbers(`${k}-o`);
        out.push(
          <p key={k} className="mb-1 mt-3 first:mt-0 font-semibold text-foreground">
            {renderInline(line.replace(/^#{1,3}\s+/, ''), k)}
          </p>
        );
      } else {
        flushBullets(`${k}-u`);
        flushNumbers(`${k}-o`);
        para.push(line);
      }
    });

    flushPara('tail-p');
    flushBullets('tail-u');
    flushNumbers('tail-o');
    return out;
  }, [content]);

  return <div className="text-sm text-foreground">{blocks}</div>;
}

/* --- Typing indicator --- */
function TypingDots() {
  return (
    <div className="flex items-center gap-1 h-6">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: '1s' }}
        />
      ))}
    </div>
  );
}

export default function AgentPage() {
  const { user } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConvId, setDeleteConvId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const activeConv = conversations.find(c => c.id === activeConvId) || null;

  /* --- Scroll handling --- */
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsAtBottom(distance < 80);
  }, []);

  useEffect(() => {
    if (isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeConv?.messages.length, isTyping, isAtBottom]);

  useEffect(() => {
    return () => {
      if (replyTimer.current) clearTimeout(replyTimer.current);
    };
  }, []);

  /* --- Actions --- */
  const newConversation = useCallback(() => {
    const id = generateId();
    setConversations(prev => [
      { id, title: 'New conversation', messages: [] },
      ...prev,
    ]);
    setActiveConvId(id);
    setInputValue('');
    setMobilePanelOpen(false);
    setIsTyping(false);
    if (replyTimer.current) clearTimeout(replyTimer.current);
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      const remaining = conversations.filter(c => c.id !== id);
      setConversations(remaining);
      if (activeConvId === id) setActiveConvId(remaining[0]?.id ?? null);
      setDeleteConvId(null);
      if (replyTimer.current) clearTimeout(replyTimer.current);
      setIsTyping(false);
    },
    [conversations, activeConvId]
  );

  const sendMessage = useCallback(
    (raw?: string) => {
      const text = (raw ?? inputValue).trim();
      if (!text || isTyping) return;

      // Resolve the target conversation — create one if this is the first message
      let convId = activeConvId ?? conversations[0]?.id ?? null;
      if (!convId) {
        convId = generateId();
        setConversations(prev => [
          { id: convId as string, title: 'New conversation', messages: [] },
          ...prev,
        ]);
      }

      const userMsg: Message = {
        id: generateId(),
        role: 'user',
        content: text,
        timestamp: new Date(),
      };

      setConversations(prev =>
        prev.map(c =>
          c.id === convId
            ? {
                ...c,
                title: c.messages.length === 0 ? text.slice(0, 42) : c.title,
                messages: [...c.messages, userMsg],
              }
            : c
        )
      );
      setActiveConvId(convId);
      setInputValue('');
      if (inputRef.current) inputRef.current.style.height = 'auto';
      setIsTyping(true);

      replyTimer.current = setTimeout(() => {
        const assistantMsg: Message = {
          id: generateId(),
          role: 'assistant',
          content: `Got it — **"${text.slice(0, 60)}${text.length > 60 ? '…' : ''}"**\n\nI'm still a UI prototype, so I'm not connected to your data yet. Once the backend is wired up I'll be able to create, update and query your applications, tasks, companies and events straight from this chat.\n\n- Ask me about upcoming interviews\n- Create a follow-up task\n- Summarize your pipeline`,
          timestamp: new Date(),
        };
        setConversations(prev =>
          prev.map(c =>
            c.id === convId ? { ...c, messages: [...c.messages, assistantMsg] } : c
          )
        );
        setIsTyping(false);
      }, 1100);
    },
    [activeConvId, conversations, inputValue, isTyping]
  );

  const regenerateLast = useCallback(() => {
    const last = activeConv?.messages[activeConv.messages.length - 1];
    if (!last || last.role !== 'assistant' || !activeConv) return;
    setConversations(prev =>
      prev.map(c =>
        c.id === activeConv.id
          ? { ...c, messages: c.messages.slice(0, -1) }
          : c
      )
    );
    setIsTyping(true);
    replyTimer.current = setTimeout(() => {
      const assistantMsg: Message = {
        id: generateId(),
        role: 'assistant',
        content: `Here is a fresh take:\n\n- **Pipeline:** 8 applications tracked\n- **Interviews:** 2 upcoming\n- **Open follow-ups:** 3\n\nLet me know which part you want me to expand on.`,
        timestamp: new Date(),
      };
      setConversations(prev =>
        prev.map(c =>
          c.id === activeConv.id
            ? { ...c, messages: [...c.messages, assistantMsg] }
            : c
        )
      );
      setIsTyping(false);
    }, 900);
  }, [activeConv]);

  const copyMessage = useCallback(async (msg: Message) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 180) + 'px';
  };

  const startFromSuggestion = (text: string) => {
    setInputValue(text);
    inputRef.current?.focus();
  };

  const selectConversation = (id: string) => {
    setActiveConvId(id);
    setMobilePanelOpen(false);
    setIsAtBottom(true);
  };

  const userInitials = user ? getInitials(user.name) : 'U';
  const hasMessages = !!activeConv && activeConv.messages.length > 0;
  const lastAssistantIdx = hasMessages
    ? activeConv!.messages.reduce(
        (acc, m, i) => (m.role === 'assistant' ? i : acc),
        -1
      )
    : -1;

  /* --- Conversation list (shared desktop panel + mobile drawer) --- */
  const conversationList = (
    <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
      {conversations.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-8 px-2">
          No conversations yet.
          <br />Start one to see it here.
        </p>
      ) : (
        conversations.map(conv => (
          <div
            key={conv.id}
            role="button"
            tabIndex={0}
            onClick={() => selectConversation(conv.id)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectConversation(conv.id);
              }
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors group cursor-pointer ${
              activeConvId === conv.id
                ? 'bg-primary/10 text-foreground'
                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <span className="flex-1 truncate">{conv.title}</span>
            <button
              onClick={e => {
                e.stopPropagation();
                setDeleteConvId(conv.id);
              }}
              aria-label="Delete conversation"
              className="p-1 rounded opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))
      )}
    </div>
  );

  return (
    <DashboardLayout title="Agent" subtitle="Your AI career assistant">
      <div className="flex gap-3 h-[calc(100vh-5.5rem)] lg:h-[calc(100vh-6.5rem)] min-h-[440px]">
        {/* Mobile drawer backdrop */}
        {mobilePanelOpen && (
          <div
            className="fixed inset-0 z-[200] bg-background/80 backdrop-blur-sm lg:hidden"
            onClick={() => setMobilePanelOpen(false)}
          />
        )}

        {/* Conversation panel — drawer on mobile, inline on desktop */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-[210] w-72 shrink-0 flex flex-col border border-border bg-card rounded-xl overflow-hidden transition-transform duration-300 ease-in-out ${
            mobilePanelOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } ${panelOpen ? 'lg:flex' : 'lg:hidden'}`}
        >
          <div className="p-3 border-b border-border flex items-center justify-between gap-2 shrink-0">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Conversations
            </span>
            <button
              onClick={() => setMobilePanelOpen(false)}
              className="p-1 rounded-md hover:bg-muted transition-colors lg:hidden"
              aria-label="Close conversations"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {conversationList}
          <div className="p-3 border-t border-border shrink-0">
            <button
              onClick={newConversation}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New chat
            </button>
          </div>
        </aside>

        {/* Chat column */}
        <div className="flex-1 flex flex-col min-w-0">
          <Card padding="none" className="flex-1 flex flex-col overflow-hidden min-h-0">
            {/* Chat header */}
            <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border shrink-0">
              <button
                onClick={() => {
                  if (window.innerWidth < 1024) setMobilePanelOpen(true);
                  else setPanelOpen(!panelOpen);
                }}
                className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground shrink-0"
                aria-label="Toggle conversations"
              >
                {panelOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>

              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate leading-tight">
                    {activeConv?.title || 'CareerOS Agent'}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-tight flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-success inline-block" />
                    {isTyping ? 'Thinking…' : 'Ready'}
                  </p>
                </div>
              </div>

              <button
                onClick={newConversation}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto min-h-0">
              <div className="max-w-3xl mx-auto">
                {!hasMessages ? (
                  /* Empty state */
                  <div className="flex flex-col items-center justify-center py-14 px-4">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                      <Sparkles className="w-7 h-7 text-primary" />
                    </div>
                    <h1 className="text-xl font-semibold text-foreground mb-1 text-center">
                      {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
                    </h1>
                    <p className="text-sm text-muted-foreground mb-7 text-center max-w-md">
                      Ask me anything about your job search. I can read and update your
                      applications, tasks, companies and events.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl mb-8">
                      {SUGGESTIONS.map(s => (
                        <button
                          key={s.label}
                          onClick={() => startFromSuggestion(s.label)}
                          className="group flex items-center gap-2.5 text-left text-sm px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted/50 hover:border-primary/40 transition-all"
                        >
                          <s.icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                          <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                            {s.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {CAPABILITIES.map(c => (
                        <span
                          key={c.label}
                          className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-muted text-muted-foreground"
                        >
                          <c.icon className="w-3 h-3" />
                          {c.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Message thread */
                  <div className="py-4">
                    {activeConv!.messages.map((msg, idx) => {
                      const isUser = msg.role === 'user';
                      const isLast = idx === lastAssistantIdx;
                      const showDay =
                        idx === 0 ||
                        formatDay(activeConv!.messages[idx - 1].timestamp) !==
                          formatDay(msg.timestamp);

                      return (
                        <React.Fragment key={msg.id}>
                          {showDay && (
                            <div className="flex justify-center py-3">
                              <span className="text-[11px] font-medium text-muted-foreground px-2.5 py-1 rounded-full bg-muted">
                                {formatDay(msg.timestamp)}
                              </span>
                            </div>
                          )}

                          <div
                            className={`group flex gap-3 px-4 py-2.5 ${
                              isUser ? 'bg-muted/30' : ''
                            }`}
                          >
                            {/* Avatar */}
                            {isUser ? (
                              <div className="w-7 h-7 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                                {userInitials}
                              </div>
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                                <Bot className="w-4 h-4" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-[13px] font-semibold text-foreground">
                                  {isUser ? 'You' : 'Agent'}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  {formatTime(msg.timestamp)}
                                </span>
                              </div>

                              <MessageContent content={msg.content} />

                              {/* Message actions */}
                              <div className="flex items-center gap-1 mt-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  onClick={() => copyMessage(msg)}
                                  className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                  aria-label="Copy message"
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="w-3.5 h-3.5 text-success" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                {!isUser && isLast && (
                                  <button
                                    onClick={regenerateLast}
                                    className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                    aria-label="Regenerate response"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}

                    {isTyping && (
                      <div className="flex gap-3 px-4 py-2.5">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Bot className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[13px] font-semibold text-foreground">Agent</span>
                          <div className="mt-1.5">
                            <TypingDots />
                          </div>
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>
            </div>

            {/* Composer */}
            <div className="border-t border-border shrink-0 bg-card">
              <div className="max-w-3xl mx-auto px-4 py-3">
                <div className="flex items-end gap-2 rounded-xl border border-input bg-muted px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                  <textarea
                    ref={inputRef}
                    value={inputValue}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask me anything about your career…"
                    rows={1}
                    className="flex-1 bg-transparent text-sm text-foreground placeholder-muted-foreground/70 resize-none outline-none py-1.5 max-h-[180px] leading-relaxed"
                  />
                  {isTyping ? (
                    <button
                      onClick={() => {
                        if (replyTimer.current) clearTimeout(replyTimer.current);
                        setIsTyping(false);
                      }}
                      className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors shrink-0"
                      aria-label="Stop generating"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      onClick={() => sendMessage()}
                      disabled={!inputValue.trim()}
                      className="p-2 rounded-lg bg-primary text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all hover:bg-primary/90 shrink-0"
                      aria-label="Send message"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-center text-muted-foreground mt-2">
                  <kbd className="px-1 py-0.5 rounded border border-border bg-muted font-mono text-[10px]">
                    Enter
                  </kbd>{' '}
                  to send ·{' '}
                  <kbd className="px-1 py-0.5 rounded border border-border bg-muted font-mono text-[10px]">
                    Shift + Enter
                  </kbd>{' '}
                  for a new line
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={!!deleteConvId}
        onClose={() => setDeleteConvId(null)}
        onConfirm={() => deleteConvId && deleteConversation(deleteConvId)}
        title="Delete conversation"
        description="This will permanently remove this conversation and all its messages. This action cannot be undone."
      />
    </DashboardLayout>
  );
}
