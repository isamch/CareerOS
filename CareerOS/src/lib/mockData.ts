import {
  Role,
  ApplicationStatus,
  TaskType,
  TaskStatus,
  TaskPriority,
  EventType,
  EventPriority,
  GoalStatus,
  NotificationType,
  User,
  Company,
  CV,
  Application,
  Task,
  Project,
  Event,
  Goal,
  Notification,
  Employee } from '@/lib/types';


const now = new Date();
const daysAgo = (days: number) =>
new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
const daysFromNow = (days: number) =>
new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

export const currentUser: User = {
  id: 'usr_admin123',
  name: 'Isam Chajia',
  email: 'isamchajia@gmail.com',
  role: Role.ADMIN,
  career_field: 'Full Stack Developer',
  bio: 'Passionate about building scalable web applications and intuitive user interfaces.',
  timezone: 'Africa/Casablanca',
  created_at: daysAgo(30),
  updated_at: daysAgo(1)
};

export const mockUsers: User[] = [
currentUser,
{
  id: 'usr_2',
  name: 'Sarah Jenkins',
  email: 'sarah.j@example.com',
  role: Role.USER,
  career_field: 'Frontend Engineer',
  timezone: 'America/New_York',
  created_at: daysAgo(15),
  updated_at: daysAgo(2)
},
{
  id: 'usr_3',
  name: 'Michael Chen',
  email: 'mchen@example.com',
  role: Role.USER,
  career_field: 'Product Manager',
  timezone: 'America/Los_Angeles',
  created_at: daysAgo(45),
  updated_at: daysAgo(5)
},
{
  id: 'usr_4',
  name: 'Emma Wilson',
  email: 'emma.w@example.com',
  role: Role.USER,
  career_field: 'UX Designer',
  timezone: 'Europe/London',
  created_at: daysAgo(10),
  updated_at: daysAgo(1)
},
{
  id: 'usr_5',
  name: 'David Kim',
  email: 'dkim@example.com',
  role: Role.USER,
  career_field: 'Backend Developer',
  timezone: 'Asia/Seoul',
  created_at: daysAgo(60),
  updated_at: daysAgo(10)
}];


const googleEmployees: Employee[] = [
{
  id: 'emp_1',
  company_id: 'comp_1',
  name: 'Lisa Park',
  role: 'Technical Recruiter',
  linkedin: 'https://linkedin.com/in/lisapark',
  email: 'lisa.park@google.com'
},
{
  id: 'emp_2',
  company_id: 'comp_1',
  name: 'James Wright',
  role: 'Engineering Manager',
  linkedin: 'https://linkedin.com/in/jameswright'
}];


const vercelEmployees: Employee[] = [
{
  id: 'emp_3',
  company_id: 'comp_3',
  name: 'Guillermo Rauch',
  role: 'CEO',
  linkedin: 'https://linkedin.com/in/guillermo-rauch'
},
{
  id: 'emp_4',
  company_id: 'comp_3',
  name: 'Lee Robinson',
  role: 'VP of Product',
  linkedin: 'https://linkedin.com/in/leerobinson',
  email: 'lee@vercel.com'
}];


