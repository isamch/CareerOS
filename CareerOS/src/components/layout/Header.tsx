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
  const [activeIndex, setActiveIndex] = useState(0);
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
  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery, searchResults.length]);

  const openResult = (href: string) => {
    router.push(href);
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const quickLinks = [
    { label: 'Applications', description: 'Track your job applications', href: '/applications', icon: Briefcase },
    { label: 'Companies', description: 'Browse saved companies', href: '/companies', icon: Building2 },
    { label: 'Tasks', description: 'Open your task board', href: '/tasks', icon: CheckSquare },
  ];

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
            onClick={() => {
              setIsSearchOpen(true);
              setSearchQuery('');
              setActiveIndex(0);
            }}
            className="flex items-center gap-2 h-9 w-9 sm:w-56 rounded-full sm:rounded-lg border border-transparent sm:border-input bg-transparent sm:bg-muted/50 sm:px-3 text-sm text-muted-foreground hover:bg-primary/10 transition-all focus:outline-none focus:ring-1 focus:ring-ring justify-center sm:justify-start font-medium">
            
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline-block">Search...</span>
            <span className="hidden sm:inline-block ml-auto text-[11px] border border-border rounded px-1.5 py-0.5 bg-background">
              ⌘K
            </span>
          </button>

          <AnimatePresence>
            {isSearchOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-[300] flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
              >
                <div
                  className="absolute inset-0 bg-background/70 backdrop-blur-sm"
                  onClick={() => setIsSearchOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
                >
                  <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search applications, companies, tasks..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowDown') {
                          event.preventDefault();
                          setActiveIndex((current) =>
                            searchResults.length ? Math.min(current + 1, searchResults.length - 1) : 0
                          );
                        } else if (event.key === 'ArrowUp') {
                          event.preventDefault();
                          setActiveIndex((current) => Math.max(current - 1, 0));
                        } else if (event.key === 'Enter' && searchResults[activeIndex]) {
                          event.preventDefault();
                          openResult(searchResults[activeIndex].href);
                        }
                      }}
                      className="min-w-0 flex-1 border-none bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                    <span className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">
                      ESC
                    </span>
                  </div>

                  <div className="max-h-[55vh] overflow-y-auto p-2">
                    {searchQuery ? (
                      searchLoading ? (
                        <div className="p-6 text-center text-sm text-muted-foreground">Searching...</div>
                      ) : searchResults.length > 0 ? (
                        <div className="space-y-1">
                          {searchResults.map((result, index) => {
                            const Icon =
                              result.type === 'application'
                                ? Briefcase
                                : result.type === 'company'
                                  ? Building2
                                  : CheckSquare;
                            return (
                              <button
                                key={`${result.type}-${result.id}`}
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => openResult(result.href)}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                  activeIndex === index ? 'bg-primary/10' : 'hover:bg-muted/60'
                                }`}
                              >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-medium text-foreground">
                                    {result.title}
                                  </span>
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {result.subtitle}
                                  </span>
                                </span>
                                <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                                  {result.type}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-6 text-center">
                          <p className="text-sm text-foreground">No results found</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Nothing matched &quot;{searchQuery}&quot;.
                          </p>
                        </div>
                      )
                    ) : (
                      <div className="space-y-1">
                        <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Quick links
                        </p>
                        {quickLinks.map((link) => (
                          <button
                            key={link.href}
                            onClick={() => openResult(link.href)}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted/60"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <link.icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-foreground">{link.label}</span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {link.description}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
                    <span>Type to search across your workspace</span>
                    <span className="hidden sm:inline">↑ ↓ to navigate · ↵ to open · esc to close</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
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