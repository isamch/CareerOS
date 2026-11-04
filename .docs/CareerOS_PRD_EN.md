# 🚀 CareerOS — Product Requirements Document (PRD)

> **Architecture note (2026):** the shipped application uses **Next.js 16 (App Router) + TypeScript + Supabase Auth/Postgres/Storage** with Row Level Security. Sections below that describe SQLite, Prisma, bcrypt or NextAuth are historical planning notes and are **not** part of the implementation. Passwords are managed by Supabase Auth, and the admin role is assigned through `public.profiles.role`.


> **Version:** v1.0.0 | **Date:** March 2026 | **Status:** In Development

---

## 📋 Table of Contents

1. [Product Overview](#-product-overview)
2. [Problem & Solution](#-problem--solution)
3. [Target Users](#-target-users)
4. [Roles & Permissions](#-roles--permissions)
5. [Core Features](#-core-features)
6. [Data Models — SQLite Schema](#-data-models--sqlite-schema)
7. [Full Tech Stack](#-full-tech-stack)
8. [Project Structure](#-project-structure)
9. [API Routes](#-api-routes)
10. [MVP Scope](#-mvp-scope)
11. [Development Plan](#-development-plan--2-weeks)
12. [UX Requirements](#-ux-requirements)
13. [Security & Authentication](#-security--authentication)
14. [Future Roadmap & Monetization](#-future-roadmap--monetization)
15. [Success Metrics & Risks](#-success-metrics--risks)

---

## 🎯 Product Overview

### Vision
Build a comprehensive platform that helps individuals manage their professional career in a smart and organized way — from tracking job applications to achieving career goals.

### Mission
Empower users to take full control of their job search journey by combining **Tracking + Planning + Productivity + Analytics** into one unified system.

### What is CareerOS?
CareerOS is a personal career management SaaS platform that brings together:
- Job application tracking
- Resume (CV) management
- Career planning & goal setting
- Calendar & reminders
- Comprehensive analytics dashboard

---

## ❗ Problem & Solution

### The Problem
Job seekers struggle with:

| Problem | Impact |
|---------|--------|
| Losing track of multiple job applications | Missed opportunities and duplicated effort |
| Messy management of CV versions | Sending wrong versions to companies |
| Forgetting follow-ups and interviews | Losing important opportunities |
| Lack of structured planning | No clear direction in the job search |
| No progress indicators | Loss of motivation and focus |

### The Solution
CareerOS provides:

- ✅ **Centralized system** to track all applications
- ✅ **Smart CV management** for multiple versions
- ✅ **Reminders & smart alerts** for follow-ups
- ✅ **Goals system** with clear timelines
- ✅ **Analytics dashboard** with comprehensive stats

---

## 👤 Target Users

### Primary Users
- 👨‍💻 Junior Developers
- 🎓 Recent Graduates
- 🔍 First-time job seekers

### Secondary Users
- 🧑‍💼 Freelancers
- 🔄 Career Switchers
- 📈 Mid-level professionals looking for new opportunities

---

## 🔐 Roles & Permissions

### Available Roles

```
ADMIN  →  Full access + user management
USER   →  Full access to their own data only
```

---

### 👑 ADMIN Role

#### Pre-seeded Admin Credentials

```
Email:     isamchajia@gmail.com
Password:  <redacted-see-supabase>
Role:      ADMIN
```

> ⚠️ **Note:** The Admin account is created automatically when running `prisma seed`. The password is hashed with bcrypt before being stored in the database.

#### Admin Permissions

| Page | Permissions |
|------|-------------|
| **Admin Dashboard** | View statistics for all users |
| **User Management** | View / Edit / Suspend / Delete any user |
| **View any user's data** | Access applications, goals, and tasks of any user |
| **System Management** | Monitor app health and global statistics |
| **All USER features** | Admin has everything a regular user has |

#### Admin-exclusive Pages

```
/admin                    → Admin Dashboard
/admin/users              → All users list
/admin/users/[id]         → Specific user details
/admin/stats              → Full system statistics
```

---

### 👤 USER Role (Regular User)

#### How to Register
- User visits the site → clicks **"Get Started Free"**
- Fills in: Name + Email + Password
- Automatically assigned `role: "USER"`
- Immediately sees **pre-loaded Demo Data** upon login

#### User Permissions

| Feature | Permission |
|---------|------------|
| Job Applications | Create / Edit / Delete their own only |
| Companies | Create / Edit / Delete their own only |
| CVs | Upload / Rename / Delete their own files only |
| Tasks | Full management of their own tasks only |
| Goals | Create and track their personal goals |
| Calendar | View and manage their own events only |
| Notifications | See their own notifications only |
| Profile | Edit their own personal data only |

> 🔒 **Security Rule:** Every API query is filtered by `WHERE user_id = currentUser.id` — users can never see each other's data.

---

## 🧱 Core Features

### 🏢 5.1 Companies Management

**Purpose:** Store and manage all companies the user interacts with.

**Features:**
- Create / Edit / Delete a company
- Store: Name, Location, Website, Notes
- Contacts: HR email, LinkedIn profile
- Advanced search & filtering

**Company Fields:**
```
name        → Company name (required)
location    → City / Country
website     → Company website
hr_email    → Recruiting email
linkedin    → LinkedIn profile URL
notes       → Free-text notes
```

---

### 📄 5.2 CV Management

**Purpose:** Manage multiple versions of the user's resume.

**Features:**
- Upload PDF files
- Rename and delete CVs
- Link a specific CV to a job application
- View usage history

**Technical Note:**
> Files are stored in `/public/uploads/cvs/` on Hostinger. Future: Cloud Storage (S3 / Cloudinary).

---

### 📋 5.3 Job Applications *(Core Module)*

**Purpose:** Track all job applications in a structured way.

**Application Lifecycle:**
```
Applied → Interview → Offer → Accepted
                   ↘ Rejected
```

**Application Fields:**
```
company_id    → Linked company
position      → Job title
status        → Applied / Interview / Rejected / Accepted / Offer
cv_id         → Resume used
applied_at    → Application date
notes         → Interview notes
salary_range  → Expected salary range
source        → Job source (LinkedIn / Indeed / Direct)
```

---

### 📅 5.4 Calendar & Events

**Purpose:** Time-based visual overview of all user activities.

**Event Types:**
```
INTERVIEW   → Job interview
TASK        → Scheduled task
REMINDER    → Follow-up reminder
DEADLINE    → Application deadline
```

**Features:**
- Monthly and weekly calendar views
- Click event → view full details
- Link events to a job application or task

---

### ✅ 5.5 Task Management

**Purpose:** Help users stay productive during their job search.

**Task Types:**
```
LEARNING     → Learning a new skill
APPLYING     → Applying to a job
PREPARATION  → Preparing for an interview
NETWORKING   → Expanding professional network
OTHER        → Other
```

**Task Lifecycle:**
```
TODO → IN_PROGRESS → DONE
```

---

### 🎯 5.6 Goals System

**Purpose:** Help users define and achieve career goals.

**Goal Examples:**
```
"Apply to 50 jobs"        → target: 50, linked: applications
"Get 5 interviews"        → target: 5,  linked: interviews
"Complete 3 courses"      → target: 3,  linked: tasks(LEARNING)
```

**Smart Behavior:**
- System automatically tracks progress based on real data
- Goals are linked to applications and tasks
- Goal statuses: `ACTIVE` / `COMPLETED` / `FAILED`

---

### 🔔 5.7 Smart Notification System

**Purpose:** Keep the user informed, motivated, and on track.

**Notification Types:**

| Type | Example |
|------|---------|
| ⏰ Reminder | "You have an interview tomorrow at 10:00 AM" |
| 📊 Insight | "You haven't applied to any job this week" |
| 🎯 Goal | "You've reached 50% of your goal" |
| 🚀 Motivation | "Great job! 5 applications today" |

---

### 📊 5.8 Dashboard

**Components:**
```
┌─────────────────────────────────────────────┐
│  Total Applications  │  Interviews  │  Success Rate │
├─────────────────────────────────────────────┤
│  Chart: Applications over last 30 days       │
├─────────────────────────────────────────────┤
│  Active Goals Progress                       │
├─────────────────────────────────────────────┤
│  Upcoming Events (this week)                 │
├─────────────────────────────────────────────┤
│  Latest Job Applications                     │
└─────────────────────────────────────────────┘
```

---

### 👤 5.9 User Profile

**Fields:**
```
name          → Full name
email         → Email (cannot be changed)
career_field  → Professional field (Frontend / Backend / ...)
bio           → Short bio
timezone      → User's timezone
avatar        → Profile picture
notifications → Notification preferences
```

---

### 🔐 5.10 Authentication

**Features:**
- Sign up (Register)
- Sign in (Login)
- Sign out (Logout)
- Session management via JWT
- Password protection with bcrypt

---

## 🗄️ Data Models — SQLite Schema

### Full Schema (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

// ─── USERS ────────────────────────────────────────────
model User {
  id            String    @id @default(cuid())
  name          String
  email         String    @unique
  password      String                        // hashed with bcrypt
  role          Role      @default(USER)
  career_field  String?
  bio           String?
  avatar        String?
  timezone      String    @default("Africa/Casablanca")
  created_at    DateTime  @default(now())
  updated_at    DateTime  @updatedAt

  // Relations
  companies     Company[]
  cvs           CV[]
  applications  Application[]
  tasks         Task[]
  events        Event[]
  goals         Goal[]
  notifications Notification[]
}

enum Role {
  ADMIN
  USER
}

// ─── COMPANIES ────────────────────────────────────────
model Company {
  id          String    @id @default(cuid())
  user_id     String
  name        String
  location    String?
  website     String?
  hr_email    String?
  linkedin    String?
  notes       String?
  created_at  DateTime  @default(now())
  updated_at  DateTime  @updatedAt

  user         User          @relation(fields: [user_id], references: [id], onDelete: Cascade)
  applications Application[]
}

// ─── CVs ──────────────────────────────────────────────
model CV {
  id          String    @id @default(cuid())
  user_id     String
  name        String
  file_path   String
  created_at  DateTime  @default(now())

  user         User          @relation(fields: [user_id], references: [id], onDelete: Cascade)
  applications Application[]
}

// ─── APPLICATIONS ─────────────────────────────────────
model Application {
  id           String            @id @default(cuid())
  user_id      String
  company_id   String
  cv_id        String?
  position     String
  status       ApplicationStatus @default(APPLIED)
  salary_range String?
  source       String?
  notes        String?
  applied_at   DateTime          @default(now())
  updated_at   DateTime          @updatedAt

  user    User    @relation(fields: [user_id], references: [id], onDelete: Cascade)
  company Company @relation(fields: [company_id], references: [id])
  cv      CV?     @relation(fields: [cv_id], references: [id])
  events  Event[]
}

enum ApplicationStatus {
  APPLIED
  INTERVIEW
  OFFER
  ACCEPTED
  REJECTED
}

// ─── TASKS ────────────────────────────────────────────
model Task {
  id          String     @id @default(cuid())
  user_id     String
  title       String
  description String?
  type        TaskType   @default(OTHER)
  status      TaskStatus @default(TODO)
  due_date    DateTime?
  created_at  DateTime   @default(now())
  updated_at  DateTime   @updatedAt

  user   User    @relation(fields: [user_id], references: [id], onDelete: Cascade)
  events Event[]
}

enum TaskType {
  LEARNING
  APPLYING
  PREPARATION
  NETWORKING
  OTHER
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

// ─── EVENTS ───────────────────────────────────────────
model Event {
  id             String    @id @default(cuid())
  user_id        String
  title          String
  type           EventType
  date           DateTime
  description    String?
  application_id String?
  task_id        String?
  created_at     DateTime  @default(now())

  user        User         @relation(fields: [user_id], references: [id], onDelete: Cascade)
  application Application? @relation(fields: [application_id], references: [id])
  task        Task?        @relation(fields: [task_id], references: [id])
}

enum EventType {
  INTERVIEW
  TASK
  REMINDER
  DEADLINE
}

// ─── GOALS ────────────────────────────────────────────
model Goal {
  id            String     @id @default(cuid())
  user_id       String
  title         String
  target_value  Int
  current_value Int        @default(0)
  deadline      DateTime?
  status        GoalStatus @default(ACTIVE)
  linked_to     String?    // "applications" | "interviews" | "tasks"
  created_at    DateTime   @default(now())
  updated_at    DateTime   @updatedAt

  user User @relation(fields: [user_id], references: [id], onDelete: Cascade)
}

enum GoalStatus {
  ACTIVE
  COMPLETED
  FAILED
}

// ─── NOTIFICATIONS ────────────────────────────────────
model Notification {
  id         String           @id @default(cuid())
  user_id    String
  type       NotificationType
  title      String
  message    String
  is_read    Boolean          @default(false)
  created_at DateTime         @default(now())

  user User @relation(fields: [user_id], references: [id], onDelete: Cascade)
}

enum NotificationType {
  REMINDER
  INSIGHT
  GOAL
  MOTIVATION
  SYSTEM
}
```

---

### Seed Data (prisma/seed.ts)

```typescript
// prisma/seed.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // ─── Admin Account ────────────────────────────────────
  const hashedPassword = await bcrypt.hash('<redacted-see-supabase>', 12)

  await prisma.user.upsert({
    where: { email: 'isamchajia@gmail.com' },
    update: {},
    create: {
      name: 'Isam Chajia',
      email: 'isamchajia@gmail.com',
      password: hashedPassword,
      role: 'ADMIN',
      career_field: 'Full Stack Developer',
      timezone: 'Africa/Casablanca',
    },
  })

  console.log('✅ Admin account created: isamchajia@gmail.com')

  // ─── Demo Companies ───────────────────────────────────
  const adminUser = await prisma.user.findUnique({
    where: { email: 'isamchajia@gmail.com' }
  })

  const companies = await Promise.all([
    prisma.company.create({ data: { user_id: adminUser!.id, name: 'Google', location: 'Mountain View, CA', website: 'https://google.com', hr_email: 'careers@google.com' } }),
    prisma.company.create({ data: { user_id: adminUser!.id, name: 'Meta', location: 'Menlo Park, CA', website: 'https://meta.com' } }),
    prisma.company.create({ data: { user_id: adminUser!.id, name: 'Vercel', location: 'Remote', website: 'https://vercel.com' } }),
  ])

  // ─── Demo Applications ────────────────────────────────
  await prisma.application.createMany({
    data: [
      { user_id: adminUser!.id, company_id: companies[0].id, position: 'Frontend Developer', status: 'INTERVIEW' },
      { user_id: adminUser!.id, company_id: companies[1].id, position: 'React Engineer', status: 'APPLIED' },
      { user_id: adminUser!.id, company_id: companies[2].id, position: 'Full Stack Engineer', status: 'OFFER' },
    ]
  })

  console.log('✅ Demo data seeded successfully')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

---

## ⚙️ Full Tech Stack

### Frontend

| Technology | Version | Usage |
|------------|---------|-------|
| **Next.js** | 14+ | Core framework — App Router |
| **React** | 18+ | UI library |
| **TypeScript** | 5+ | Full type safety |
| **Tailwind CSS** | 3+ | Full styling |
| **shadcn/ui** | Latest | Ready-made UI components |
| **Framer Motion** | 11+ | Animations & transitions |
| **Recharts** | 2+ | Charts & data visualization |
| **React Hook Form** | 7+ | Form management |
| **Zod** | 3+ | Validation schemas |
| **date-fns** | 3+ | Date manipulation |
| **lucide-react** | Latest | Icons |
| **next-themes** | Latest | Dark mode |
| **sonner** | Latest | Toast notifications |
| **@dnd-kit/core** | Latest | Drag & Drop for tasks |

### Backend

| Technology | Version | Usage |
|------------|---------|-------|
| **Next.js API Routes** | 14+ | Full API (Server Actions + Route Handlers) |
| **Prisma ORM** | 5+ | SQLite interaction layer |
| **SQLite** | 3+ | Database — single file `dev.db` |
| **better-sqlite3** | Latest | Direct SQLite driver |
| **bcryptjs** | Latest | Password hashing |
| **jose** | Latest | JWT — create & verify tokens |
| **cookies-next** | Latest | Secure cookie management |
| **sharp** | Latest | Image processing & compression |

### DevOps & Tooling

| Technology | Usage |
|------------|-------|
| **Hostinger (Node.js VPS)** | Hosting & deployment |
| **PM2** | Node.js process management on server |
| **ESLint** | Code quality |
| **Prettier** | Code formatting |
| **Husky** | Git hooks |

### Full Setup Commands

```bash
# 1. Create the project
npx create-next-app@latest careeros --typescript --tailwind --app --src-dir

# 2. Install all packages
npm install prisma @prisma/client better-sqlite3
npm install bcryptjs jose cookies-next
npm install @hookform/resolvers react-hook-form zod
npm install recharts framer-motion date-fns
npm install lucide-react next-themes sonner
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install sharp

# Dev dependencies
npm install -D @types/bcryptjs @types/better-sqlite3

# 3. Install shadcn/ui
npx shadcn@latest init

# 4. Initialize Prisma with SQLite
npx prisma init --datasource-provider sqlite

# 5. Push schema to database
npx prisma db push

# 6. Run seed (creates Admin + Demo Data)
npx prisma db seed
```

---

## 📁 Project Structure

```
careeros/
├── prisma/
│   ├── schema.prisma          ← Database schema definition
│   ├── seed.ts                ← Initial data (Admin + Demo)
│   └── dev.db                 ← SQLite file (auto-created)
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── register/
│   │   │       └── page.tsx
│   │   │
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx     ← Layout with Sidebar
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── applications/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── companies/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── cvs/
│   │   │   │   └── page.tsx
│   │   │   ├── tasks/
│   │   │   │   └── page.tsx
│   │   │   ├── calendar/
│   │   │   │   └── page.tsx
│   │   │   ├── goals/
│   │   │   │   └── page.tsx
│   │   │   ├── notifications/
│   │   │   │   └── page.tsx
│   │   │   └── profile/
│   │   │       └── page.tsx
│   │   │
│   │   ├── admin/             ← Admin-only pages
│   │   │   ├── layout.tsx     ← Verifies role === ADMIN
│   │   │   ├── page.tsx       ← Admin Dashboard
│   │   │   ├── users/
│   │   │   │   ├── page.tsx   ← All users list
│   │   │   │   └── [id]/page.tsx
│   │   │   └── stats/
│   │   │       └── page.tsx
│   │   │
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── register/route.ts
│   │       │   ├── login/route.ts
│   │       │   └── logout/route.ts
│   │       ├── applications/route.ts
│   │       ├── applications/[id]/route.ts
│   │       ├── companies/route.ts
│   │       ├── cvs/route.ts
│   │       ├── tasks/route.ts
│   │       ├── events/route.ts
│   │       ├── goals/route.ts
│   │       ├── notifications/route.ts
│   │       └── admin/
│   │           ├── users/route.ts
│   │           └── stats/route.ts
│   │
│   ├── components/
│   │   ├── ui/                ← shadcn components
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── MobileNav.tsx
│   │   ├── dashboard/
│   │   │   ├── StatsCards.tsx
│   │   │   ├── ApplicationsChart.tsx
│   │   │   └── GoalsProgress.tsx
│   │   ├── applications/
│   │   │   ├── ApplicationCard.tsx
│   │   │   ├── ApplicationForm.tsx
│   │   │   └── StatusBadge.tsx
│   │   └── shared/
│   │       ├── EmptyState.tsx
│   │       ├── LoadingSkeleton.tsx
│   │       └── ConfirmDialog.tsx
│   │
│   ├── lib/
│   │   ├── prisma.ts          ← Prisma Client Singleton
│   │   ├── auth.ts            ← JWT helpers
│   │   ├── validations.ts     ← Zod Schemas
│   │   └── utils.ts           ← Helper functions
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useNotifications.ts
│   │
│   ├── types/
│   │   └── index.ts           ← TypeScript types
│   │
│   └── middleware.ts          ← Route protection via JWT
│
├── public/
│   └── uploads/
│       └── cvs/               ← Uploaded CV files
│
├── .env.local
├── next.config.js
└── package.json
```

---

## 🔌 API Routes

### Auth

| Method | Endpoint | Description | Role |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | Public |
| POST | `/api/auth/login` | User login | Public |
| POST | `/api/auth/logout` | User logout | Authenticated |

### Applications

| Method | Endpoint | Description | Role |
|--------|----------|-------------|------|
| GET | `/api/applications` | Get user's applications | USER |
| POST | `/api/applications` | Create new application | USER |
| GET | `/api/applications/[id]` | Get application details | USER |
| PATCH | `/api/applications/[id]` | Update application | USER |
| DELETE | `/api/applications/[id]` | Delete application | USER |

### Companies / Tasks / Goals / Events

> Same pattern — GET / POST / PATCH / DELETE, all filtered by `user_id`

### Admin Routes

| Method | Endpoint | Description | Role |
|--------|----------|-------------|------|
| GET | `/api/admin/users` | All users list | ADMIN |
| GET | `/api/admin/users/[id]` | Specific user details | ADMIN |
| PATCH | `/api/admin/users/[id]` | Edit user | ADMIN |
| DELETE | `/api/admin/users/[id]` | Delete user | ADMIN |
| GET | `/api/admin/stats` | System statistics | ADMIN |

---

## 🎯 MVP Scope

### ✅ Included in MVP

- [x] Full authentication system (Register / Login / Logout)
- [x] Admin account auto-seeded in the database
- [x] Admin panel for user management
- [x] Companies management (full CRUD)
- [x] Job applications (full CRUD + status flow)
- [x] CV management (upload + link to applications)
- [x] Task management
- [x] Goals system (basic)
- [x] Dashboard with Charts
- [x] Basic notifications
- [x] User profile
- [x] Dark Mode
- [x] Responsive Design

### ❌ Excluded from MVP (Future)

- [ ] AI-powered CV analysis
- [ ] Auto cover letter generation
- [ ] LinkedIn / Indeed integration
- [ ] Push notifications
- [ ] Mobile app
- [ ] Advanced analytics

---

## 📅 Development Plan — 2 Weeks

### Week 1

| Day | Task |
|-----|------|
| 1 | Project setup + Prisma + SQLite + `.env` config |
| 2 | Auth: Register / Login / JWT / Middleware |
| 3 | Prisma Seed: Admin account + Demo data |
| 4 | Dashboard: Stats cards + Charts |
| 5 | Companies management (full CRUD) |
| 6 | Job applications (full CRUD + status flow) |
| 7 | CV management (upload + link to applications) |

### Week 2

| Day | Task |
|-----|------|
| 8 | Task management + Kanban Board |
| 9 | Calendar + Events |
| 10 | Goals system + progress tracking |
| 11 | Notifications + User profile |
| 12 | Admin Panel: user management + statistics |
| 13 | UI polish + Dark Mode + Responsive |
| 14 | Deploy to Hostinger + final testing |

---

## 🎨 UX Requirements

### Design Principles
- Clean and minimal UI — inspired by **Notion** and **Linear**
- Fast navigation with minimal loading
- **Responsive** design — works on mobile and desktop
- Full **Dark Mode** support
- Loading states (Skeletons) and empty states handled gracefully
- Clear and helpful error messages

### Suggested Color Palette

```css
/* Light Mode */
--background: #ffffff;
--foreground: #0f172a;
--primary:    #6c63ff;
--accent:     #e94560;
--muted:      #f1f5f9;

/* Dark Mode */
--background: #0f172a;
--foreground: #f8fafc;
--primary:    #818cf8;
--accent:     #f43f5e;
--muted:      #1e293b;
```

---

## 🔒 Security & Authentication

### JWT Flow

```
1. Login
   POST /api/auth/login
   → Verify email and password (bcrypt.compare)
   → Generate JWT Token (jose)
   → Store Token in httpOnly Cookie

2. Route Protection (middleware.ts)
   → Read JWT from Cookie
   → Verify signature
   → Check role for /admin access

3. API Route Protection
   → Every route calls getCurrentUser()
   → Data is filtered by user_id
```

### Environment Variables (.env.local)

```env
# Database
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="your-super-secret-key-here-minimum-32-chars"
JWT_EXPIRES_IN="7d"

# App
NEXT_PUBLIC_APP_URL="https://careeros.com"
NODE_ENV="production"
```

---

## 🚀 Future Roadmap & Monetization

### Future Enhancements

| Feature | Priority |
|---------|----------|
| AI-powered CV analysis | 🔴 High |
| Auto cover letter generation | 🔴 High |
| LinkedIn API integration | 🟡 Medium |
| Job scraping from Indeed | 🟡 Medium |
| Push notifications | 🟡 Medium |
| Mobile app (React Native) | 🟢 Low |

### Monetization Strategy

```
Free Plan
├── Up to 20 job applications
├── 2 CV versions
├── 3 active goals
└── Basic tracking

Pro Plan — $9/month
├── Unlimited applications
├── Unlimited CVs
├── Unlimited goals
├── Advanced analytics
├── Smart notifications
└── AI tools
```

---

## 📊 Success Metrics & Risks

### Success Metrics (KPIs)

| Metric | Target |
|--------|--------|
| Daily Active Users (DAU) | 50+ in the first month |
| Tracked applications | 500+ in the first month |
| Goal completion rate | 40%+ |
| User retention rate | 60%+ after one week |
| API response time | < 200ms |

### Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Feature overload | Strict focus on MVP scope |
| Poor UX | Test with real users early |
| SQLite performance at scale | Pagination + Database Indexes |
| Data security | JWT + bcrypt + Zod Validation |
| Data loss on Hostinger | Regular automated backups |

---

## 🔥 Final Note

> This is not just a project — **this is a real SaaS product** that you can:
> - ✅ Show to recruiters as proof of your skills
> - ✅ Launch for real users
> - ✅ Monetize and generate income from

**Full Stack:**
`Next.js 14` + `TypeScript` + `Prisma` + `SQLite` + `Tailwind CSS` + `shadcn/ui` + `JWT Auth` + `Hostinger`

---

*Last updated: March 2026 | CareerOS v1.0.0*