export const mockCompanies: Company[] = [
{
  id: 'comp_1',
  user_id: currentUser.id,
  name: 'Google',
  description:
  'Multinational technology company specializing in Internet-related services and products.',
  location: 'Mountain View, CA',
  website: 'https://google.com',
  hr_email: 'careers@google.com',
  employees: googleEmployees,
  comments: [
  {
    id: 'cc_1',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Had a great call with Lisa from recruiting. She mentioned they are expanding the frontend team.',
    created_at: daysAgo(10)
  },
  {
    id: 'cc_2',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Sent follow-up email after the initial screen.',
    created_at: daysAgo(5)
  }],

  custom_fields: [
  { id: 'cf_c1', key: 'Industry', value: 'Technology' },
  { id: 'cf_c2', key: 'Company Size', value: '100,000+' }],

  created_at: daysAgo(25),
  updated_at: daysAgo(25)
},
{
  id: 'comp_2',
  user_id: currentUser.id,
  name: 'Meta',
  description: 'Social technology company building the metaverse.',
  location: 'Menlo Park, CA',
  website: 'https://meta.com',
  comments: [],
  created_at: daysAgo(24),
  updated_at: daysAgo(24)
},
{
  id: 'comp_3',
  user_id: currentUser.id,
  name: 'Vercel',
  description:
  'Platform for frontend developers, providing the speed and reliability innovators need.',
  location: 'Remote',
  website: 'https://vercel.com',
  linkedin: 'https://linkedin.com/company/vercel',
  employees: vercelEmployees,
  comments: [
  {
    id: 'cc_3',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Vercel offer looks very competitive. Need to decide by next week.',
    created_at: daysAgo(1)
  }],

  custom_fields: [
  { id: 'cf_c3', key: 'Industry', value: 'Developer Tools' },
  { id: 'cf_c4', key: 'Remote Policy', value: 'Fully Remote' }],

  created_at: daysAgo(20),
  updated_at: daysAgo(20)
},
{
  id: 'comp_4',
  user_id: currentUser.id,
  name: 'Stripe',
  description: 'Financial infrastructure platform for the internet.',
  location: 'San Francisco, CA',
  website: 'https://stripe.com',
  created_at: daysAgo(15),
  updated_at: daysAgo(15)
},
{
  id: 'comp_5',
  user_id: currentUser.id,
  name: 'Spotify',
  description: 'Digital music, podcast, and video service.',
  location: 'New York, NY',
  website: 'https://spotify.com',
  created_at: daysAgo(10),
  updated_at: daysAgo(10)
},
{
  id: 'comp_6',
  user_id: currentUser.id,
  name: 'Netflix',
  description: 'Streaming entertainment service.',
  location: 'Los Gatos, CA',
  website: 'https://netflix.com',
  created_at: daysAgo(8),
  updated_at: daysAgo(8)
},
{
  id: 'comp_7',
  user_id: currentUser.id,
  name: 'Airbnb',
  description: 'Online marketplace for lodging and tourism experiences.',
  location: 'San Francisco, CA',
  website: 'https://airbnb.com',
  created_at: daysAgo(5),
  updated_at: daysAgo(5)
},
{
  id: 'comp_8',
  user_id: currentUser.id,
  name: 'GitHub',
  description: 'Developer platform for version control and collaboration.',
  location: 'Remote',
  website: 'https://github.com',
  created_at: daysAgo(2),
  updated_at: daysAgo(2)
}];


export const mockCVs: CV[] = [
{
  id: 'cv_1',
  user_id: currentUser.id,
  name: 'Full Stack Resume 2026',
  file_path: '/uploads/cvs/fullstack_2026.pdf',
  created_at: daysAgo(28)
},
{
  id: 'cv_2',
  user_id: currentUser.id,
  name: 'Frontend Focused CV',
  file_path: '/uploads/cvs/frontend_focused.pdf',
  created_at: daysAgo(15)
},
{
  id: 'cv_3',
  user_id: currentUser.id,
  name: 'Backend Engineering',
  file_path: '/uploads/cvs/backend_eng.pdf',
  created_at: daysAgo(5)
}];


