-- CareerOS — seed data (from src/lib/mockData.ts)
-- Run AFTER schema.sql AND after the auth user exists (Authentication -> Users).
-- Re-runnable: every insert uses a fixed uuid + ON CONFLICT DO NOTHING.

begin;

-- profile of the demo admin (the row is created by the on_auth_user_created trigger)
update profiles
  set role = 'ADMIN',
      career_field = 'Full Stack Developer',
      bio = 'Passionate about building scalable web applications and intuitive user interfaces.',
      timezone = 'Africa/Casablanca'
where email = 'isamchajia@gmail.com';

-- companies
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'Google', 'https://google.com', null, null, null, 'careers@google.com', null, null, 'Mountain View, CA', 'Multinational technology company specializing in Internet-related services and products.', null, now() - interval '25 days', now() - interval '25 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'Meta', 'https://meta.com', null, null, null, null, null, null, 'Menlo Park, CA', 'Social technology company building the metaverse.', null, now() - interval '24 days', now() - interval '24 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'Vercel', 'https://vercel.com', 'https://linkedin.com/company/vercel', null, null, null, null, null, 'Remote', 'Platform for frontend developers, providing the speed and reliability innovators need.', null, now() - interval '20 days', now() - interval '20 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'Stripe', 'https://stripe.com', null, null, null, null, null, null, 'San Francisco, CA', 'Financial infrastructure platform for the internet.', null, now() - interval '15 days', now() - interval '15 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'Spotify', 'https://spotify.com', null, null, null, null, null, null, 'New York, NY', 'Digital music, podcast, and video service.', null, now() - interval '10 days', now() - interval '10 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000006', (select id from profiles where email = 'isamchajia@gmail.com'), 'Netflix', 'https://netflix.com', null, null, null, null, null, null, 'Los Gatos, CA', 'Streaming entertainment service.', null, now() - interval '8 days', now() - interval '8 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000007', (select id from profiles where email = 'isamchajia@gmail.com'), 'Airbnb', 'https://airbnb.com', null, null, null, null, null, null, 'San Francisco, CA', 'Online marketplace for lodging and tourism experiences.', null, now() - interval '5 days', now() - interval '5 days'
) on conflict (id) do nothing;
insert into companies (id, user_id, name, website, linkedin, email, phone, hr_email, industry, size, location, description, notes, created_at, updated_at) values (
  'a1000000-4000-8000-0000-000000000008', (select id from profiles where email = 'isamchajia@gmail.com'), 'GitHub', 'https://github.com', null, null, null, null, null, null, 'Remote', 'Developer platform for version control and collaboration.', null, now() - interval '2 days', now() - interval '2 days'
) on conflict (id) do nothing;

-- company employees
insert into company_employees (id, company_id, name, role, email, linkedin, methods, notes, created_at) values (
  'a2000000-4000-8000-0000-000000000001', 'a1000000-4000-8000-0000-000000000001', 'Lisa Park', 'Technical Recruiter', 'lisa.park@google.com', 'https://linkedin.com/in/lisapark', '[]'::jsonb, null, now() - interval '25 days'
) on conflict (id) do nothing;
insert into company_employees (id, company_id, name, role, email, linkedin, methods, notes, created_at) values (
  'a2000000-4000-8000-0000-000000000002', 'a1000000-4000-8000-0000-000000000001', 'James Wright', 'Engineering Manager', null, 'https://linkedin.com/in/jameswright', '[]'::jsonb, null, now() - interval '25 days'
) on conflict (id) do nothing;
insert into company_employees (id, company_id, name, role, email, linkedin, methods, notes, created_at) values (
  'a2000000-4000-8000-0000-000000000003', 'a1000000-4000-8000-0000-000000000003', 'Guillermo Rauch', 'CEO', null, 'https://linkedin.com/in/guillermo-rauch', '[]'::jsonb, null, now() - interval '20 days'
) on conflict (id) do nothing;
insert into company_employees (id, company_id, name, role, email, linkedin, methods, notes, created_at) values (
  'a2000000-4000-8000-0000-000000000004', 'a1000000-4000-8000-0000-000000000003', 'Lee Robinson', 'VP of Product', 'lee@vercel.com', 'https://linkedin.com/in/leerobinson', '[]'::jsonb, null, now() - interval '20 days'
) on conflict (id) do nothing;

