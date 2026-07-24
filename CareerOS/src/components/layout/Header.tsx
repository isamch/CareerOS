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
import { mockNotifications } from '@/lib/mockData';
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
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const unreadCount = mockNotifications.filter((n) => !n.is_read).length;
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
    <header className="sticky top-0 z-[200] flex h-10 w-full items-center justify-between border-b border-border bg-background/80 px-2.5 backdrop-blur-md sm:px-3 lg:px-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-md text-muted-foreground hover:bg-muted">
          
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-sm font-bold text-foreground leading-tight">{title}</h1>
          {subtitle &&
          <p className="text-[10px] text-muted-foreground hidden sm:block leading-none">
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
            className="flex items-center gap-1.5 h-7 w-7 sm:w-48 rounded-full sm:rounded-md border border-transparent sm:border-input bg-transparent sm:bg-muted/50 sm:px-2 text-[11px] text-muted-foreground hover:bg-muted transition-all focus:outline-none focus:ring-1 focus:ring-ring justify-center sm:justify-start font-medium">
            
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline-block">Search...</span>
            <span className="hidden sm:inline-block ml-auto text-[10px] border border-border rounded px-1 bg-background">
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
                className="absolute right-0 sm:right-auto sm:left-0 top-12 w-[calc(100vw-2rem)] sm:w-[400px] bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden">
                
                  <div className="p-3 border-b border-border flex items-center gap-2">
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
                    {searchQuery ?
                  <div className="p-4 text-center text-sm text-muted-foreground">
                        No results found for "{searchQuery}"
                      </div> :

                  <>
                        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Recent Searches
                        </div>
                        <button
                      onClick={() => {
                        router.push('/applications');
                        setIsSearchOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2 py-2 text-sm text-foreground hover:bg-muted rounded-md transition-colors">
                      
                          <Briefcase className="w-4 h-4 text-primary" />
                          <span>Frontend Developer at Google</span>
                        </button>
                        <button
                      onClick={() => {
                        router.push('/companies');
                        setIsSearchOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2 py-2 text-sm text-foreground hover:bg-muted rounded-md transition-colors">
                      
                          <Building2 className="w-4 h-4 text-warning" />
                          <span>Vercel</span>
                        </button>
                        <button
                      onClick={() => {
                        router.push('/tasks');
                        setIsSearchOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-2 py-2 text-sm text-foreground hover:bg-muted rounded-md transition-colors">
                      
                          <CheckSquare className="w-4 h-4 text-success" />
                          <span>Update LinkedIn Profile</span>
                        </button>
                      </>
                  }
                  </div>
                </motion.div>
              </>
            }
          </AnimatePresence>
        </div>

        {/* Notifications */}
        <button
          onClick={() => router.push('/notifications')}
          className="relative p-1.5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus:outline-none focus:ring-1 focus:ring-ring"
          aria-label="Notifications">
          
          <Bell className="w-3.5 h-3.5" />
          {unreadCount > 0 &&
          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent border border-background" />
          }
        </button>

        {/* User Profile */}
        {user &&
        <div className="relative" ref={profileRef}>
            <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[11px] font-bold hover:ring-2 hover:ring-primary/50 transition-all focus:outline-none focus:ring-1 focus:ring-primary"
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
              className="absolute right-0 top-12 w-56 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden py-1">
              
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
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                  
                      <User className="w-4 h-4 text-muted-foreground" />
                      Profile Settings
                    </button>
                    {isAdmin &&
                <button
                  onClick={() => {
                    router.push('/admin');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                  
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
                  className="w-full flex items-center justify-between px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                  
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
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors">
                  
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