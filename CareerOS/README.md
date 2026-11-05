# CareerOS (app)

Next.js 16 (App Router) + TypeScript + Tailwind CSS frontend for CareerOS, backed
by Supabase (Auth, Postgres + RLS, Storage) with an OpenRouter-powered AI agent.

The Next.js project lives in this folder; the repo root holds the docs
(`README.md`, `.docs/`, `.ic_agent/`).

## Requirements

- Node.js 22+
- npm 10+

## Environment

```bash
cp .env.example .env.local
```

| Variable | Required | Notes |
|----------|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable (anon) key |
| `OPENROUTER_API_KEY` | for the agent | Server-only, never exposed to the browser |
| `OPENROUTER_MODEL` | no | Defaults to the free `nvidia/nemotron-3.5-lightning:free` model |

## Database setup

Run in the Supabase SQL Editor, in order:

1. `supabase/schema.sql`
2. `supabase/seed.sql` (optional demo data)

Then create your account via `/register` and promote it if needed:

```sql
update public.profiles set role = 'ADMIN' where email = 'you@example.com';
```

## Run locally

```bash
npm install
npm run dev
```

App: [http://localhost:3000](http://localhost:3000)

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint over `src` |
| `npm run typecheck` | `tsc --noEmit` |

## Structure

```
src/
├── app/                # routes (App Router)
│   ├── (auth)/         # login, register
│   ├── (dashboard)/    # main pages
│   ├── admin/          # admin-only pages
│   ├── api/agent/      # streaming AI agent endpoint
│   ├── Providers.tsx   # auth + theme providers
│   └── layout.tsx
├── components/         # reusable UI (ui/, layout/, dashboard/, ...)
├── contexts/           # Auth, Theme
├── lib/
│   ├── ai/             # OpenRouter provider + agent tools
│   ├── data/           # typed data layer
│   ├── hooks/          # useAsyncData
│   └── supabase/       # clients, session proxy, DB types
├── proxy.ts            # session refresh + route guard
└── supabase/           # schema.sql, seed.sql
```
