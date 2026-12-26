"use client";
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Video,
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Trash2,
  List,
  LayoutGrid,
  Bell,
  Search,
  ArrowUpRight,
  Zap,
} from 'lucide-react';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { TimePicker } from '@/components/ui/TimePicker';
import { Textarea } from '@/components/ui/Textarea';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { CardsSkeleton } from '@/components/ui/Skeleton';
import { createEvent, deleteEvent, listEvents } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { EventType, EventPriority, Event as CalEvent } from '@/lib/types';

type ViewMode = 'calendar' | 'list';

function toLocalDateTimeInput(date: Date): string {
  const tz = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tz).toISOString().slice(0, 16);
}


export default function CalendarPage() {
  const router = useRouter();
  const toast = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { data: eventsData, setData: setEvents, loading: eventsLoading } = useAsyncData(() => listEvents(), []);
  const events = eventsData ?? [];
  const [activeFilters, setActiveFilters] = useState<Set<EventType | 'ALL'>>(new Set(['ALL']));
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'month'>('all');

  // Quick Add Modal
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickEvent, setQuickEvent] = useState<Partial<CalEvent>>({
    type: EventType.INTERVIEW,
    date: toLocalDateTimeInput(new Date()),
  });

  // FloatingMenu refs & state for Quick Add
  const typeRef = useRef<HTMLButtonElement>(null);
  const dateRef = useRef<HTMLButtonElement>(null);
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());

  // Month/Year Picker
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const monthPickerRef = useRef<HTMLButtonElement>(null);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
  const [pickerMonth, setPickerMonth] = useState(new Date().getMonth());

  // Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<CalEvent | null>(null);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [isDeletingEvent, setIsDeletingEvent] = useState(false);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-dropdown]')) {
        setTypeDropdownOpen(false);
        setDateDropdownOpen(false);
        setMonthPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  // Calendar Math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push({ date: new Date(year, month - 1, daysInPrevMonth - firstDayOfMonth + i + 1), isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    return days;
  }, [year, month, daysInMonth, daysInPrevMonth, firstDayOfMonth]);

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const handleToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  const toggleFilter = (filter: EventType | 'ALL') => {
    const f = new Set(activeFilters);
    if (filter === 'ALL') { f.clear(); f.add('ALL'); }
    else {
      f.delete('ALL');
      if (f.has(filter)) { f.delete(filter); if (f.size === 0) f.add('ALL'); }
      else f.add(filter);
    }
    setActiveFilters(f);
  };

  const filteredEvents = useMemo(() => {
    let evts = activeFilters.has('ALL') ? events : events.filter((e) => activeFilters.has(e.type));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      evts = evts.filter((e) => e.title.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q));
    }
    return evts;
  }, [events, activeFilters, searchQuery]);

  const selectedDayEvents = useMemo(() => {
    return filteredEvents
      .filter((e) => {
        const d = new Date(e.date);
        return d.getDate() === selectedDate.getDate() && d.getMonth() === selectedDate.getMonth() && d.getFullYear() === selectedDate.getFullYear();
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredEvents, selectedDate]);

  // Group events for list view
  const groupedEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    let evts = [...filteredEvents];
    if (dateFilter === 'today') {
      evts = evts.filter((e) => { const d = new Date(e.date); return d.toDateString() === today.toDateString(); });
    } else if (dateFilter === 'tomorrow') {
      evts = evts.filter((e) => { const d = new Date(e.date); return d.toDateString() === tomorrow.toDateString(); });
    } else if (dateFilter === 'week') {
      evts = evts.filter((e) => { const d = new Date(e.date); return d >= today && d <= weekEnd; });
    } else if (dateFilter === 'month') {
      evts = evts.filter((e) => { const d = new Date(e.date); return d >= today && d <= monthEnd; });
    }

    const sorted = evts.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const upcoming = sorted.filter((e) => new Date(e.date) >= today);
    const past = sorted.filter((e) => new Date(e.date) < today).reverse();
    return { upcoming, past };
  }, [filteredEvents, dateFilter]);

  const getTypeConfig = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW: return { icon: <Video className="w-4 h-4" />, color: 'text-primary', bg: 'bg-primary', dotBg: 'bg-primary', border: 'border-primary', cardBorder: 'border-primary/30', cardHover: 'hover:border-primary/60 hover:bg-primary/5', label: 'Interview' };
      case EventType.DEADLINE: return { icon: <AlertCircle className="w-4 h-4" />, color: 'text-destructive', bg: 'bg-destructive', dotBg: 'bg-destructive', border: 'border-destructive', cardBorder: 'border-destructive/30', cardHover: 'hover:border-destructive/60 hover:bg-destructive/5', label: 'Deadline' };
      case EventType.REMINDER: return { icon: <Bell className="w-4 h-4" />, color: 'text-warning', bg: 'bg-warning', dotBg: 'bg-warning', border: 'border-warning', cardBorder: 'border-warning/30', cardHover: 'hover:border-warning/60 hover:bg-warning/5', label: 'Reminder' };
      case EventType.TASK: return { icon: <CheckCircle2 className="w-4 h-4" />, color: 'text-success', bg: 'bg-success', dotBg: 'bg-success', border: 'border-success', cardBorder: 'border-success/30', cardHover: 'hover:border-success/60 hover:bg-success/5', label: 'Task' };
      default: return { icon: <CalendarIcon className="w-4 h-4" />, color: 'text-muted-foreground', bg: 'bg-muted', dotBg: 'bg-muted-foreground', border: 'border-border', cardBorder: 'border-border/60', cardHover: 'hover:border-border hover:bg-muted/50', label: 'Event' };
    }
  };

  const isToday = (date: Date) => {
    const t = new Date();
    return date.getDate() === t.getDate() && date.getMonth() === t.getMonth() && date.getFullYear() === t.getFullYear();
  };

  // Quick Add
  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingEvent) return;
    if (!quickEvent.title || !quickEvent.date) {
      toast.error('Please add an event title and date.');
      return;
    }
    setIsCreatingEvent(true);
    const eventDate = new Date(quickEvent.date);
    try {
      const event = await createEvent({
        title: quickEvent.title,
        type: (quickEvent.type as EventType) ?? EventType.INTERVIEW,
        date: eventDate.toISOString(),
        description: quickEvent.description ?? null
      });
      setEvents((prev) => [...(prev ?? []), event]);
      setIsQuickAddOpen(false);
      setTypeDropdownOpen(false);
      setDateDropdownOpen(false);
      setQuickEvent({ type: EventType.INTERVIEW, date: toLocalDateTimeInput(new Date()) });
      setCurrentDate(new Date(eventDate.getFullYear(), eventDate.getMonth(), 1));
      setSelectedDate(eventDate);
      toast.success('Event created.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the event');
    } finally {
      setIsCreatingEvent(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!eventToDelete || isDeletingEvent) return;
    setIsDeletingEvent(true);
    try {
      await deleteEvent(eventToDelete.id);
      setEvents((prev) => (prev ?? []).filter((e) => e.id !== eventToDelete.id));
      setDeleteModalOpen(false);
      setEventToDelete(null);
      toast.success('Event deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the event');
    } finally {
      setIsDeletingEvent(false);
    }
  };

  const setQuickDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(10, 0, 0, 0);
    const tz = d.getTimezoneOffset() * 60000;
    setQuickEvent({ ...quickEvent, date: new Date(d.getTime() - tz).toISOString().slice(0, 16) });
  };

  // Event Card for list view
  const EventCard = ({ event, compact = false }: { event: CalEvent; compact?: boolean }) => {
    const cfg = getTypeConfig(event.type);
    const isPast = new Date(event.date) < new Date();
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`bg-card border rounded-xl overflow-hidden shadow-sm border-l-2 ${cfg.border} cursor-pointer group transition-all hover:shadow-md hover:-translate-y-0.5`}
        onClick={() => router.push(`/calendar/${event.id}`)}
      >
        <div className="p-4 relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className={`p-2 rounded-lg ${cfg.color} shrink-0 mt-0.5`} style={{ background: 'transparent' }}>
                <div className={cfg.color}>{cfg.icon}</div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <Badge variant="outline" className="text-xs uppercase tracking-wide">
                    {cfg.label}
                  </Badge>
                  {event.priority === EventPriority.HIGH && <Badge variant="destructive" size="sm">High</Badge>}
                  {isPast && <Badge variant="outline" size="sm" className="text-muted-foreground">Past</Badge>}
                </div>
                <h4 className={`font-bold text-sm text-foreground group-hover:text-primary transition-colors ${compact ? 'truncate' : ''}`}>
                  {event.title}
                </h4>
                {!compact && event.description && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
                )}
                {!compact && (event.location || event.meeting_url) && (
                  <div className="flex items-center gap-1 mt-1.5">
                    {event.location && <span className="text-sm text-muted-foreground">📍 {event.location}</span>}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="ghost"
                className="w-11 h-11 p-0"
                onClick={(e) => { e.stopPropagation(); router.push(`/calendar/${event.id}`); }}
              >
                <ArrowUpRight className="w-6 h-6" />
              </Button>
              <Button
                variant="ghost"
                className="w-11 h-11 p-0 text-destructive hover:bg-destructive/15"
                onClick={(e) => { e.stopPropagation(); setEventToDelete(event); setDeleteModalOpen(true); }}
              >
                <Trash2 className="w-6 h-6" />
              </Button>
            </div>

          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <DashboardLayout title="Calendar" subtitle="Plan and manage your schedule">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Filters */}
        <div className="flex overflow-x-auto gap-2 pb-1 hide-scrollbar flex-1 items-center">
          {([
            { key: 'ALL', label: 'All', activeClass: 'bg-primary text-white border-primary' },
            { key: EventType.INTERVIEW, label: 'Interviews', activeClass: 'bg-primary/10 text-primary border-primary/30' },
            { key: EventType.DEADLINE, label: 'Deadlines', activeClass: 'bg-destructive/10 text-destructive border-destructive/30' },
            { key: EventType.REMINDER, label: 'Reminders', activeClass: 'bg-warning/10 text-warning-foreground border-warning/30' },
            { key: EventType.TASK, label: 'Tasks', activeClass: 'bg-success/10 text-success border-success/30' },
          ] as const).map(({ key, label, activeClass }) => (
            <button
              key={key}
              onClick={() => toggleFilter(key as EventType | 'ALL')}
              className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                activeFilters.has(key as EventType | 'ALL')
                  ? activeClass
                  : 'bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* View Toggle + Add Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-muted/60 rounded-lg p-1 border border-border">
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'calendar' ? 'bg-background shadow text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-background shadow text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <Button
            variant="outline"
            icon={<Zap className="w-4 h-4" />}
            onClick={() => {
              const d = new Date(selectedDate);
              d.setHours(10, 0, 0, 0);
              const tz = d.getTimezoneOffset() * 60000;
              setQuickEvent({ ...quickEvent, date: new Date(d.getTime() - tz).toISOString().slice(0, 16) });
              setIsQuickAddOpen(true);
            }}
          >
            Quick Add
          </Button>

          <Button
            icon={<Plus className="w-4 h-4" />}
            onClick={() => router.push('/calendar/new')}
          >
            Add Event
          </Button>
        </div>
      </div>

      {eventsLoading ? (
        <div className="pt-2"><CardsSkeleton count={6} /></div>
      ) : (
      <AnimatePresence mode="wait">
        {viewMode === 'calendar' ? (
          /* ======================== CALENDAR VIEW ======================== */
          <motion.div key="calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col lg:flex-row gap-4 items-start">
            {/* Calendar Grid */}
            <div className="flex-1 w-full">
              <Card padding="none" className="overflow-hidden border-border/50 shadow-sm">
                {/* Header */}
                <div className="flex items-center justify-between p-3 border-b border-border bg-muted/10">
                  <div className="flex items-center bg-background rounded-lg p-1 border border-border shadow-sm">
                    <Button variant="ghost" size="sm" onClick={handlePrevMonth} className="px-1.5 h-8">
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <button
                      type="button"
                      data-dropdown
                      ref={monthPickerRef}
                      onClick={() => {
                        if (!monthPickerOpen) {
                          setPickerYear(currentDate.getFullYear());
                          setPickerMonth(currentDate.getMonth());
                        }
                        setMonthPickerOpen(!monthPickerOpen);
                      }}
                      className="px-3 h-8 rounded-md text-sm font-bold text-foreground hover:bg-primary/10 transition-colors"
                    >
                      {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </button>
                    <Button variant="ghost" size="sm" onClick={handleNextMonth} className="px-1.5 h-8">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Days Header */}
                <div className="grid grid-cols-7 border-b border-border bg-muted/20">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="py-2 text-center text-[11px] font-bold text-muted-foreground uppercase tracking-tight">{d}</div>
                  ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-7 auto-rows-fr bg-border gap-px">
                  {calendarDays.map((dayObj, i) => {
                    const dayIsToday = isToday(dayObj.date);
                    const isSelected = selectedDate?.toDateString() === dayObj.date.toDateString();
                    const dayEvents = filteredEvents.filter((e) => {
                      const d = new Date(e.date);
                      return d.getDate() === dayObj.date.getDate() && d.getMonth() === dayObj.date.getMonth() && d.getFullYear() === dayObj.date.getFullYear();
                    });
                    return (
                      <div
                        key={i}
                        onClick={() => setSelectedDate(dayObj.date)}
                        className={`min-h-[80px] sm:min-h-[100px] bg-card p-2 transition-colors cursor-pointer hover:bg-muted/50 flex flex-col gap-1.5
                          ${!dayObj.isCurrentMonth ? 'opacity-40 bg-muted/10' : ''}
                          ${isSelected ? 'ring-2 ring-inset ring-primary bg-primary/5 z-10 relative' : ''}
                        `}
                      >
                        <div className="flex items-start justify-between">
                          <span className={`text-xs font-bold w-7 h-7 flex items-center justify-center rounded-full shrink-0 ${dayIsToday ? 'bg-primary text-white' : 'text-foreground'}`}>
                            {dayObj.date.getDate()}
                          </span>
                          {dayEvents.length > 0 && (
                            <span className="text-xs text-muted-foreground font-medium sm:hidden">{dayEvents.length}</span>
                          )}
                        </div>
                        <div className="flex sm:flex-col flex-wrap gap-1 w-full">
                          {dayEvents.slice(0, 3).map((event) => {
                            const cfg = getTypeConfig(event.type);
                            return (
                              <div
                                key={event.id}
                                onClick={(e) => { e.stopPropagation(); router.push(`/calendar/${event.id}`); }}
                                className={`hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium truncate w-full hover:opacity-80 transition-opacity ${cfg.bg} bg-opacity-15 cursor-pointer`}
                                title={event.title}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dotBg}`} />
                                <span className="truncate text-foreground">{event.title}</span>
                              </div>
                            );
                          })}
                          {/* Mobile dots */}
                          <div className="flex sm:hidden flex-wrap gap-1">
                            {dayEvents.slice(0, 4).map((event) => {
                              const cfg = getTypeConfig(event.type);
                              return <span key={event.id} className={`w-2 h-2 rounded-full ${cfg.dotBg}`} />;
                            })}
                          </div>
                          {dayEvents.length > 3 && (
                            <div className="text-[10px] text-muted-foreground font-medium hidden sm:block pl-1">+{dayEvents.length - 3} more</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Month/Year Picker FloatingMenu */}
              <FloatingMenu
                open={monthPickerOpen}
                onClose={() => setMonthPickerOpen(false)}
                triggerRef={monthPickerRef}
                width={290}
              >
                <div className="p-3">
                  {/* Year Selector */}
                  <div className="flex items-center justify-between mb-3">
                    <button type="button" onClick={() => setPickerYear(pickerYear - 1)} className="p-1 rounded hover:bg-primary/10 transition-colors">
                      <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <span className="text-sm font-bold text-foreground">{pickerYear}</span>
                    <button type="button" onClick={() => setPickerYear(pickerYear + 1)} className="p-1 rounded hover:bg-primary/10 transition-colors">
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>

                  {/* Month Grid */}
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => {
                      const isCurrent = pickerYear === currentDate.getFullYear() && i === currentDate.getMonth();
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setPickerMonth(i);
                            setCurrentDate(new Date(pickerYear, i, 1));
                            setSelectedDate(new Date(pickerYear, i, 1));
                            setMonthPickerOpen(false);
                          }}
                          className={`px-2 py-2 rounded-lg text-xs font-bold transition-all ${
                            isCurrent
                              ? 'bg-primary text-white'
                              : 'text-foreground hover:bg-primary/10'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>

                  {/* Mini Calendar */}
                  <div className="border-t border-border pt-3">
                    <div className="grid grid-cols-7 gap-0.5 mb-1">
                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                        <div key={d} className="text-[10px] font-semibold text-muted-foreground text-center py-0.5">{d}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-0.5">
                      {(() => {
                        const yr = pickerYear;
                        const mo = pickerMonth;
                        const firstDay = new Date(yr, mo, 1).getDay();
                        const dim = new Date(yr, mo + 1, 0).getDate();
                        const dipm = new Date(yr, mo, 0).getDate();
                        const today = new Date();
                        const cells: React.ReactNode[] = [];
                        for (let i = 0; i < firstDay; i++) {
                          const day = dipm - firstDay + i + 1;
                          cells.push(
                            <button key={`p-${i}`} type="button" className="w-7 h-7 text-[10px] rounded text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center"
                              onClick={() => { setCurrentDate(new Date(yr, mo - 1, day)); setSelectedDate(new Date(yr, mo - 1, day)); setMonthPickerOpen(false); }}>
                              {day}
                            </button>
                          );
                        }
                        for (let day = 1; day <= dim; day++) {
                          const isToday = today.getDate() === day && today.getMonth() === mo && today.getFullYear() === yr;
                          const isSel = selectedDate.getDate() === day && selectedDate.getMonth() === mo && selectedDate.getFullYear() === yr;
                          cells.push(
                            <button
                              key={`c-${day}`}
                              type="button"
                              onClick={() => { setCurrentDate(new Date(yr, mo, 1)); setSelectedDate(new Date(yr, mo, day)); setMonthPickerOpen(false); }}
                              className={`w-7 h-7 text-[10px] rounded transition-colors flex items-center justify-center font-medium ${
                                isSel ? 'bg-primary text-white' :
                                isToday ? 'bg-primary/10 text-primary ring-1 ring-primary/30' :
                                'text-foreground hover:bg-primary/10'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        }
                        const remaining = 42 - cells.length;
                        for (let i = 1; i <= remaining; i++) {
                          cells.push(
                            <button key={`n-${i}`} type="button" className="w-7 h-7 text-[10px] rounded text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center"
                              onClick={() => { setCurrentDate(new Date(yr, mo + 1, i)); setSelectedDate(new Date(yr, mo + 1, i)); setMonthPickerOpen(false); }}>
                              {i}
                            </button>
                          );
                        }
                        return cells;
                      })()}
                    </div>
                  </div>

                  {/* Today Button */}
                  <div className="mt-3 pt-3 border-t border-border">
                    <button
                      type="button"
                      onClick={() => { handleToday(); setMonthPickerOpen(false); }}
                      className="w-full px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10 rounded-lg transition-colors"
                    >
                      Jump to Today
                    </button>
                  </div>
                </div>
              </FloatingMenu>
            </div>

            {/* Right Panel: Selected Day Events */}
            <div className="w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-14 self-stretch">
              <Card padding="none" className="flex flex-col overflow-hidden border-border/50 shadow-sm h-full">
                {/* Panel Header */}
                <div className="px-4 pt-4 pb-3 border-b border-border bg-muted/10 shrink-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-base font-bold text-foreground">
                      {selectedDate.toLocaleDateString('default', { weekday: 'long' })}
                    </h3>
                    {isToday(selectedDate) && <Badge variant="primary" className="text-[10px] px-1.5 h-4">Today</Badge>}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-primary">
                      {selectedDate.toLocaleDateString('default', { month: 'long', day: 'numeric' })}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                </div>

                {/* Events List */}
                <div key={selectedDate.toDateString()} className="flex-1 overflow-y-auto bg-muted/5">
                  <AnimatePresence mode="popLayout">
                    {selectedDayEvents.length > 0 ? (
                      <div className="p-1 space-y-1.5">
                        {selectedDayEvents.map((event, idx) => {
                          const cfg = getTypeConfig(event.type);
                          const evDate = new Date(event.date);
                          const isPast = evDate < new Date();
                          return (
                            <motion.div
                              key={event.id}
                              layout
                              initial={{ opacity: 0, x: 8 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ delay: idx * 0.03 }}
                              onClick={() => router.push(`/calendar/${event.id}`)}
                              className={`group flex items-start gap-3 p-3 rounded-xl border ${cfg.cardBorder} ${cfg.cardHover} cursor-pointer transition-all`}
                            >
                              <div className="flex flex-col items-center shrink-0 pt-0.5">
                                <span className="text-[11px] font-bold text-foreground tabular-nums">
                                  {evDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                <div className={`w-0.5 h-full min-h-[20px] rounded-full mt-1.5 ${cfg.dotBg} opacity-30`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dotBg}`} />
                                  <span className={`text-[10px] font-bold uppercase tracking-wide ${cfg.color}`}>
                                    {cfg.label}
                                  </span>
                                  {event.priority === EventPriority.HIGH && (
                                    <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-destructive/10 text-destructive">HIGH</span>
                                  )}
                                  {isPast && (
                                    <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-muted text-muted-foreground">PAST</span>
                                  )}
                                </div>
                                <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                  {event.title}
                                </h4>
                                {event.location && (
                                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{event.location}</p>
                                )}
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground/0 group-hover:text-primary transition-all shrink-0 mt-1" />
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-center px-4 py-12">
                        <CalendarIcon className="w-12 h-12 text-muted-foreground/20 mb-3" />
                        <p className="text-muted-foreground font-medium">No events scheduled</p>
                        <p className="text-xs text-muted-foreground mt-1">Enjoy your free time!</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="p-3 border-t border-border bg-card shrink-0 flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    size="sm"
                    icon={<Zap className="w-3.5 h-3.5" />}
                    onClick={() => {
                      const d = new Date(selectedDate); d.setHours(10, 0, 0, 0);
                      const tz = d.getTimezoneOffset() * 60000;
                      setQuickEvent({ ...quickEvent, date: new Date(d.getTime() - tz).toISOString().slice(0, 16) });
                      setIsQuickAddOpen(true);
                    }}
                  >
                    Quick Add
                  </Button>
                  <Button
                    className="flex-1"
                    size="sm"
                    icon={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => router.push('/calendar/new')}
                  >
                    Full Form
                  </Button>
                </div>
              </Card>
            </div>
          </motion.div>
        ) : (
          /* ======================== LIST VIEW ======================== */
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            {/* Search */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 h-10 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                {([
                  { key: 'all', label: 'All' },
                  { key: 'today', label: 'Today' },
                  { key: 'tomorrow', label: 'Tomorrow' },
                  { key: 'week', label: 'This Week' },
                  { key: 'month', label: 'This Month' },
                ] as const).map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setDateFilter(key)}
                    className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      dateFilter === key
                        ? 'bg-primary text-white border-primary'
                        : 'bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Upcoming Events */}
            {groupedEvents.upcoming.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Upcoming</h3>
                  <Badge variant="primary" size="sm">{groupedEvents.upcoming.length}</Badge>
                </div>
                <div className="space-y-2">
                  <AnimatePresence>
                    {groupedEvents.upcoming.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Past Events */}
            {groupedEvents.past.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Past</h3>
                  <Badge variant="outline" size="sm">{groupedEvents.past.length}</Badge>
                </div>
                <div className="space-y-2 opacity-70">
                  <AnimatePresence>
                    {groupedEvents.past.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {groupedEvents.upcoming.length === 0 && groupedEvents.past.length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <CalendarIcon className="w-16 h-16 text-muted-foreground/20" />
                <p className="text-muted-foreground font-medium">No events found</p>
                <Button icon={<Plus className="w-4 h-4" />} onClick={() => router.push('/calendar/new')}>
                  Add your first event
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      )}

      {/* Quick Add Modal */}
      <Modal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        title="Quick Add Event"
        description="Quickly schedule an event. Use the full form for more details."
      >
        <form onSubmit={handleQuickAdd} className="space-y-4 py-4">
          <Input
            label="Event Title *"
            placeholder="e.g., Call with recruiter"
            value={quickEvent.title || ''}
            onChange={(e) => setQuickEvent({ ...quickEvent, title: e.target.value })}
            required
          />

          {/* Event Type Dropdown */}
          <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
            <label className="block text-sm font-medium leading-5 text-foreground">Event Type</label>
            <button
              type="button"
              data-dropdown
              ref={typeRef}
              onClick={() => setTypeDropdownOpen(!typeDropdownOpen)}
              className="w-full h-10 px-3 rounded-lg border border-border bg-muted text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 hover:bg-muted/80 transition-all"
            >
              <div className="flex items-center gap-2">
                {(() => {
                  const cfg = getTypeConfig(quickEvent.type as EventType);
                  return <span className={cfg.color}>{cfg.icon}</span>;
                })()}
                <span className="text-sm font-medium text-foreground">{getTypeConfig(quickEvent.type as EventType).label}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${typeDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <FloatingMenu
              open={typeDropdownOpen}
              onClose={() => setTypeDropdownOpen(false)}
              triggerRef={typeRef}
            >
              {[
                { value: EventType.INTERVIEW, label: 'Interview' },
                { value: EventType.DEADLINE, label: 'Deadline' },
                { value: EventType.REMINDER, label: 'Reminder' },
                { value: EventType.TASK, label: 'Task' },
              ].map(({ value, label }) => {
                const cfg = getTypeConfig(value);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => { setQuickEvent({ ...quickEvent, type: value }); setTypeDropdownOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                  >
                    <span className={cfg.color}>{cfg.icon}</span>
                    <span className="font-medium">{label}</span>
                  </button>
                );
              })}
            </FloatingMenu>
          </div>

          {/* Date & Time Dropdown */}
          <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
            <label className="block text-sm font-medium leading-5 text-foreground">Date & Time *</label>
            <input type="hidden" value={quickEvent.date || ''} />
            <button
              type="button"
              data-dropdown
              ref={dateRef}
              onClick={() => { if (!dateDropdownOpen) { const d = quickEvent.date ? new Date(quickEvent.date) : new Date(); setCalendarDate(d); } setDateDropdownOpen(!dateDropdownOpen); }}
              className="w-full h-10 px-3 rounded-lg border border-border bg-muted text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 hover:bg-muted/80 transition-all"
            >
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className={!quickEvent.date ? 'text-muted-foreground' : ''}>
                  {quickEvent.date
                    ? new Date(quickEvent.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + new Date(quickEvent.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                    : 'Select date & time'}
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${dateDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <FloatingMenu
              open={dateDropdownOpen}
              onClose={() => setDateDropdownOpen(false)}
              triggerRef={dateRef}
              width={290}
            >
              <div className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <button type="button" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                    <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                  </button>
                  <span className="text-sm font-semibold text-foreground">
                    {calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button type="button" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                    <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90" />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-0.5 mb-1">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                    <div key={d} className="text-[10px] font-semibold text-muted-foreground text-center py-1">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5">
                  {(() => {
                    const yr = calendarDate.getFullYear();
                    const mo = calendarDate.getMonth();
                    const firstDay = new Date(yr, mo, 1).getDay();
                    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
                    const daysInPrevMonth = new Date(yr, mo, 0).getDate();
                    const today = new Date();
                    const cells: React.ReactNode[] = [];
                    for (let i = 0; i < firstDay; i++) {
                      const day = daysInPrevMonth - firstDay + i + 1;
                      cells.push(
                        <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalendarDate(new Date(yr, mo - 1, day))}>
                          {day}
                        </button>
                      );
                    }
                    for (let day = 1; day <= daysInMonth; day++) {
                      const dateStr = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const selectedDateStr = quickEvent.date ? quickEvent.date.slice(0, 10) : '';
                      const isSelected = selectedDateStr === dateStr;
                      const isToday = today.getDate() === day && today.getMonth() === mo && today.getFullYear() === yr;
                      cells.push(
                        <button
                          key={`cur-${day}`}
                          type="button"
                          onClick={() => {
                            const h = String(calendarDate.getHours()).padStart(2, '0');
                            const m = String(calendarDate.getMinutes()).padStart(2, '0');
                            setQuickEvent({ ...quickEvent, date: `${dateStr}T${h}:${m}` });
                            setDateDropdownOpen(false);
                          }}
                          className={`w-8 h-8 text-xs rounded-md transition-colors flex items-center justify-center font-medium ${
                            isSelected ? 'bg-primary text-white' :
                            isToday ? 'bg-primary/10 text-primary ring-1 ring-primary/30' :
                            'text-foreground hover:bg-primary/10'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    }
                    const remaining = 42 - cells.length;
                    for (let i = 1; i <= remaining; i++) {
                      cells.push(
                        <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalendarDate(new Date(yr, mo + 1, i))}>
                          {i}
                        </button>
                      );
                    }
                    return cells;
                  })()}
                </div>
                {/* Time picker */}
                <div className="mt-3 pt-3 border-t border-border">
                  <TimePicker
                    value={quickEvent.date ? quickEvent.date.slice(11, 16) : '10:00'}
                    onChange={(time) => {
                      const datePart = quickEvent.date ? quickEvent.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
                      setQuickEvent({ ...quickEvent, date: `${datePart}T${time}` });
                    }}
                  />
                </div>
                <div className="mt-2 pt-2 border-t border-border flex justify-between">
                  <div className="flex gap-1.5">
                    {[{ label: 'Today', days: 0 }, { label: 'Tomorrow', days: 1 }, { label: 'Next Week', days: 7 }].map(({ label, days }) => (
                      <button key={label} type="button" onClick={() => { setQuickDate(days); setDateDropdownOpen(false); }} className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </FloatingMenu>
          </div>

          <Textarea
            label="Note (Optional)"
            placeholder="Quick note..."
            value={quickEvent.description || ''}
            onChange={(e) => setQuickEvent({ ...quickEvent, description: e.target.value })}
            rows={2}
          />
          <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-border">
            <Button type="button" variant="ghost" size="sm" onClick={() => router.push('/calendar/new')}>
              Full Form →
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsQuickAddOpen(false)} disabled={isCreatingEvent}>Cancel</Button>
              <Button type="submit" loading={isCreatingEvent} disabled={isCreatingEvent}>{isCreatingEvent ? 'Saving…' : 'Save Event'}</Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setEventToDelete(null); }}
        onConfirm={handleDeleteEvent}
        loading={isDeletingEvent}
        title="Delete Event"
        description={`Are you sure you want to delete "${eventToDelete?.title}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}
