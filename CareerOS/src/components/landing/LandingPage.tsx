'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileText,
  KanbanSquare,
  Lock,
  Moon,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Applications',
    description:
      'Every application in one pipeline: Applied, Interview, Offer, Accepted or Rejected.',
  },
  {
    icon: Building2,
    title: 'Companies & contacts',
    description:
      'Keep company research, HR emails, hiring managers and conversation history together.',
  },
  {
    icon: FileText,
    title: 'CV versions',
    description:
      'Store tailored CVs privately and link the right version to each application.',
  },
  {
    icon: KanbanSquare,
    title: 'Tasks & projects',
    description:
      'A drag-and-drop board for learning, preparation, networking and follow-ups.',
  },
  {
    icon: Target,
    title: 'Goals',
    description:
      'Set measurable targets and watch progress update from your real activity.',
  },
  {
    icon: CalendarDays,
    title: 'Calendar',
    description:
      'Interviews, deadlines, reminders and prep notes on a single timeline.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description:
      'See response rates, interview conversion and momentum at a glance.',
  },
  {
    icon: Bot,
    title: 'AI copilot',
    description:
      'Ask in plain language to update applications, plan tasks and review your pipeline.',
  },
];

const STATUSES = [
  { label: 'Applied', count: 12, color: 'bg-primary' },
  { label: 'Interview', count: 4, color: 'bg-amber-500' },
  { label: 'Offer', count: 2, color: 'bg-success' },
];

const STEPS = [
  {
    title: 'Capture every opportunity',
    description:
      'Log applications, companies and contacts in seconds so nothing slips away.',
  },
  {
    title: 'Prepare with focus',
    description:
      'Plan tasks, attach CV versions and schedule interviews with prep notes.',
  },
  {
    title: 'Track and follow up',
    description:
      'Statuses, reminders and notifications keep your pipeline moving forward.',
  },
  {
    title: 'Land the offer',
    description:
      'Review analytics, spot what works and negotiate with confidence.',
  },
];