export const mockApplications: Application[] = [
{
  id: 'app_1',
  user_id: currentUser.id,
  company_id: 'comp_1',
  cv_id: 'cv_1',
  position: 'Senior Full Stack Engineer',
  status: ApplicationStatus.INTERVIEW,
  salary_range: '$150k - $180k',
  source: 'LinkedIn',
  applied_at: daysAgo(20),
  updated_at: daysAgo(2),
  company: mockCompanies[0],
  custom_fields: [
  {
    id: 'cf_a1',
    key: 'Job Posting URL',
    value: 'https://careers.google.com/jobs/123'
  },
  { id: 'cf_a2', key: 'Referral', value: 'John from engineering team' }],

  comments: [
  {
    id: 'ac_1',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Applied through LinkedIn. Position looks like a great fit for my experience.',
    created_at: daysAgo(20)
  },
  {
    id: 'ac_2',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Received email from recruiter Lisa. Phone screen scheduled for next week.',
    created_at: daysAgo(15)
  },
  {
    id: 'ac_3',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Phone screen went well! Moving to technical round.',
    created_at: daysAgo(8)
  }]

},
{
  id: 'app_2',
  user_id: currentUser.id,
  company_id: 'comp_2',
  cv_id: 'cv_2',
  position: 'Frontend Developer',
  status: ApplicationStatus.REJECTED,
  source: 'Direct',
  applied_at: daysAgo(18),
  updated_at: daysAgo(5),
  company: mockCompanies[1],
  comments: [
  {
    id: 'ac_4',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Applied directly on their careers page.',
    created_at: daysAgo(18)
  },
  {
    id: 'ac_5',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Received rejection email. They went with a more senior candidate.',
    created_at: daysAgo(5)
  }]

},
{
  id: 'app_3',
  user_id: currentUser.id,
  company_id: 'comp_3',
  cv_id: 'cv_1',
  position: 'Software Engineer',
  status: ApplicationStatus.OFFER,
  salary_range: '$140k + Equity',
  source: 'Referral',
  applied_at: daysAgo(15),
  updated_at: daysAgo(1),
  company: mockCompanies[2],
  custom_fields: [
  {
    id: 'cf_a3',
    key: 'Equity Package',
    value: '0.05% vesting over 4 years'
  }],

  comments: [
  {
    id: 'ac_6',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Got referred by Lee Robinson. Great opportunity!',
    created_at: daysAgo(15)
  },
  {
    id: 'ac_7',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Offer received! $140k base + equity. Need to negotiate.',
    created_at: daysAgo(1)
  }]

},
{
  id: 'app_4',
  user_id: currentUser.id,
  company_id: 'comp_4',
  cv_id: 'cv_3',
  position: 'Backend Engineer',
  status: ApplicationStatus.APPLIED,
  source: 'Indeed',
  applied_at: daysAgo(12),
  updated_at: daysAgo(12),
  company: mockCompanies[3],
  comments: []
},
{
  id: 'app_5',
  user_id: currentUser.id,
  company_id: 'comp_5',
  cv_id: 'cv_1',
  position: 'Web Developer',
  status: ApplicationStatus.INTERVIEW,
  applied_at: daysAgo(10),
  updated_at: daysAgo(3),
  company: mockCompanies[4],
  comments: [
  {
    id: 'ac_8',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'First round interview completed. Waiting for feedback.',
    created_at: daysAgo(3)
  }]

},
{
  id: 'app_6',
  user_id: currentUser.id,
  company_id: 'comp_6',
  cv_id: 'cv_2',
  position: 'UI Engineer',
  status: ApplicationStatus.APPLIED,
  applied_at: daysAgo(8),
  updated_at: daysAgo(8),
  company: mockCompanies[5],
  comments: []
},
{
  id: 'app_7',
  user_id: currentUser.id,
  company_id: 'comp_7',
  cv_id: 'cv_1',
  position: 'Full Stack Developer',
  status: ApplicationStatus.ACCEPTED,
  salary_range: '$160k',
  applied_at: daysAgo(25),
  updated_at: daysAgo(0),
  company: mockCompanies[6],
  comments: [
  {
    id: 'ac_9',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Accepted the offer! Starting in 2 weeks.',
    created_at: daysAgo(0)
  }]

},
{
  id: 'app_8',
  user_id: currentUser.id,
  company_id: 'comp_8',
  cv_id: 'cv_3',
  position: 'Systems Engineer',
  status: ApplicationStatus.APPLIED,
  applied_at: daysAgo(2),
  updated_at: daysAgo(2),
  company: mockCompanies[7],
  comments: []
}];


export const mockProjects: Project[] = [
{
  id: 'proj_1',
  user_id: currentUser.id,
  name: 'Job Search Q1 2026',
  description:
  'Main job search project for Q1. Focus on FAANG and top startups.',
  color: '#6366f1',
  created_at: daysAgo(20),
  updated_at: daysAgo(0)
},
{
  id: 'proj_2',
  user_id: currentUser.id,
  name: 'Interview Prep',
  description:
  'Technical interview preparation — algorithms, system design, behavioral.',
  color: '#f59e0b',
  created_at: daysAgo(15),
  updated_at: daysAgo(1)
},
{
  id: 'proj_3',
  user_id: currentUser.id,
  name: 'Portfolio & Branding',
  description:
  'Update portfolio site, LinkedIn, GitHub profile, and personal brand.',
  color: '#10b981',
  created_at: daysAgo(10),
  updated_at: daysAgo(3)
}];


