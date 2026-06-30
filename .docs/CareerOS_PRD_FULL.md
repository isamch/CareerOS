# CareerOS — Product Requirements Document (PRD)

> **Project:** CareerOS
> **Version:** 1.0.0
> **Document:** Full product requirements and feature map
> **Generated:** 2026-06-30

## 1. Product Overview

CareerOS is a career management web application built as a personal job search assistant. It helps users organize job applications, manage CV versions, track tasks and events, set goals, and review career progress through analytics.

The product is built with a modern React/Next.js frontend, using local mock state for data in the current codebase.

## 2. Vision

Provide a single place for active job seekers and career builders to manage:
- job applications,
- target companies,
- resume versions,
- interview and deadline schedules,
- task workboards,
- career goals,
- notifications,
- profile settings.

## 3. Target Users

Primary:
- junior developers,
- recent graduates,
- active job seekers.

Secondary:
- freelancers,
- career switchers,
- professionals evaluating new opportunities.

## 4. User Roles and Permissions

### Roles
- `ADMIN`
- `USER`

### Admin capabilities
- Access `/admin` pages
- View system statistics
- View all users
- Export user data
- Full user management view

### User capabilities
- Manage personal job applications
- Add and track companies
- Upload / manage CVs
- Create and prioritize tasks
- Create calendar events
- Set and update goals
- See notifications
- Update profile and theme preferences

## 5. App Architecture and Routing

### Root and routing layout
- `/` — root page
  - redirects authenticated users to `/dashboard`
  - redirects unauthenticated users to `/login`

### Auth routes
- `/login` — login page
- `/register` — registration page

### Dashboard routes
- `/dashboard` — main dashboard overview
- `/applications` — applications list and management
- `/applications/new` — create a new application
- `/applications/[id]` — application detail and workspace
- `/companies` — company tracking and management
- `/cvs` — CV management overview
- `/cvs/new` — full CV upload/create screen
- `/cvs/[id]` — CV detail page
- `/calendar` — calendar view of events
- `/calendar/new` — create a new event
- `/calendar/[id]` — event detail and notes
- `/tasks` — task and project board
- `/goals` — goals dashboard and tracking
- `/notifications` — notification center
- `/profile` — account and preferences

### Admin routes
- `/admin` — admin dashboard and user management

## 6. Main Features and User Actions

### 6.1 Authentication
- login with email and password
- register new user
- demo account quick-fill buttons on login
- protected dashboard and admin flows via `AuthContext`
- client-side mock auth stored in `localStorage`

### 6.2 Dashboard
- greeting + date
- quick action buttons:
  - New Application
  - Add Company
  - Create Task
  - Set Goal
- overview widgets:
  - stats cards
  - applications chart
  - goals progress
  - recent applications
  - upcoming events

### 6.3 Applications
#### `/applications`
- view applications in table or grid
- search by position or company
- filter by status tabs
- sort by application date
- add new application modal
- edit application modal
- delete application with confirmation
- change status inline via dropdown
- add custom metadata fields
- fast add new company while creating an application

#### `/applications/new`
- multi-tab form:
  - Core Information
  - Application Details
  - Context & Requirements
- fields:
  - position
  - company selection / new company quick add
  - status
  - source
  - work model
  - salary range
  - applied date
  - notes
  - job description
- default status is `Applied`
- save and cancel controls

#### `/applications/[id]`
- detail workspace for one application
- inline editing of title, notes, status and metadata
- link or fast-add company
- add contacts and methods
- add interview/stage events
- add and delete comments
- delete application
- status pipeline controls

### 6.4 Companies
- search companies
- table / grid view switch
- add new company modal
- edit company details
- delete company with confirmation
- custom fields for company metadata
- comment history for companies
- company analytics summary:
  - target companies
  - active pipeline
  - to apply
  - unique locations

### 6.5 CV Management
- upload CV file simulation
- drag-and-drop upload area
- rename CVs inline
- delete CVs
- preview selection and search
- set default CV
- download CV simulation
- view most used CV and last upload info
- link CV to new applications and related applications list

### 6.6 Calendar & Events
#### `/calendar`
- month calendar view
- list view toggle
- event type filters:
  - Interviews
  - Deadlines
  - Reminders
  - Tasks
- search events
- quick add event modal
- day selection and event list
- navigate to event detail pages
- delete events
- event cards with shortcuts to open and delete

#### `/calendar/new`
- create event form with tabs:
  - Core Information
  - Schedule & Location
  - Details & Context
- fields include:
  - title
  - type
  - priority
  - organizer
  - date/time
  - end date/time
  - location
  - meeting URL
  - duration
  - description
  - preparation notes
  - linked application
- quick date shortcuts: Today / Tomorrow / Next Week / In 2 Weeks

#### `/calendar/[id]`
- event detail workspace
- inline edit title, dates, location, notes, meeting URL
- delete event
- tabs for overview, schedule, notes
- linked application preview
- past/today and type status labels

### 6.7 Tasks and Projects
- project creation, edit, delete
- task creation and quick-add
- board view by status
- list view option
- task selection panel with full details
- comments on tasks
- add and remove custom fields
- task status changes
- manage priority and due dates
- project progress and analytics
- task delete with confirmation

### 6.8 Goals
- view goal metrics:
  - active goals
  - completed goals
  - overall progress