-- cvs
insert into cvs (id, user_id, name, file_path, file_size, mime_type, created_at) values (
  'a3000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'Full Stack Resume 2026', '/uploads/cvs/fullstack_2026.pdf', null, 'application/pdf', now() - interval '28 days'
) on conflict (id) do nothing;
insert into cvs (id, user_id, name, file_path, file_size, mime_type, created_at) values (
  'a3000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'Frontend Focused CV', '/uploads/cvs/frontend_focused.pdf', null, 'application/pdf', now() - interval '15 days'
) on conflict (id) do nothing;
insert into cvs (id, user_id, name, file_path, file_size, mime_type, created_at) values (
  'a3000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'Backend Engineering', '/uploads/cvs/backend_eng.pdf', null, 'application/pdf', now() - interval '5 days'
) on conflict (id) do nothing;

-- projects
insert into projects (id, user_id, name, description, color, created_at, updated_at) values (
  'a4000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'Job Search Q1 2026', 'Main job search project for Q1. Focus on FAANG and top startups.', '#6366f1', now() - interval '20 days', '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into projects (id, user_id, name, description, color, created_at, updated_at) values (
  'a4000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'Interview Prep', 'Technical interview preparation — algorithms, system design, behavioral.', '#f59e0b', now() - interval '15 days', now() - interval '1 days'
) on conflict (id) do nothing;
insert into projects (id, user_id, name, description, color, created_at, updated_at) values (
  'a4000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'Portfolio & Branding', 'Update portfolio site, LinkedIn, GitHub profile, and personal brand.', '#10b981', now() - interval '10 days', now() - interval '3 days'
) on conflict (id) do nothing;

-- applications
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000001', 'a3000000-4000-8000-0000-000000000001', 'Senior Full Stack Engineer', 'INTERVIEW', null, '$150k - $180k', 'LinkedIn', null, null, now() - interval '20 days', now() - interval '2 days'
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000002', 'a3000000-4000-8000-0000-000000000002', 'Frontend Developer', 'REJECTED', null, null, 'Direct', null, null, now() - interval '18 days', now() - interval '5 days'
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000003', 'a3000000-4000-8000-0000-000000000001', 'Software Engineer', 'OFFER', null, '$140k + Equity', 'Referral', null, null, now() - interval '15 days', now() - interval '1 days'
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000004', 'a3000000-4000-8000-0000-000000000003', 'Backend Engineer', 'APPLIED', null, null, 'Indeed', null, null, now() - interval '12 days', now() - interval '12 days'
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000005', 'a3000000-4000-8000-0000-000000000001', 'Web Developer', 'INTERVIEW', null, null, null, null, null, now() - interval '10 days', now() - interval '3 days'
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000006', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000006', 'a3000000-4000-8000-0000-000000000002', 'UI Engineer', 'APPLIED', null, null, null, null, null, now() - interval '8 days', now() - interval '8 days'
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000007', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000007', 'a3000000-4000-8000-0000-000000000001', 'Full Stack Developer', 'ACCEPTED', null, '$160k', null, null, null, now() - interval '25 days', '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into applications (id, user_id, company_id, cv_id, position, status, work_model, salary_range, source, job_description, notes, applied_at, updated_at) values (
  'a5000000-4000-8000-0000-000000000008', (select id from profiles where email = 'isamchajia@gmail.com'), 'a1000000-4000-8000-0000-000000000008', 'a3000000-4000-8000-0000-000000000003', 'Systems Engineer', 'APPLIED', null, null, null, null, null, now() - interval '2 days', now() - interval '2 days'
) on conflict (id) do nothing;

-- application contacts

-- tasks
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000001', 'Update LinkedIn Profile', null, 'NETWORKING', 'DONE', 'MEDIUM', 100, null, 0, now() - interval '10 days', now() - interval '9 days'
) on conflict (id) do nothing;
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000002', 'Learn Next.js App Router', null, 'LEARNING', 'IN_PROGRESS', 'HIGH', 60, now() + interval '1 days', 0, now() - interval '5 days', now() - interval '1 days'
) on conflict (id) do nothing;
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000002', 'Prepare for Google Technical Interview', null, 'PREPARATION', 'TODO', 'URGENT', 0, now() + interval '2 days', 0, now() - interval '2 days', now() - interval '2 days'
) on conflict (id) do nothing;
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000001', 'Apply to 5 YC Startups', null, 'APPLYING', 'IN_PROGRESS', 'MEDIUM', 40, null, 0, now() - interval '1 days', '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000002', 'Review System Design concepts', null, 'LEARNING', 'TODO', 'HIGH', 0, now() + interval '4 days', 0, '2026-10-22T14:52:06.029Z'::timestamptz, '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000006', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000003', 'Redesign portfolio website', null, 'OTHER', 'IN_PROGRESS', 'LOW', 30, now() + interval '9 days', 0, now() - interval '7 days', now() - interval '2 days'
) on conflict (id) do nothing;
insert into tasks (id, user_id, project_id, title, description, type, status, priority, progress, due_date, sort_order, created_at, updated_at) values (
  'a7000000-4000-8000-0000-000000000007', (select id from profiles where email = 'isamchajia@gmail.com'), 'a4000000-4000-8000-0000-000000000003', 'Write 3 blog posts about React', null, 'NETWORKING', 'TODO', 'LOW', 0, null, 0, now() - interval '3 days', now() - interval '3 days'
) on conflict (id) do nothing;