export const mockTasks: Task[] = [
{
  id: 'task_1',
  user_id: currentUser.id,
  project_id: 'proj_1',
  title: 'Update LinkedIn Profile',
  type: TaskType.NETWORKING,
  status: TaskStatus.DONE,
  priority: TaskPriority.MEDIUM,
  progress: 100,
  created_at: daysAgo(10),
  updated_at: daysAgo(9),
  comments: [
  {
    id: 'tc_1',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Updated headline and summary section.',
    created_at: daysAgo(9)
  }]

},
{
  id: 'task_2',
  user_id: currentUser.id,
  project_id: 'proj_2',
  title: 'Learn Next.js App Router',
  type: TaskType.LEARNING,
  status: TaskStatus.IN_PROGRESS,
  priority: TaskPriority.HIGH,
  progress: 60,
  due_date: daysFromNow(2),
  created_at: daysAgo(5),
  updated_at: daysAgo(1),
  comments: [
  {
    id: 'tc_2',
    user_id: currentUser.id,
    user_name: 'Isam Chajia',
    text: 'Completed the basics. Moving to advanced patterns.',
    created_at: daysAgo(2)
  }]

},
{
  id: 'task_3',
  user_id: currentUser.id,
  project_id: 'proj_2',
  title: 'Prepare for Google Technical Interview',
  type: TaskType.PREPARATION,
  status: TaskStatus.TODO,
  priority: TaskPriority.URGENT,
  progress: 0,
  due_date: daysFromNow(3),
  created_at: daysAgo(2),
  updated_at: daysAgo(2),
  comments: []
},
{
  id: 'task_4',
  user_id: currentUser.id,
  project_id: 'proj_1',
  title: 'Apply to 5 YC Startups',
  type: TaskType.APPLYING,
  status: TaskStatus.IN_PROGRESS,
  priority: TaskPriority.MEDIUM,
  progress: 40,
  created_at: daysAgo(1),
  updated_at: daysAgo(0),
  comments: []
},
{
  id: 'task_5',
  user_id: currentUser.id,
  project_id: 'proj_2',
  title: 'Review System Design concepts',
  type: TaskType.LEARNING,
  status: TaskStatus.TODO,
  priority: TaskPriority.HIGH,
  progress: 0,
  due_date: daysFromNow(5),
  created_at: daysAgo(0),
  updated_at: daysAgo(0),
  comments: []
},
{
  id: 'task_6',
  user_id: currentUser.id,
  project_id: 'proj_3',
  title: 'Redesign portfolio website',
  type: TaskType.OTHER,
  status: TaskStatus.IN_PROGRESS,
  priority: TaskPriority.LOW,
  progress: 30,
  due_date: daysFromNow(10),
  created_at: daysAgo(7),
  updated_at: daysAgo(2),
  comments: []
},
{
  id: 'task_7',
  user_id: currentUser.id,
  project_id: 'proj_3',
  title: 'Write 3 blog posts about React',
  type: TaskType.NETWORKING,
  status: TaskStatus.TODO,
  priority: TaskPriority.LOW,
  progress: 0,
  created_at: daysAgo(3),
  updated_at: daysAgo(3),
  comments: []
}];


