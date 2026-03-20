import React from 'react';
import Link from 'next/link';

import {
  LayoutDashboard,
  Briefcase,
  Building2,
  CheckSquare,
  Target,
  Calendar,
  FileText,
  Bell,
  User,
  Shield,
  LogOut,
  Moon,
  Sun,
  Rocket } from
'lucide-react';
import { cn, getInitials } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { mockNotifications } from '@/lib/mockData';
interface SidebarProps {
  currentPath: string;
  onNavigate?: () => void;
  isMobileOpen?: boolean;
}
export function Sidebar({
  currentPath,
  onNavigate,
  isMobileOpen = false
}: SidebarProps) {
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const unreadCount = mockNotifications.filter((n) => !n.is_read).length;
  const navItems = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard
  },
  {
    name: 'Applications',
    path: '/applications',
    icon: Briefcase
  },
  {
    name: 'Companies',
    path: '/companies',
    icon: Building2
  },
  {
    name: 'Tasks',
    path: '/tasks',
    icon: CheckSquare
  },
  {
    name: 'Goals',
    path: '/goals',
    icon: Target
  },
  {
    name: 'Calendar',
    path: '/calendar',
    icon: Calendar
  },
  {
    name: 'CVs',
    path: '/cvs',
    icon: FileText
  },
  {
    name: 'Notifications',
    path: '/notifications',
    icon: Bell,
    badge: unreadCount
  }];

  const bottomItems = [
  {
    name: 'Profile',
    path: '/profile',
    icon: User
  },
  ...(isAdmin ?
  [
  {
    name: 'Admin Panel',
    path: '/admin',
    icon: Shield
  }] :

  [])];

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 w-48 bg-card border-r border-border flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0',
        isMobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
      
      {/* Brand */}
      <div className="h-10 flex items-center px-3 border-b border-border shrink-0">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 font-bold text-base tracking-tight"
          onClick={onNavigate}>
          
          <div className="bg-primary/10 text-primary p-0.5 rounded-md">
            <Rocket className="w-3.5 h-3.5" />
          </div>
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            CareerOS
          </span>
        </Link>
      </div>

      {/* Main Nav */}
      <div className="flex-1 overflow-y-auto py-2.5 px-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive = currentPath.startsWith(item.path);
          return (
            <Link
              key={item.name}
              href={item.path}
              onClick={onNavigate}
              className={cn(
                'flex items-center justify-between px-2 py-1 rounded-md text-[11px] font-medium transition-colors group',
                isActive ?
                'bg-primary/10 text-primary' :
                'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}>
              
              <div className="flex items-center gap-1.5">
                <item.icon
                  className={cn(
                    'w-3.5 h-3.5',
                    isActive ?
                    'text-primary' :
                    'text-muted-foreground group-hover:text-foreground'
                  )} />
                
                {item.name}
              </div>
              {item.badge !== undefined && item.badge > 0 &&
              <span className="bg-accent text-white text-[9px] font-bold px-1.5 py-0 rounded-full h-3.5 flex items-center">
                  {item.badge}
                </span>
              }
            </Link>);

        })}

        <div className="my-4 border-t border-border" />

        {bottomItems.map((item) => {
          const isActive = currentPath.startsWith(item.path);
          return (
            <Link
              key={item.name}
              href={item.path}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors group',
                isActive ?
                'bg-primary/10 text-primary' :
                'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}>
              
              <item.icon
                className={cn(
                  'w-3.5 h-3.5',
                  isActive ?
                  'text-primary' :
                  'text-muted-foreground group-hover:text-foreground'
                )} />
              
              {item.name}
            </Link>);

        })}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border shrink-0">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-medium text-muted-foreground">
            Theme
          </span>
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            
            {isDark ?
            <Sun className="w-4 h-4" /> :

            <Moon className="w-4 h-4" />
            }
          </button>
        </div>

        {user &&
        <div className="flex items-center justify-between gap-3 p-2 rounded-lg bg-muted/50 border border-border/50">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                {getInitials(user.name)}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-medium text-foreground truncate">
                  {user.name}
                </span>
                <span className="text-xs text-muted-foreground truncate">
                  {user.role}
                </span>
              </div>
            </div>
            <button
            onClick={logout}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
            title="Logout">
            
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        }
      </div>
    </aside>);

}