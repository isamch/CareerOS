import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  Search,
  Bell,
  User,
  Shield,
  LogOut,
  Moon,
  Sun,
  Briefcase,
  Building2,
  CheckSquare } from
'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { getInitials } from '@/lib/utils';
import { listApplications, listCompanies, listNotifications, listTasks } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}
export function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    { id: string; type: 'application' | 'company' | 'task'; title: string; subtitle: string; href: string }[]
  >([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const { data: notifications } = useAsyncData(() => listNotifications(), []);
  const unreadCount = (notifications ?? []).filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!isSearchOpen) return;
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }
    let cancelled = false;
    setSearchLoading(true);
    const timer = window.setTimeout(() => {
      Promise.all([listApplications(), listCompanies(), listTasks()])
        .then(([applications, companies, tasks]) => {
          if (cancelled) return;
          const companyNames = new Map(companies.map((company) => [company.id, company.name]));
          const applicationResults = applications
            .filter((application) => {
              const company = application.company_id ? companyNames.get(application.company_id) : '';
              return (
                application.position.toLowerCase().includes(query) ||
                (company ?? '').toLowerCase().includes(query)
              );
            })
            .map((application) => ({
              id: application.id,
              type: 'application' as const,
              title: application.position,
              subtitle: `${application.company_id ? companyNames.get(application.company_id) ?? 'Company' : 'No company'} · ${application.status}`,
              href: `/applications/${application.id}`,
            }));
          const companyResults = companies
            .filter((company) =>
              [company.name, company.industry, company.location]
                .filter(Boolean)
                .some((value) => value!.toLowerCase().includes(query))
            )
            .map((company) => ({
              id: company.id,
              type: 'company' as const,
              title: company.name,
              subtitle: company.industry ?? company.location ?? 'Company',
              href: `/companies/${company.id}`,
            }));
          const taskResults = tasks
            .filter((task) =>
              [task.title, task.description].filter(Boolean).some((value) => value!.toLowerCase().includes(query))
            )
            .map((task) => ({
              id: task.id,
              type: 'task' as const,
              title: task.title,
              subtitle: `${task.type} · ${task.status}`,
              href: '/tasks',
            }));
          setSearchResults([...applicationResults, ...companyResults, ...taskResults].slice(0, 8));
        })
        .catch(() => {
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearchLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isSearchOpen, searchQuery]);
  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
      searchRef.current &&
      !searchRef.current.contains(event.target as Node))
      {
        setIsSearchOpen(false);
      }
      if (
      profileRef.current &&
      !profileRef.current.contains(event.target as Node))
      {
        setIsProfileOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);
  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
    router.push('/login');
  };
  return (
    <header className="sticky top-0 z-[200] flex h-14 w-full items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-5 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-md text-muted-foreground hover:bg-primary/10">
          
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-foreground leading-tight">{title}</h1>
          {subtitle &&
          <p className="text-xs text-muted-foreground hidden sm:block leading-none">
              {subtitle}
            </p>
          }
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Search */}
        <div className="relative" ref={searchRef}>
          <button
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-2 h-9 w-9 sm:w-56 rounded-full sm:rounded-lg border border-transparent sm:border-input bg-transparent sm:bg-muted/50 sm:px-3 text-sm text-muted-foreground hover:bg-primary/10 transition-all focus:outline-none focus:ring-1 focus:ring-ring justify-center sm:justify-start font-medium">
            
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline-block">Search...</span>
            <span className="hidden sm:inline-block ml-auto text-[11px] border border-border rounded px-1.5 py-0.5 bg-background">
              ⌘K
            </span>
          </button>

          <AnimatePresence>
            {isSearchOpen &&
            <>
                <motion.div
                initial={{
                  opacity: 0
                }}
                animate={{
                  opacity: 1
                }}
                exit={{
                  opacity: 0
                }}
                className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm sm:hidden"
                onClick={() => setIsSearchOpen(false)} />
              
                <motion.div
                initial={{
                  opacity: 0,
                  y: -10,
                  scale: 0.95
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1
                }}
                exit={{
                  opacity: 0,
                  y: -10,
                  scale: 0.95
                }}
                transition={{
                  duration: 0.15
                }}
                className="absolute right-0 sm:right-auto sm:left-0 top-12 w-[calc(100vw-2rem)] sm:w-[420px] bg-card border border-border rounded-xl shadow-xl z-[300] overflow-hidden">
                
                  <div className="p-4 border-b border-border flex items-center gap-3">
                    <Search className="w-4 h-4 text-muted-foreground" />
                    <input
                    type="text"
                    autoFocus
                    placeholder="Search applications, companies, tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-transparent border-none focus:outline-none text-sm text-foreground placeholder:text-muted-foreground" />
                  
                    <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border">
                      ESC
                    </span>
                  </div>
                  <div className="p-2 max-h-[300px] overflow-y-auto">
                    {searchQuery ? (
                      searchLoading ? (
                        <div className="p-4 text-center text-sm text-muted-foreground">Searching...</div>
                      ) : searchResults.length > 0 ? (
                        searchResults.map((result) => {
                          const Icon =
                            result.type === 'application'
                              ? Briefcase
                              : result.type === 'company'
                                ? Building2
                                : CheckSquare;
                          return (
                            <button
                              key={`${result.type}-${result.id}`}
                              onClick={() => {
                                router.push(result.href);
                                setIsSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="w-full flex items-center gap-3 px-2 py-2 text-sm text-foreground hover:bg-primary/10 rounded-md transition-colors text-left"
                            >
                              <Icon className="w-4 h-4 shrink-0 text-primary" />
                              <span className="min-w-0">
                                <span className="block truncate">{result.title}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {result.subtitle}
                                </span>
                              </span>
                            </button>
                          );
                        })
                      ) : (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                          No results found for &quot;{searchQuery}&quot;
                        </div>
                      )
                    ) : (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        Start typing to search your applications, companies and tasks.
                      </div>
                    )}
                  </div>
                </motion.div>
              </>
            }
          </AnimatePresence>
        </div>

        {/* Notifications */}
        <button
          onClick={() => router.push('/notifications')}
          className="relative p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-foreground transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
          aria-label="Notifications">
          
          <Bell className="w-4.5 h-4.5" />
          {unreadCount > 0 &&
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent border border-background" />
          }
        </button>

        {/* User Profile */}
        {user &&
        <div className="relative" ref={profileRef}>
            <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center text-sm font-bold hover:ring-2 hover:ring-primary/50 transition-all focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="User menu">
            
              {getInitials(user.name)}
            </button>

            <AnimatePresence>
              {isProfileOpen &&
            <motion.div
              initial={{
                opacity: 0,
                y: 10,
                scale: 0.95
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1
              }}
              exit={{
                opacity: 0,
                y: 10,
                scale: 0.95
              }}
              transition={{
                duration: 0.15
              }}
              className="absolute right-0 top-12 w-56 bg-card border border-border rounded-xl shadow-xl z-[300] overflow-hidden py-1">
              
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-sm font-medium text-foreground truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>

                  <div className="py-1 border-b border-border">
                    <button
                  onClick={() => {
                    router.push('/profile');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                  
                      <User className="w-4 h-4 text-muted-foreground" />
                      Profile Settings
                    </button>
                    {isAdmin &&
                <button
                  onClick={() => {
                    router.push('/admin');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                  
                        <Shield className="w-4 h-4 text-muted-foreground" />
                        Admin Panel
                      </button>
                }
                  </div>

                  <div className="py-1 border-b border-border">
                    <button
                  onClick={() => {
                    toggleTheme();
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                  
                      <div className="flex items-center gap-2">
                        {isDark ?
                    <Sun className="w-4 h-4 text-muted-foreground" /> :

                    <Moon className="w-4 h-4 text-muted-foreground" />
                    }
                        {isDark ? 'Light Mode' : 'Dark Mode'}
                      </div>
                    </button>
                  </div>

                  <div className="py-1">
                    <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/15 transition-colors">
                  
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </motion.div>
            }
            </AnimatePresence>
          </div>
        }
      </div>
    </header>);

}