export const mockEvents: Event[] = [
{
  id: 'evt_1',
  user_id: currentUser.id,
  title: 'Google Technical Screen',
  type: EventType.INTERVIEW,
  date: daysFromNow(3),
  end_date: new Date(now.getTime() + (3 * 24 + 1) * 60 * 60 * 1000).toISOString(),
  duration_minutes: 60,
  priority: EventPriority.HIGH,
  location: 'Google Meet (Remote)',
  meeting_url: 'https://meet.google.com/abc-xyz-def',
  description: 'Technical screening interview with the Google L5 team. Focus on algorithms, data structures, and system design.',
  preparation_notes: 'Review Big O notation, practice LeetCode medium/hard, prepare system design for distributed systems.',
  organizer: 'Lisa Park (Technical Recruiter)',
  application_id: 'app_1',
  created_at: daysAgo(2)
},
{
  id: 'evt_2',
  user_id: currentUser.id,
  title: 'Follow up with Stripe',
  type: EventType.REMINDER,
  date: daysFromNow(1),
  duration_minutes: 15,
  priority: EventPriority.MEDIUM,
  description: 'Send a follow-up email to the Stripe hiring team about the Backend Engineer position.',
  organizer: 'Self',
  application_id: 'app_4',
  created_at: daysAgo(1)
},
{
  id: 'evt_3',
  user_id: currentUser.id,
  title: 'Vercel Offer Deadline',
  type: EventType.DEADLINE,
  date: daysFromNow(4),
  priority: EventPriority.HIGH,
  description: 'Deadline to respond to the Vercel offer. Salary: $140k + 0.05% equity. Need to finalize negotiation.',
  preparation_notes: 'Research market rates, prepare counter-offer if needed, consult with mentor.',
  application_id: 'app_3',
  created_at: daysAgo(1)
},
{
  id: 'evt_4',
  user_id: currentUser.id,
  title: 'Spotify Cultural Fit Interview',
  type: EventType.INTERVIEW,
  date: daysFromNow(5),
  end_date: new Date(now.getTime() + (5 * 24 + 1.5) * 60 * 60 * 1000).toISOString(),
  duration_minutes: 90,
  priority: EventPriority.MEDIUM,
  location: 'Spotify HQ - New York, NY',
  meeting_url: 'https://zoom.us/j/spotify-careeros',
  description: 'Cultural fit and behavioral interview with the Spotify Web Developer team in New York.',
  preparation_notes: 'Prepare STAR stories, know Spotify values (teamwork, innovation, sincerity, passion, playfulness).',
  organizer: 'Recruiting Team - Spotify',
  application_id: 'app_5',
  created_at: daysAgo(3)
},
{
  id: 'evt_5',
  user_id: currentUser.id,
  title: 'Prepare Interview Cheatsheet',
  type: EventType.TASK,
  date: daysFromNow(2),
  duration_minutes: 120,
  priority: EventPriority.HIGH,
  description: 'Create a comprehensive cheatsheet for upcoming technical interviews. Include common algorithms, complexity analysis, and behavioral answers.',
  preparation_notes: 'Use Notion template, cover: Arrays, Trees, Graphs, DP, System Design.',
  organizer: 'Self',
  created_at: daysAgo(1)
},
{
  id: 'evt_6',
  user_id: currentUser.id,
  title: 'Meta System Design Prep',
  type: EventType.TASK,
  date: daysFromNow(7),
  duration_minutes: 180,
  priority: EventPriority.MEDIUM,
  description: 'Deep dive into system design patterns relevant to Meta products: News Feed, Instagram Stories, WhatsApp.',
  preparation_notes: 'Study Gaurav Sen system design videos, draw architecture diagrams.',
  organizer: 'Self',
  created_at: daysAgo(0)
},
{
  id: 'evt_7',
  user_id: currentUser.id,
  title: 'GitHub Systems Engineer Interview',
  type: EventType.INTERVIEW,
  date: daysFromNow(10),
  end_date: new Date(now.getTime() + (10 * 24 + 1) * 60 * 60 * 1000).toISOString(),
  duration_minutes: 60,
  priority: EventPriority.MEDIUM,
  location: 'Remote (Microsoft Teams)',
  meeting_url: 'https://teams.microsoft.com/github-interview',
  description: 'First round technical interview for the Systems Engineer role at GitHub.',
  preparation_notes: 'Review Git internals, distributed systems, CI/CD pipelines, container orchestration.',
  organizer: 'GitHub Hiring Team',
  application_id: 'app_8',
  created_at: daysAgo(0)
},
{
  id: 'evt_8',
  user_id: currentUser.id,
  title: 'Update CV for Netflix',
  type: EventType.REMINDER,
  date: daysAgo(1),
  priority: EventPriority.LOW,
  description: 'Tailor the frontend-focused CV for the Netflix UI Engineer role. Highlight streaming, performance, and React expertise.',
  organizer: 'Self',
  application_id: 'app_6',
  created_at: daysAgo(3)
},
{
  id: 'evt_9',
  user_id: currentUser.id,
  title: 'Weekly Job Search Review',
  type: EventType.REMINDER,
  date: daysFromNow(6),
  duration_minutes: 30,
  priority: EventPriority.LOW,
  description: 'Weekly checkpoint: review all active applications, update statuses, plan next week\'s actions.',
  organizer: 'Self',
  created_at: daysAgo(0)
},
{
  id: 'evt_10',
  user_id: currentUser.id,
  title: 'Airbnb Offer Acceptance',
  type: EventType.DEADLINE,
  date: daysAgo(2),
  priority: EventPriority.HIGH,
  description: 'Accepted the Airbnb Full Stack Developer offer. $160k annual salary. Starting in 2 weeks.',
  organizer: 'Airbnb HR Team',
  application_id: 'app_7',
  created_at: daysAgo(5)
}];


