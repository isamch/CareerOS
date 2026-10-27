import React, { useState } from 'react';
import { usePathname as useLocation } from 'next/navigation';

import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { cn } from '@/lib/utils';
interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  fillHeight?: boolean;
}
export function DashboardLayout({
  children,
  title,
  subtitle,
  fillHeight = false
}: DashboardLayoutProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();
  return (
    <div
      className={cn(
        'bg-slate-50/50 dark:bg-background flex',
        fillHeight ? 'h-dvh overflow-hidden' : 'min-h-screen'
      )}
    >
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

      <div className="flex-1 flex flex-col lg:pl-56 min-w-0 min-h-0">
        <Header
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setIsMobileOpen(true)} />
        
        <main
          className={cn(
            'flex-1 p-4 lg:p-6',
            fillHeight
              ? 'flex min-h-0 flex-col overflow-hidden'
              : 'overflow-y-auto'
          )}
        >
          <div
            className={cn(
              'w-full max-w-none mx-auto animate-fadeIn',
              fillHeight && 'flex min-h-0 flex-1 flex-col'
            )}
          >
            {children}
          </div>
        </main>
      </div>
    </div>);

}