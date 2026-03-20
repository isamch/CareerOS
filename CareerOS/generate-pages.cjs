const fs = require('fs');
const path = require('path');

const routes = [
  { path: 'app/(auth)/login/page.tsx', comp: '../../../pages/auth/LoginPage', name: 'LoginPage' },
  { path: 'app/(auth)/register/page.tsx', comp: '../../../pages/auth/RegisterPage', name: 'RegisterPage' },
  { path: 'app/(dashboard)/dashboard/page.tsx', comp: '../../../pages/DashboardPage', name: 'DashboardPage' },
  { path: 'app/(dashboard)/applications/page.tsx', comp: '../../../pages/ApplicationsPage', name: 'ApplicationsPage' },
  { path: 'app/(dashboard)/applications/[id]/page.tsx', comp: '../../../../pages/ApplicationDetailPage', name: 'ApplicationDetailPage' },
  { path: 'app/(dashboard)/companies/page.tsx', comp: '../../../pages/CompaniesPage', name: 'CompaniesPage' },
  { path: 'app/(dashboard)/companies/[id]/page.tsx', comp: '../../../../pages/CompanyDetailPage', name: 'CompanyDetailPage' },
  { path: 'app/(dashboard)/tasks/page.tsx', comp: '../../../pages/TasksPage', name: 'TasksPage' },
  { path: 'app/(dashboard)/goals/page.tsx', comp: '../../../pages/GoalsPage', name: 'GoalsPage' },
  { path: 'app/(dashboard)/calendar/page.tsx', comp: '../../../pages/CalendarPage', name: 'CalendarPage' },
  { path: 'app/(dashboard)/cvs/page.tsx', comp: '../../../pages/CVsPage', name: 'CVsPage' },
  { path: 'app/(dashboard)/notifications/page.tsx', comp: '../../../pages/NotificationsPage', name: 'NotificationsPage' },
  { path: 'app/(dashboard)/profile/page.tsx', comp: '../../../pages/ProfilePage', name: 'ProfilePage' },
  { path: 'app/admin/page.tsx', comp: '../../pages/admin/AdminDashboard', name: 'AdminDashboard' },
  { path: 'app/page.tsx', comp: '../pages/DashboardPage', name: 'DashboardPage' }
];

const basePath = 'C:/Users/Youcode/Desktop/ALL/myTests/portfolios/project for portfolio/work in/CareerOS/src';

routes.forEach(route => {
  const fullPath = path.join(basePath, route.path);
  const dir = path.dirname(fullPath);
  
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  const content = `"use client";
import { ${route.name} } from '${route.comp}';

export default function Page() {
  return <${route.name} />;
}
`;
  fs.writeFileSync(fullPath, content);
  console.log('Created: ' + fullPath);
});
