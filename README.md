# CareerOS

A personal career management platform that helps you track job applications, manage your CV, set career goals, and stay organized throughout your job search — all in one place.

---

## What is CareerOS?

CareerOS combines **tracking + planning + productivity + analytics** into a unified system built for developers, graduates, and anyone actively looking for a job.

Instead of scattered spreadsheets and forgotten follow-ups, CareerOS gives you a clean dashboard to manage everything from your first application to your final offer.

---

## Features

- **Job Applications** — track every application with status flow: Applied → Interview → Offer → Accepted / Rejected
- **Companies** — store company info, HR contacts, and notes
- **CV Management** — upload and manage multiple CV versions, link each one to specific applications
- **Task Manager** — kanban-style task board for learning, preparation, networking
- **Goals System** — set career goals with targets and auto-tracked progress
- **Calendar** — visual timeline for interviews, deadlines, and reminders
- **Smart Notifications** — reminders, insights, and motivation alerts
- **Analytics Dashboard** — charts and stats for your full job search activity
- **Admin Panel** — user management and system statistics
- **AI Agent** — chat copilot (OpenRouter) that reads and updates your real data through tools
- **Dark Mode** — full dark/light mode support
- **Responsive** — works on mobile and desktop

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Animations | Framer Motion |
| Charts | Recharts |
| Icons | Lucide React |
| Auth | Supabase Auth (email + password) |
| Database | Supabase Postgres + Row Level Security |
| Storage | Supabase Storage (private `cvs` bucket) |
| AI | OpenRouter via Vercel AI SDK (`ai`, `@ai-sdk/react`) |
| Runtime | Node.js 22+ |

---

## Project Structure

```
CareerOS/
└── CareerOS/
    ├── src/
    │   ├── app/
    │   │   ├── (auth)/         # login, register
    │   │   ├── (dashboard)/    # all main pages
    │   │   ├── admin/          # admin-only pages
    │   │   └── api/agent/      # streaming AI agent endpoint
    │   ├── components/         # reusable UI components
    │   ├── contexts/           # Auth, Theme global state
    │   ├── lib/
    │   │   ├── ai/             # OpenRouter provider + agent tools
    │   │   ├── data/           # typed Supabase data layer
    │   │   └── supabase/       # clients, session proxy, DB types
    │   ├── proxy.ts            # session refresh + route guard
    │   └── supabase/
    │       ├── schema.sql      # tables, triggers, RLS, storage policies
    │       └── seed.sql        # demo data
    ├── package.json
    └── tailwind.config.js
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 22 or newer installed on your machine
- npm 10 or newer
- a Supabase project (free tier is enough)

### 1. Configure environment

```bash
cd CareerOS
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
(Supabase → Project Settings → API). Add `OPENROUTER_API_KEY` only if you want
the AI agent.

### 2. Create the database

Open the Supabase SQL Editor and run, in order:

1. `supabase/schema.sql` — tables, triggers, RLS policies and the private `cvs` bucket
2. `supabase/seed.sql` — optional demo data (requires the auth user described inside the file)

Then create your account from `/register` and promote it to admin:

```sql
update public.profiles set role = 'ADMIN' where email = 'you@example.com';
```

### 3. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available scripts

```bash
npm run dev        # start the dev server
npm run build      # production build
npm run start      # serve the production build
npm run lint       # eslint (src)
npm run typecheck  # tsc --noEmit
```

---

## Roles

| Role | Access |
|------|--------|
| `USER` | Full access to their own data only |
| `ADMIN` | Everything + user management + system stats |

---

## Roadmap

- [x] Authentication (login / register / logout)
- [x] Dashboard with charts
- [x] Companies management
- [x] Job applications tracking
- [x] CV management
- [x] Task manager
- [x] Goals system
- [x] Calendar & events
- [x] Notifications
- [x] Admin panel
- [x] AI agent (OpenRouter tools over real data)
- [ ] AI-powered CV analysis
- [ ] Auto cover letter generation
- [ ] LinkedIn / Indeed integration
- [ ] Mobile app (React Native)

---

## License

MIT