export const mockGoals: Goal[] = [
{
  id: 'goal_1',
  user_id: currentUser.id,
  title: 'Apply to 50 jobs',
  target_value: 50,
  current_value: 32,
  status: GoalStatus.ACTIVE,
  linked_to: 'applications',
  notes: [
    { id: 'gn1', text: 'Applied to 5 roles on LinkedIn today - mostly frontend positions at startups', created_at: daysAgo(3) },
    { id: 'gn2', text: 'Revised my CV to highlight React/Next.js projects. Getting better response rate now.', created_at: daysAgo(7) },
    { id: 'gn3', text: 'Started focusing on remote-only positions. Found 10 more openings on Indeed.', created_at: daysAgo(12) }
  ],
  created_at: daysAgo(20),
  updated_at: daysAgo(1)
},
{
  id: 'goal_2',
  user_id: currentUser.id,
  title: 'Get 10 interviews',
  target_value: 10,
  current_value: 4,
  status: GoalStatus.ACTIVE,
  linked_to: 'interviews',
  notes: [
    { id: 'gn4', text: 'Google HR reached out - phone screen scheduled for next week!', created_at: daysAgo(2) },
    { id: 'gn5', text: 'Had initial call with Meta recruiter. They are hiring for L4 frontend role.', created_at: daysAgo(8) }
  ],
  created_at: daysAgo(20),
  updated_at: daysAgo(2)
},
{
  id: 'goal_3',
  user_id: currentUser.id,
  title: 'Complete 3 courses',
  target_value: 3,
  current_value: 3,
  status: GoalStatus.COMPLETED,
  linked_to: 'tasks',
  notes: [
    { id: 'gn6', text: 'Finished the Advanced React patterns course on Frontend Masters!', created_at: daysAgo(5) }
  ],
  created_at: daysAgo(30),
  updated_at: daysAgo(5)
}];


export const mockNotifications: Notification[] = [
{
  id: 'notif_1',
  user_id: currentUser.id,
  type: NotificationType.REMINDER,
  title: 'Interview Tomorrow',
  message: 'You have a technical screen with Google at 10:00 AM.',
  is_read: false,
  created_at: daysAgo(0)
},
{
  id: 'notif_2',
  user_id: currentUser.id,
  type: NotificationType.MOTIVATION,
  title: 'Great Job!',
  message: 'You applied to 5 jobs this week. Keep the momentum going!',
  is_read: false,
  created_at: daysAgo(1)
},
{
  id: 'notif_3',
  user_id: currentUser.id,
  type: NotificationType.GOAL,
  title: 'Goal Progress',
  message: 'You are 64% of the way to your goal: Apply to 50 jobs.',
  is_read: true,
  created_at: daysAgo(2)
},
{
  id: 'notif_4',
  user_id: currentUser.id,
  type: NotificationType.INSIGHT,
  title: 'Resume Tip',
  message: 'Applications with tailored CVs have a 40% higher response rate.',
  is_read: true,
  created_at: daysAgo(5)
},
{
  id: 'notif_5',
  user_id: currentUser.id,
  type: NotificationType.SYSTEM,
  title: 'Welcome to CareerOS',
  message: 'Your account has been successfully created.',
  is_read: true,
  created_at: daysAgo(30)
}];