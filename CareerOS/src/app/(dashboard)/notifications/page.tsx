"use client";
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Check,
  Trash2,
  Info,
  Target,
  Zap,
  Clock,
  CheckSquare,
  Settings,
  ChevronDown } from
'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { useTheme } from '@/contexts/ThemeContext';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  setNotificationRead
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { CardsSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { NotificationType } from '@/lib/types';
import { formatRelativeDate } from '@/lib/utils';
type FilterTab = 'ALL' | 'UNREAD' | 'READ';
export default function NotificationsPage() {
  const toast = useToast();
  const { data: notificationsData, setData: setNotifications, loading: notificationsLoading } = useAsyncData(
    () => listNotifications(),
    []
  );
  const notifications = notificationsData ?? [];
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [typeFilter, setTypeFilter] = useState<NotificationType | 'ALL'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    'ALL_READ' | 'SELECTED' | string | null>(
    null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const typeFilterRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-dropdown]')) {
        setTypeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalCount = notifications.length;
  const lastReceived =
  notifications.length > 0 ?
  formatRelativeDate(notifications[0].created_at) :
  'Never';
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const matchTab =
      activeTab === 'ALL' ||
      activeTab === 'UNREAD' && !n.is_read ||
      activeTab === 'READ' && n.is_read;
      const matchType = typeFilter === 'ALL' || n.type === typeFilter;
      return matchTab && matchType;
    });
  }, [notifications, activeTab, typeFilter]);
  const persistRead = async (ids: string[], isRead: boolean) => {
    setNotifications((prev) => (prev ?? []).map((n) => (ids.includes(n.id) ? { ...n, is_read: isRead } : n)));
    try {
      await Promise.all(ids.map((id) => setNotificationRead(id, isRead)));
    } catch (error) {
      setNotifications((prev) =>
        (prev ?? []).map((n) => (ids.includes(n.id) ? { ...n, is_read: !isRead } : n))
      );
      toast.error(error instanceof Error ? error.message : 'Could not update the notification');
    }
  };
  const handleMarkRead = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    void persistRead([id], true);
  };
  const handleMarkUnread = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    void persistRead([id], false);
  };
  const handleMarkAllRead = async () => {
    const previous = notifications;
    setNotifications((prev) => (prev ?? []).map((n) => ({ ...n, is_read: true })));
    try {
      await markAllNotificationsRead();
      toast.success('All notifications marked as read.');
    } catch (error) {
      setNotifications(previous);
      toast.error(error instanceof Error ? error.message : 'Could not update the notifications');
    }
  };
  const handleMarkSelectedRead = () => {
    const ids = [...selectedIds];
    setSelectedIds(new Set());
    void persistRead(ids, true);
  };
  const handleDeleteConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    let ids: string[] = [];
    if (deleteTarget === 'ALL_READ') {
      ids = notifications.filter((n) => n.is_read).map((n) => n.id);
    } else if (deleteTarget === 'SELECTED') {
      ids = notifications.filter((n) => selectedIds.has(n.id)).map((n) => n.id);
      setSelectedIds(new Set());
    } else if (typeof deleteTarget === 'string') {
      ids = [deleteTarget];
    }
    const previous = notifications;
    setNotifications((prev) => (prev ?? []).filter((n) => !ids.includes(n.id)));
    setDeleteModalOpen(false);
    setDeleteTarget(null);
    try {
      await Promise.all(ids.map((id) => deleteNotification(id)));
      toast.success(ids.length > 1 ? 'Notifications deleted.' : 'Notification deleted.');
    } catch (error) {
      setNotifications(previous);
      toast.error(error instanceof Error ? error.message : 'Could not delete the notifications');
    } finally {
      setIsDeleting(false);
    }
  };
  const toggleSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);else
    newSet.add(id);
    setSelectedIds(newSet);
  };
  const toggleAllSelection = () => {
    if (
    selectedIds.size === filteredNotifications.length &&
    filteredNotifications.length > 0)
    {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredNotifications.map((n) => n.id)));
    }
  };
  const getIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.REMINDER:
        return <Clock className="w-5 h-5 text-warning" />;
      case NotificationType.INSIGHT:
        return <Info className="w-5 h-5 text-primary" />;
      case NotificationType.GOAL:
        return <Target className="w-5 h-5 text-success" />;
      case NotificationType.MOTIVATION:
        return <Zap className="w-5 h-5 text-accent" />;
      case NotificationType.SYSTEM:
        return <Settings className="w-5 h-5 text-muted-foreground" />;
    }
  };
  const getDeleteModalDetails = () => {
    if (deleteTarget === 'ALL_READ')
    return {
      title: 'Clear Read Notifications',
      desc: 'Are you sure you want to delete all read notifications? This cannot be undone.'
    };
    if (deleteTarget === 'SELECTED')
    return {
      title: 'Delete Selected',
      desc: `Are you sure you want to delete ${selectedIds.size} selected notification(s)?`
    };
    return {
      title: 'Delete Notification',
      desc: 'Are you sure you want to delete this notification?'
    };
  };
  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Stay updated on your job search progress">
      
      <div className="pb-20 relative">
        {/* Stats Summary */}
        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground mb-6 bg-muted/30 p-2 rounded-lg border border-border inline-flex">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary"></span>{' '}
            {unreadCount} unread
          </span>
          <span>•</span>
          <span>{totalCount} total</span>
          <span>•</span>
          <span>Last received {lastReceived}</span>
        </div>

        {/* Top Controls */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          {/* Tabs */}
          <div className="flex bg-muted/50 p-1 rounded-lg border border-border">
            {(['ALL', 'UNREAD', 'READ'] as FilterTab[]).map((tab) =>
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 text-sm font-bold rounded-md transition-all ${activeTab === tab ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
              
                {tab === 'ALL' ? 'All' : tab === 'UNREAD' ? 'Unread' : 'Read'}
              </button>
            )}
          </div>

          {/* Type Filters & Actions */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div data-dropdown onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  data-dropdown
                  ref={typeFilterRef}
                  onClick={() => setTypeDropdownOpen(!typeDropdownOpen)}
                  className="w-40 h-9 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                  style={selectStyle}
                >
                  <span className="text-sm text-foreground font-medium">
                    {typeFilter === 'ALL' ? 'All Types' : typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1).toLowerCase() + 's'}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${typeDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                <FloatingMenu
                  open={typeDropdownOpen}
                  onClose={() => setTypeDropdownOpen(false)}
                  triggerRef={typeFilterRef}
                >
                  {[
                    { value: 'ALL' as const, label: 'All Types' },
                    { value: NotificationType.REMINDER, label: 'Reminders' },
                    { value: NotificationType.INSIGHT, label: 'Insights' },
                    { value: NotificationType.GOAL, label: 'Goals' },
                    { value: NotificationType.MOTIVATION, label: 'Motivation' },
                    { value: NotificationType.SYSTEM, label: 'System' },
                  ].map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => { setTypeFilter(value); setTypeDropdownOpen(false); }}
                      className={`w-full flex items-center px-3 py-2 text-sm transition-colors ${
                        typeFilter === value ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-primary/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </FloatingMenu>
              </div>
            

            <div className="flex gap-2 ml-auto">
              {unreadCount > 0 &&
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllRead}
                icon={<Check className="w-4 h-4" />}>
                
                  Mark All Read
                </Button>
              }
              {notifications.some((n) => n.is_read) &&
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:bg-destructive/15"
                onClick={() => {
                  setDeleteTarget('ALL_READ');
                  setDeleteModalOpen(true);
                }}>
                
                  Clear Read
                </Button>
              }
            </div>
          </div>
        </div>

        {/* List Header */}
        {filteredNotifications.length > 0 &&
        <div className="flex items-center px-4 py-2 mb-2">
            <button
            onClick={toggleAllSelection}
            className={`w-4 h-4 rounded border flex items-center justify-center mr-4 transition-colors ${selectedIds.size === filteredNotifications.length && filteredNotifications.length > 0 ? 'bg-primary border-primary text-white' : 'border-input bg-background'}`}>
            
              {selectedIds.size === filteredNotifications.length &&
            filteredNotifications.length > 0 &&
            <Check className="w-3 h-3" />
            }
            </button>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {selectedIds.size > 0 ?
            `${selectedIds.size} selected` :
            'Select All'}
            </span>
          </div>
        }

        {/* Notification List */}
        {notificationsLoading && <CardsSkeleton count={4} />}
        <div className={notificationsLoading ? 'hidden' : 'space-y-3'}>
          <AnimatePresence mode="popLayout">
            {filteredNotifications.map((notification, index) => {
              const isSelected = selectedIds.has(notification.id);
              const isExpanded = expandedId === notification.id;
              return (
                <motion.div
                  layout
                  key={notification.id}
                  initial={{
                    opacity: 0,
                    y: 10
                  }}
                  animate={{
                    opacity: 1,
                    y: 0
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.95
                  }}
                  transition={{
                    delay: index * 0.05,
                    duration: 0.2
                  }}
                  className={`relative rounded-xl border transition-all overflow-hidden cursor-pointer
                    ${!notification.is_read ? 'bg-primary/5 border-primary/20 shadow-sm' : 'bg-card border-border'}
                    ${isSelected ? 'ring-1 ring-primary' : ''}
                  `}
                  onClick={() =>
                  setExpandedId(isExpanded ? null : notification.id)
                  }>
                  
                  {/* Unread Indicator Line */}
                  {!notification.is_read &&
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                  }

                  <div className="p-4 flex items-start gap-4">
                    {/* Checkbox */}
                    <button
                      onClick={(e) => toggleSelection(notification.id, e)}
                      className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-primary border-primary text-white' : 'border-input bg-background hover:border-primary/50'}`}>
                      
                      {isSelected && <Check className="w-3 h-3" />}
                    </button>

                    {/* Icon */}
                    <div
                      className={`p-2 rounded-full shrink-0 ${!notification.is_read ? 'bg-background shadow-sm' : 'bg-muted'}`}>
                      
                      {getIcon(notification.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 mb-1">
                        <h4
                          className={`text-sm truncate pr-4 ${!notification.is_read ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'}`}>
                          
                          {notification.title}
                        </h4>
                        <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                          {formatRelativeDate(notification.created_at)}
                        </span>
                      </div>

                      <p
                        className={`text-sm ${isExpanded ? 'whitespace-pre-wrap text-foreground' : 'truncate text-muted-foreground'}`}>
                        
                        {notification.message}
                      </p>

                      {/* Expanded Actions */}
                      <AnimatePresence>
                        {isExpanded &&
                        <motion.div
                          initial={{
                            height: 0,
                            opacity: 0
                          }}
                          animate={{
                            height: 'auto',
                            opacity: 1
                          }}
                          exit={{
                            height: 0,
                            opacity: 0
                          }}
                          className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
                          
                            <Badge
                            variant="outline"
                            className="text-[10px] uppercase">
                            
                              {notification.type}
                            </Badge>

                            <div className="flex items-center gap-2">
                              {notification.is_read ?
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) =>
                              handleMarkUnread(notification.id, e)
                              }>
                              
                                  Mark Unread
                                </Button> :

                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={(e) =>
                              handleMarkRead(notification.id, e)
                              }
                              icon={<Check className="w-4 h-4" />}>
                              
                                  Mark Read
                                </Button>
                            }
                              <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/15"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(notification.id);
                                setDeleteModalOpen(true);
                              }}
                              icon={<Trash2 className="w-4 h-4" />}>
                              
                                Delete
                              </Button>
                            </div>
                          </motion.div>
                        }
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>);

            })}
          </AnimatePresence>

          {!notificationsLoading && filteredNotifications.length === 0 &&
          <motion.div
            initial={{
              opacity: 0
            }}
            animate={{
              opacity: 1
            }}
            className="text-center py-16 bg-card border border-border border-dashed rounded-xl">
            
              <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
              <h3 className="text-lg font-medium text-foreground">
                {notifications.length === 0 ?
              'All caught up!' :
              'No notifications found'}
              </h3>
              <p className="text-muted-foreground mt-1">
                {notifications.length === 0 ?
              'You have no notifications at the moment.' :
              'Try changing your filters to see more.'}
              </p>
            </motion.div>
          }
        </div>

        {/* Floating Bulk Action Bar */}
        <AnimatePresence>
          {selectedIds.size > 0 &&
          <motion.div
            initial={{
              y: 100,
              opacity: 0
            }}
            animate={{
              y: 0,
              opacity: 1
            }}
            exit={{
              y: 100,
              opacity: 0
            }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-card border border-border shadow-xl rounded-full px-6 py-3 flex items-center gap-6 z-40">
            
              <span className="text-sm font-medium text-foreground whitespace-nowrap">
                {selectedIds.size} selected
              </span>
              <div className="w-px h-4 bg-border" />
              <div className="flex items-center gap-2">
                <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkSelectedRead}
                icon={<CheckSquare className="w-4 h-4" />}>
                
                  Mark Read
                </Button>
                <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:bg-destructive/15"
                onClick={() => {
                  setDeleteTarget('SELECTED');
                  setDeleteModalOpen(true);
                }}
                icon={<Trash2 className="w-4 h-4" />}>
                
                  Delete
                </Button>
                <button
                onClick={() => setSelectedIds(new Set())}
                className="ml-2 p-1 text-muted-foreground hover:bg-primary/10 rounded-full">
                
                  <span className="sr-only">Close</span>
                  <svg
                  width="15"
                  height="15"
                  viewBox="0 0 15 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg">
                  
                    <path
                    d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
                    fill="currentColor"
                    fillRule="evenodd"
                    clipRule="evenodd">
                  </path>
                  </svg>
                </button>
              </div>
            </motion.div>
          }
        </AnimatePresence>
      </div>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={handleDeleteConfirm}
        loading={isDeleting}
        title={getDeleteModalDetails().title}
        description={getDeleteModalDetails().desc} />
      
    </DashboardLayout>);

}