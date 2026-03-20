import React, { useState } from 'react';
import { usePathname as useLocation } from 'next/navigation';

import { Sidebar } from './Sidebar';
import { Header } from './Header';
interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}
export function DashboardLayout({
  children,
  title,
  subtitle
}: DashboardLayoutProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-background flex">
      <Sidebar
        currentPath={location || '/'}
        isMobileOpen={isMobileOpen}
        onNavigate={() => setIsMobileOpen(false)} />
      

      {/* Mobile backdrop */}
      {isMobileOpen &&
      <div
        className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
        onClick={() => setIsMobileOpen(false)} />

      }

      <div className="flex-1 flex flex-col lg:pl-48 min-w-0">
        <Header
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setIsMobileOpen(true)} />
        
        <main className="flex-1 overflow-y-auto p-2.5 lg:p-3.5">
          <div className="max-w-none mx-auto animate-fadeIn">{children}</div>
        </main>
      </div>
    </div>);

}