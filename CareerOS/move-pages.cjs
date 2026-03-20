const fs = require('fs');
const path = require('path');

const routes = [
  { path: 'app/(auth)/login/page.tsx', comp: 'pages/auth/LoginPage.tsx' },
  { path: 'app/(auth)/register/page.tsx', comp: 'pages/auth/RegisterPage.tsx' },
  { path: 'app/(dashboard)/dashboard/page.tsx', comp: 'pages/DashboardPage.tsx' },
  { path: 'app/(dashboard)/applications/page.tsx', comp: 'pages/ApplicationsPage.tsx' },
  { path: 'app/(dashboard)/applications/[id]/page.tsx', comp: 'pages/ApplicationDetailPage.tsx' },
  { path: 'app/(dashboard)/companies/page.tsx', comp: 'pages/CompaniesPage.tsx' },
  { path: 'app/(dashboard)/companies/[id]/page.tsx', comp: 'pages/CompanyDetailPage.tsx' },
  { path: 'app/(dashboard)/tasks/page.tsx', comp: 'pages/TasksPage.tsx' },
  { path: 'app/(dashboard)/goals/page.tsx', comp: 'pages/GoalsPage.tsx' },
  { path: 'app/(dashboard)/calendar/page.tsx', comp: 'pages/CalendarPage.tsx' },
  { path: 'app/(dashboard)/cvs/page.tsx', comp: 'pages/CVsPage.tsx' },
  { path: 'app/(dashboard)/notifications/page.tsx', comp: 'pages/NotificationsPage.tsx' },
  { path: 'app/(dashboard)/profile/page.tsx', comp: 'pages/ProfilePage.tsx' },
  { path: 'app/admin/page.tsx', comp: 'pages/admin/AdminDashboard.tsx' },
  // Special redirect for root page
  { path: 'app/page.tsx', comp: 'pages/DashboardPage.tsx' }
];

const basePath = path.join(__dirname, 'src');

routes.forEach(route => {
  const compPath = path.join(basePath, route.comp);
  const destPath = path.join(basePath, route.path);
  
  if (fs.existsSync(compPath)) {
    let content = fs.readFileSync(compPath, 'utf8');
    if (!content.includes('"use client"')) {
      content = '"use client";\n' + content;
    }

    // Default export is required for Next.js pages
    // The previous components were exported as `export function DashboardPage() {}`
    // We need to change that to `export default function...`
    const functionNameMatch = content.match(/export\s+function\s+([A-Za-z0-9_]+)\s*\(/);
    if (functionNameMatch) {
       content = content.replace(/export\s+function/, 'export default function');
    }

    fs.writeFileSync(destPath, content);
    console.log('Moved', route.comp, 'to', route.path);
  } else {
    console.log('Skipping missing file:', compPath);
  }
});
