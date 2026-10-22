# CareerOS (app)

Next.js 16 (App Router) + TypeScript + Tailwind CSS frontend for CareerOS.

The Next.js project lives in this folder; the repo root holds the docs
(`README.md`, `.docs/`, `.ic_agent/`).

## Requirements

- Node.js 22+
- npm 10+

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
│   ├── Providers.tsx   # auth + theme providers
│   └── layout.tsx
├── components/         # reusable UI (ui/, layout/, dashboard/, ...)
├── contexts/           # Auth, Theme
└── lib/                # types, mock data, utils
```
