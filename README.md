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
| Auth | JWT + bcrypt |
| Database | SQLite + Prisma ORM |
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
    │   │   └── admin/          # admin-only pages
    │   ├── components/         # reusable UI components
    │   ├── contexts/           # Auth, Theme global state
    │   └── lib/                # types, utils, helpers
    ├── package.json
    └── tailwind.config.js
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 22 or newer installed on your machine
- npm 10 or newer

### Run locally

```bash
# clone the repo
git clone https://github.com/your-username/careeros.git
cd careeros/CareerOS

# install dependencies
npm install

# start the dev server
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
- [ ] AI-powered CV analysis
- [ ] Auto cover letter generation
- [ ] LinkedIn / Indeed integration
- [ ] Mobile app (React Native)

---

## License

MIT