-- events
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'Google Technical Screen', 'INTERVIEW', now() + interval '2 days', now() + interval '3 days', 'Technical screening interview with the Google L5 team. Focus on algorithms, data structures, and system design.', 'Google Meet (Remote)', 'https://meet.google.com/abc-xyz-def', 60, 'HIGH', 'Review Big O notation, practice LeetCode medium/hard, prepare system design for distributed systems.', 'Lisa Park (Technical Recruiter)', 'a5000000-4000-8000-0000-000000000001', null, now() - interval '2 days'
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'Follow up with Stripe', 'REMINDER', now() + interval '24 hours', null, 'Send a follow-up email to the Stripe hiring team about the Backend Engineer position.', null, null, 15, 'MEDIUM', null, 'Self', 'a5000000-4000-8000-0000-000000000004', null, now() - interval '1 days'
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'Vercel Offer Deadline', 'DEADLINE', now() + interval '3 days', null, 'Deadline to respond to the Vercel offer. Salary: $140k + 0.05% equity. Need to finalize negotiation.', null, null, null, 'HIGH', 'Research market rates, prepare counter-offer if needed, consult with mentor.', null, 'a5000000-4000-8000-0000-000000000003', null, now() - interval '1 days'
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'Spotify Cultural Fit Interview', 'INTERVIEW', now() + interval '4 days', now() + interval '5 days', 'Cultural fit and behavioral interview with the Spotify Web Developer team in New York.', 'Spotify HQ - New York, NY', 'https://zoom.us/j/spotify-careeros', 90, 'MEDIUM', 'Prepare STAR stories, know Spotify values (teamwork, innovation, sincerity, passion, playfulness).', 'Recruiting Team - Spotify', 'a5000000-4000-8000-0000-000000000005', null, now() - interval '3 days'
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'Prepare Interview Cheatsheet', 'TASK', now() + interval '1 days', null, 'Create a comprehensive cheatsheet for upcoming technical interviews. Include common algorithms, complexity analysis, and behavioral answers.', null, null, 120, 'HIGH', 'Use Notion template, cover: Arrays, Trees, Graphs, DP, System Design.', 'Self', null, null, now() - interval '1 days'
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000006', (select id from profiles where email = 'isamchajia@gmail.com'), 'Meta System Design Prep', 'TASK', now() + interval '6 days', null, 'Deep dive into system design patterns relevant to Meta products: News Feed, Instagram Stories, WhatsApp.', null, null, 180, 'MEDIUM', 'Study Gaurav Sen system design videos, draw architecture diagrams.', 'Self', null, null, '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000007', (select id from profiles where email = 'isamchajia@gmail.com'), 'GitHub Systems Engineer Interview', 'INTERVIEW', now() + interval '9 days', now() + interval '10 days', 'First round technical interview for the Systems Engineer role at GitHub.', 'Remote (Microsoft Teams)', 'https://teams.microsoft.com/github-interview', 60, 'MEDIUM', 'Review Git internals, distributed systems, CI/CD pipelines, container orchestration.', 'GitHub Hiring Team', 'a5000000-4000-8000-0000-000000000008', null, '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000008', (select id from profiles where email = 'isamchajia@gmail.com'), 'Update CV for Netflix', 'REMINDER', now() - interval '1 days', null, 'Tailor the frontend-focused CV for the Netflix UI Engineer role. Highlight streaming, performance, and React expertise.', null, null, null, 'LOW', null, 'Self', 'a5000000-4000-8000-0000-000000000006', null, now() - interval '3 days'
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000009', (select id from profiles where email = 'isamchajia@gmail.com'), 'Weekly Job Search Review', 'REMINDER', now() + interval '5 days', null, 'Weekly checkpoint: review all active applications, update statuses, plan next week''s actions.', null, null, 30, 'LOW', null, 'Self', null, null, '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into events (id, user_id, title, type, date, end_date, description, location, meeting_url, duration_minutes, priority, preparation_notes, organizer, application_id, task_id, created_at) values (
  'a8000000-4000-8000-0000-000000000010', (select id from profiles where email = 'isamchajia@gmail.com'), 'Airbnb Offer Acceptance', 'DEADLINE', now() - interval '2 days', null, 'Accepted the Airbnb Full Stack Developer offer. $160k annual salary. Starting in 2 weeks.', null, null, null, 'HIGH', null, 'Airbnb HR Team', 'a5000000-4000-8000-0000-000000000007', null, now() - interval '5 days'
) on conflict (id) do nothing;