export function LandingPage() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/25">
              <Rocket className="h-5 w-5" />
            </span>
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-xl font-bold text-transparent">
              CareerOS
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#workflow" className="transition-colors hover:text-foreground">
              Workflow
            </a>
            <a href="#copilot" className="transition-colors hover:text-foreground">
              AI Copilot
            </a>
            <a href="#security" className="transition-colors hover:text-foreground">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-input text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/login"
              className="hidden h-9 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-32 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
            <div className="absolute right-[-120px] top-40 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-24">
            <div className="animate-slideUp">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                Your entire job search, one workspace
              </span>
              <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Land your next role with a{' '}
                <span className="bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
                  career command center
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                CareerOS replaces scattered spreadsheets with one clean dashboard for
                applications, CVs, tasks, interviews and goals — with an AI copilot that
                works directly on your real data.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30"
                >
                  Start tracking for free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-input bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  Sign in to your account
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Free to use
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Private by default
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Works on every device
                </span>
              </div>
            </div>

            <div className="relative animate-fadeIn">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-primary/20 via-transparent to-accent/20 blur-2xl" />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
                <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-3">
                  <span className="h-3 w-3 rounded-full bg-red-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                  <span className="ml-3 text-xs font-medium text-muted-foreground">
                    CareerOS · Dashboard
                  </span>
                </div>

                <div className="grid grid-cols-[64px_1fr] sm:grid-cols-[148px_1fr]">
                  <div className="border-r border-border bg-muted/30 p-3">
                    <div className="mb-4 hidden items-center gap-2 sm:flex">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
                        <Rocket className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-sm font-bold">CareerOS</span>
                    </div>
                    <div className="space-y-1.5">
                      {['Dashboard', 'Applications', 'Companies', 'Tasks', 'Calendar', 'Goals'].map(
                        (item, index) => (
                          <div
                            key={item}
                            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                              index === 0
                                ? 'bg-primary/10 text-primary'
                                : 'text-muted-foreground'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                index === 0 ? 'bg-primary' : 'bg-muted-foreground/40'
                              }`}
                            />
                            <span className="hidden text-xs font-medium sm:inline">{item}</span>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold">Good morning, Alex</p>
                        <p className="text-xs text-muted-foreground">
                          Here is your job search this week
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold text-primary">
                        <TrendingUp className="h-3 w-3" />
                        On track
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Applications', value: '24', icon: Briefcase },
                        { label: 'Interviews', value: '6', icon: CalendarDays },
                        { label: 'Offers', value: '2', icon: Target },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl border border-border bg-background p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-medium text-muted-foreground">
                              {stat.label}
                            </span>
                            <stat.icon className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <p className="mt-1.5 text-xl font-bold">{stat.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-border bg-background p-3.5">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold">Pipeline</span>
                        <span className="text-[10px] text-muted-foreground">Last 30 days</span>
                      </div>
                      <div className="flex h-24 items-end gap-2">
                        {[35, 52, 44, 70, 58, 85, 66, 92, 74, 100].map((height, index) => (
                          <div
                            key={index}
                            className="flex-1 rounded-t-md bg-gradient-to-t from-primary/50 to-primary"
                            style={{ height: `${height}%` }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {STATUSES.map((status) => (
                        <div
                          key={status.label}
                          className="rounded-xl border border-border bg-background p-2.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${status.color}`} />
                            <span className="text-[10px] font-medium text-muted-foreground">
                              {status.label}
                            </span>
                          </div>
                          <p className="mt-1 text-lg font-bold">{status.count}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-border bg-muted/30 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Everything you need
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                One system for the whole job search
              </h2>
              <p className="mt-4 text-muted-foreground">
                Stop juggling notes, spreadsheets and calendar reminders. CareerOS brings every
                piece of your search into a single organized flow.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="group rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    <feature.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  How it works
                </span>
                <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  From first application to signed offer
                </h2>
                <p className="mt-4 text-muted-foreground">
                  A simple four-step workflow that keeps your momentum high and your follow-ups
                  on time.
                </p>
                <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm">
                  <Bell className="h-4 w-4 text-primary" />
                  Smart notifications when statuses change or goals complete.
                </div>
              </div>

              <ol className="space-y-3">
                {STEPS.map((step, index) => (
                  <li
                    key={step.title}
                    className="flex gap-4 rounded-xl border border-border bg-card p-5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold">{step.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="copilot" className="border-y border-border bg-muted/30 py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Bot className="h-3.5 w-3.5" />
                AI Copilot
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Your job search, updated by conversation
              </h2>
              <p className="mt-4 text-muted-foreground">
                The built-in copilot understands your real applications, tasks, events and
                goals. Ask for a summary, log an interview or update a status — it only acts
                when you explicitly ask, and it never touches another user&apos;s data.
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {[
                  '“Log my Google interview for Friday at 10am.”',
                  '“Which applications have been waiting over two weeks?”',
                  '“Create a goal to send 50 applications this quarter.”',
                  '“Add a follow-up task for the Stripe role.”',
                ].map((example) => (
                  <li key={example} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span className="text-muted-foreground">{example}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-5">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">CareerOS Copilot</p>
                  <p className="text-[10px] text-muted-foreground">Connected to your workspace</p>
                </div>
              </div>

              <div className="space-y-3 py-4">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-white">
                  Log an interview with Vercel next Tuesday at 2pm and add a prep task.
                </div>
                <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-muted px-4 py-2.5 text-sm">
                  <p className="font-medium">Done.</p>
                  <ul className="mt-2 space-y-1 text-muted-foreground">
                    <li>· Event: Vercel Interview — Tue, 2:00 PM</li>
                    <li>· Task: Prepare for Vercel interview (due Mon)</li>
                  </ul>
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-white">
                  How is my pipeline looking?
                </div>
                <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-muted px-4 py-2.5 text-sm">
                  24 applications · 6 interviews · 2 offers. Response rate is up 18% from last
                  month.
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-input bg-background px-3 py-2">
                <span className="flex-1 text-xs text-muted-foreground">
                  Ask about your job search...
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section id="security" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="grid gap-8 p-8 sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-medium text-success">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Private by design
                  </span>
                  <h2 className="mt-4 text-3xl font-bold tracking-tight">
                    Your career data stays yours
                  </h2>
                  <p className="mt-3 text-muted-foreground">
                    Row-level security on every table, private CV storage and strict per-user
                    isolation. Admin tools are limited to account management and aggregate
                    counts — never your personal notes.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: ShieldCheck,
                      title: 'Row-level security',
                      text: 'Each account can only read and write its own records.',
                    },
                    {
                      icon: Lock,
                      title: 'Private CV bucket',
                      text: 'Files are stored in a private bucket scoped to your user id.',
                    },
                    {
                      icon: Bot,
                      title: 'Scoped AI agent',
                      text: 'The copilot only acts on your data and only when asked.',
                    },
                    {
                      icon: Bell,
                      title: 'You control alerts',
                      text: 'Notification preferences can be toggled at any time.',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-border bg-background p-4"
                    >
                      <item.icon className="h-5 w-5 text-primary" />
                      <h3 className="mt-2.5 text-sm font-semibold">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pb-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-accent p-10 text-center text-white shadow-2xl sm:p-14">
              <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
              <div className="relative">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Ready to take control of your job search?
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-sm text-white/85 sm:text-base">
                  Create your free account and bring your applications, CVs, tasks and goals
                  into one calm, organized workspace.
                </p>
                <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link
                    href="/register"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02]"
                  >
                    Create free account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-12 items-center justify-center rounded-xl border border-white/40 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-muted/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
              <Rocket className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold">CareerOS</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Track applications, prepare smarter and land your next role.
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/login" className="transition-colors hover:text-foreground">
              Sign in
            </Link>
            <Link href="/register" className="transition-colors hover:text-foreground">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