- filter goals by status
- add new goal modal
- edit existing goal
- update progress values
- delete goal
- show due date status (overdue/today/days left)
- circular progress visuals

### 6.9 Notifications
- list notifications by unread/read status
- filter by notification type
- expand notifications to read content
- mark individual notifications read/unread
- mark all read
- select and delete selected notifications
- clear all read notifications
- show unread count and last received time

### 6.10 Profile and Settings
- profile information editing:
  - name
  - career field
  - bio
  - timezone
- notification preferences toggles
- security section with password change inputs
- active sessions UI mock
- appearance theme controls
- dark/light mode toggle via `ThemeContext`
- save changes feedback toast

### 6.11 Admin Dashboard
- view system-wide stats:
  - total users
  - total applications
  - companies tracked
  - system health
- user management table with role display
- admin-only access guard
- CSV export button placeholder

## 7. Data Model Summary

### Entities
- `User`
- `Company`
- `CV`
- `Application`
- `Project`
- `Task`
- `Event`
- `Goal`
- `Notification`
- `Comment`
- `CustomField`
- `ContactMethod`
- `ApplicationContact`
- `Employee`

### Important enums
- `Role`: `ADMIN`, `USER`
- `ApplicationStatus`: `APPLIED`, `INTERVIEW`, `OFFER`, `ACCEPTED`, `REJECTED`
- `TaskType`: `LEARNING`, `APPLYING`, `PREPARATION`, `NETWORKING`, `OTHER`
- `TaskStatus`: `TODO`, `IN_PROGRESS`, `DONE`
- `TaskPriority`: `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- `EventType`: `INTERVIEW`, `TASK`, `REMINDER`, `DEADLINE`
- `EventPriority`: `LOW`, `MEDIUM`, `HIGH`
- `GoalStatus`: `ACTIVE`, `COMPLETED`, `FAILED`
- `NotificationType`: `REMINDER`, `INSIGHT`, `GOAL`, `MOTIVATION`, `SYSTEM`

## 8. Tech Stack

- Framework: Next.js 16 (App Router)
- Language: TypeScript
- Styling: Tailwind CSS
- Animations: Framer Motion
- Icons: Lucide React
- Charts: Recharts
- State: React hooks + local state
- Authentication mock: `localStorage`
- Hosting/containerization support: `Docker` / `docker-compose`

## 9. Project Structure

```
CareerOS/
  Dockerfile
  package.json
  tsconfig.json
  tailwind.config.js
  src/
    app/
      page.tsx
      layout.tsx
      Providers.tsx
      (auth)/
        layout.tsx
        login/page.tsx
        register/page.tsx
      (dashboard)/
        layout.tsx
        dashboard/page.tsx
        applications/
          page.tsx
          new/page.tsx
          [id]/page.tsx
        companies/page.tsx
        cvs/
          page.tsx
          new/page.tsx
          [id]/page.tsx
        calendar/
          page.tsx
          new/page.tsx
          [id]/page.tsx
        tasks/page.tsx
        goals/page.tsx
        notifications/page.tsx
        profile/page.tsx
      admin/
        layout.tsx
        page.tsx
    components/
      layout/
        DashboardLayout.tsx
        Header.tsx
        Sidebar.tsx
      applications/
      companies/
      dashboard/
      tasks/
      ui/
    contexts/
      AuthContext.tsx
      ThemeContext.tsx
    lib/
      types.ts
      mockData.ts
      utils.ts
```

## 10. UX and Flow Notes

### Authentication flow
- Unauthenticated users are redirected to `/login`.
- Authenticated users are redirected to `/dashboard`.
- Auth route wrapper prevents logged-in users from seeing auth pages.
- Dashboard route wrapper prevents unauthenticated access.

### Main navigation
- Sidebar and header provide access to core dashboard pages.
- Mobile menu state is managed in `DashboardLayout`.

### Data persistence
- In current implementation, data is mock-driven and not persisted beyond browser session except user auth state and theme in `localStorage`.
- Global actions reflect only UI state updates.

## 11. Implementation Notes and Constraints

- This project is currently a frontend application with mock data.
- No backend/API routes are present for real persistence.
- `AuthContext` uses mock login and registration behavior.
- Admin and user roles are simulated via mock data.
- File operations such as CV download/upload are simulated.

## 12. Known Features in Codebase

### Mock Data
- `src/lib/mockData.ts` defines seeded users, companies, applications, tasks, events, goals, notifications, and CVs.
- A seeded admin user exists: `isamchajia@gmail.com` with mock credentials shown in UI.

### Utilities
- `src/lib/utils.ts` contains helpers for ID generation, formatting dates, initials, and other UI utilities.

## 13. Future Enhancements and Roadmap

The current codebase is structured to support these future additions:
- real backend integration (REST/GraphQL)
- database persistence
- secure authentication flows
- file storage for CVs
- notifications backend
- analytics dashboards with real user data
- AI resume / cover letter features
- third-party job source integrations
- mobile-friendly app polish and real mobile app

## 14. Summary

CareerOS is designed as an all-in-one career operations hub. The current implementation covers the key user experience and data flows for:
- job application tracking,
- company management,
- CV version control,
- schedule and calendar management,
- task and project tracking,
- career goals,
- notifications,
- user preferences,
- admin reporting.

This PRD reflects the actual page routes, feature flows, and user actions in the current project codebase.