-- goals
insert into goals (id, user_id, title, target_value, current_value, deadline, status, linked_to, created_at, updated_at) values (
  'a9000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'Apply to 50 jobs', 50, 32, null, 'ACTIVE', 'applications', now() - interval '20 days', now() - interval '1 days'
) on conflict (id) do nothing;
insert into goals (id, user_id, title, target_value, current_value, deadline, status, linked_to, created_at, updated_at) values (
  'a9000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'Get 10 interviews', 10, 4, null, 'ACTIVE', 'interviews', now() - interval '20 days', now() - interval '2 days'
) on conflict (id) do nothing;
insert into goals (id, user_id, title, target_value, current_value, deadline, status, linked_to, created_at, updated_at) values (
  'a9000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'Complete 3 courses', 3, 3, null, 'COMPLETED', 'tasks', now() - interval '30 days', now() - interval '5 days'
) on conflict (id) do nothing;

-- goal notes
insert into goal_notes (id, goal_id, text, created_at) values (
  'aa000000-4000-8000-0000-000000000001', 'a9000000-4000-8000-0000-000000000001', 'Applied to 5 roles on LinkedIn today - mostly frontend positions at startups', now() - interval '3 days'
) on conflict (id) do nothing;
insert into goal_notes (id, goal_id, text, created_at) values (
  'aa000000-4000-8000-0000-000000000002', 'a9000000-4000-8000-0000-000000000001', 'Revised my CV to highlight React/Next.js projects. Getting better response rate now.', now() - interval '7 days'
) on conflict (id) do nothing;
insert into goal_notes (id, goal_id, text, created_at) values (
  'aa000000-4000-8000-0000-000000000003', 'a9000000-4000-8000-0000-000000000001', 'Started focusing on remote-only positions. Found 10 more openings on Indeed.', now() - interval '12 days'
) on conflict (id) do nothing;
insert into goal_notes (id, goal_id, text, created_at) values (
  'aa000000-4000-8000-0000-000000000004', 'a9000000-4000-8000-0000-000000000002', 'Google HR reached out - phone screen scheduled for next week!', now() - interval '2 days'
) on conflict (id) do nothing;
insert into goal_notes (id, goal_id, text, created_at) values (
  'aa000000-4000-8000-0000-000000000005', 'a9000000-4000-8000-0000-000000000002', 'Had initial call with Meta recruiter. They are hiring for L4 frontend role.', now() - interval '8 days'
) on conflict (id) do nothing;
insert into goal_notes (id, goal_id, text, created_at) values (
  'aa000000-4000-8000-0000-000000000006', 'a9000000-4000-8000-0000-000000000003', 'Finished the Advanced React patterns course on Frontend Masters!', now() - interval '5 days'
) on conflict (id) do nothing;

-- notifications
insert into notifications (id, user_id, type, title, message, is_read, created_at) values (
  'ab000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'REMINDER', 'Interview Tomorrow', 'You have a technical screen with Google at 10:00 AM.', false, '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into notifications (id, user_id, type, title, message, is_read, created_at) values (
  'ab000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'MOTIVATION', 'Great Job!', 'You applied to 5 jobs this week. Keep the momentum going!', false, now() - interval '1 days'
) on conflict (id) do nothing;
insert into notifications (id, user_id, type, title, message, is_read, created_at) values (
  'ab000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'GOAL', 'Goal Progress', 'You are 64% of the way to your goal: Apply to 50 jobs.', true, now() - interval '2 days'
) on conflict (id) do nothing;
insert into notifications (id, user_id, type, title, message, is_read, created_at) values (
  'ab000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'INSIGHT', 'Resume Tip', 'Applications with tailored CVs have a 40% higher response rate.', true, now() - interval '5 days'
) on conflict (id) do nothing;
insert into notifications (id, user_id, type, title, message, is_read, created_at) values (
  'ab000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'SYSTEM', 'Welcome to CareerOS', 'Your account has been successfully created.', true, now() - interval '30 days'
) on conflict (id) do nothing;

-- comments
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'company', 'a1000000-4000-8000-0000-000000000001', 'Had a great call with Lisa from recruiting. She mentioned they are expanding the frontend team.', now() - interval '10 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'company', 'a1000000-4000-8000-0000-000000000001', 'Sent follow-up email after the initial screen.', now() - interval '5 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'company', 'a1000000-4000-8000-0000-000000000003', 'Vercel offer looks very competitive. Need to decide by next week.', now() - interval '1 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000001', 'Applied through LinkedIn. Position looks like a great fit for my experience.', now() - interval '20 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000001', 'Received email from recruiter Lisa. Phone screen scheduled for next week.', now() - interval '15 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000006', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000001', 'Phone screen went well! Moving to technical round.', now() - interval '8 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000007', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000002', 'Applied directly on their careers page.', now() - interval '18 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000008', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000002', 'Received rejection email. They went with a more senior candidate.', now() - interval '5 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000009', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000003', 'Got referred by Lee Robinson. Great opportunity!', now() - interval '15 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000010', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000003', 'Offer received! $140k base + equity. Need to negotiate.', now() - interval '1 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000011', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000005', 'First round interview completed. Waiting for feedback.', now() - interval '3 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000012', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'application', 'a5000000-4000-8000-0000-000000000007', 'Accepted the offer! Starting in 2 weeks.', '2026-10-22T14:52:06.029Z'::timestamptz
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000013', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'task', 'a7000000-4000-8000-0000-000000000001', 'Updated headline and summary section.', now() - interval '9 days'
) on conflict (id) do nothing;
insert into comments (id, user_id, user_name, entity_type, entity_id, text, created_at) values (
  'ac000000-4000-8000-0000-000000000014', (select id from profiles where email = 'isamchajia@gmail.com'), 'Isam Chajia', 'task', 'a7000000-4000-8000-0000-000000000002', 'Completed the basics. Moving to advanced patterns.', now() - interval '2 days'
) on conflict (id) do nothing;

-- custom fields
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000001', (select id from profiles where email = 'isamchajia@gmail.com'), 'company', 'a1000000-4000-8000-0000-000000000001', 'Industry', 'Technology', null, now()
) on conflict (id) do nothing;
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000002', (select id from profiles where email = 'isamchajia@gmail.com'), 'company', 'a1000000-4000-8000-0000-000000000001', 'Company Size', '100,000+', null, now()
) on conflict (id) do nothing;
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000003', (select id from profiles where email = 'isamchajia@gmail.com'), 'company', 'a1000000-4000-8000-0000-000000000003', 'Industry', 'Developer Tools', null, now()
) on conflict (id) do nothing;
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000004', (select id from profiles where email = 'isamchajia@gmail.com'), 'company', 'a1000000-4000-8000-0000-000000000003', 'Remote Policy', 'Fully Remote', null, now()
) on conflict (id) do nothing;
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000005', (select id from profiles where email = 'isamchajia@gmail.com'), 'application', 'a5000000-4000-8000-0000-000000000001', 'Job Posting URL', 'https://careers.google.com/jobs/123', null, now()
) on conflict (id) do nothing;
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000006', (select id from profiles where email = 'isamchajia@gmail.com'), 'application', 'a5000000-4000-8000-0000-000000000001', 'Referral', 'John from engineering team', null, now()
) on conflict (id) do nothing;
insert into custom_fields (id, user_id, entity_type, entity_id, key, value, section, created_at) values (
  'ad000000-4000-8000-0000-000000000007', (select id from profiles where email = 'isamchajia@gmail.com'), 'application', 'a5000000-4000-8000-0000-000000000003', 'Equity Package', '0.05% vesting over 4 years', null, now()
) on conflict (id) do nothing;

commit;

-- demo users in the admin panel (not seeded: they need real auth accounts)
--   Sarah Jenkins <sarah.j@example.com> (USER)
--   Michael Chen <mchen@example.com> (USER)
--   Emma Wilson <emma.w@example.com> (USER)
--   David Kim <dkim@example.com> (USER)
