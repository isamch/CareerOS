"use client";
import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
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
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { mockEvents, currentUser } from '@/lib/mockData';
import { EventType, EventPriority, Event as CalEvent } from '@/lib/types';
import { generateId } from '@/lib/utils';

type ViewMode = 'calendar' | 'list';

export default function CalendarPage() {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [events, setEvents] = useState<CalEvent[]>(mockEvents);
  const [activeFilters, setActiveFilters] = useState<Set<EventType | 'ALL'>>(new Set(['ALL']));
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Add Modal
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickEvent, setQuickEvent] = useState<Partial<CalEvent>>({
    type: EventType.INTERVIEW,
    date: new Date().toISOString().slice(0, 16),
  });

  // Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<CalEvent | null>(null);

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
    const sorted = [...filteredEvents].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const upcoming = sorted.filter((e) => new Date(e.date) >= today);
    const past = sorted.filter((e) => new Date(e.date) < today).reverse();
    return { upcoming, past };
  }, [filteredEvents]);

  const getTypeConfig = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW: return { icon: <Video className="w-4 h-4" />, color: 'text-primary', bg: 'bg-primary', dotBg: 'bg-primary', border: 'border-primary', label: 'Interview' };
      case EventType.DEADLINE: return { icon: <AlertCircle className="w-4 h-4" />, color: 'text-destructive', bg: 'bg-destructive', dotBg: 'bg-destructive', border: 'border-destructive', label: 'Deadline' };
      case EventType.REMINDER: return { icon: <Bell className="w-4 h-4" />, color: 'text-warning', bg: 'bg-warning', dotBg: 'bg-warning', border: 'border-warning', label: 'Reminder' };
      case EventType.TASK: return { icon: <CheckCircle2 className="w-4 h-4" />, color: 'text-success', bg: 'bg-success', dotBg: 'bg-success', border: 'border-success', label: 'Task' };
      default: return { icon: <CalendarIcon className="w-4 h-4" />, color: 'text-muted-foreground', bg: 'bg-muted', dotBg: 'bg-muted-foreground', border: 'border-border', label: 'Event' };
    }
  };

  const isToday = (date: Date) => {
    const t = new Date();
    return date.getDate() === t.getDate() && date.getMonth() === t.getMonth() && date.getFullYear() === t.getFullYear();
  };

  // Quick Add
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEvent.title || !quickEvent.date) return;
    const eventDate = new Date(quickEvent.date);
    const event: CalEvent = {
      id: generateId(),
      user_id: currentUser.id,
      title: quickEvent.title,
      type: quickEvent.type as EventType,
      date: eventDate.toISOString(),
      description: quickEvent.description,
      created_at: new Date().toISOString(),
    };
    setEvents([...events, event]);
    setIsQuickAddOpen(false);
    setQuickEvent({ type: EventType.INTERVIEW, date: new Date().toISOString().slice(0, 16) });
    setCurrentDate(new Date(eventDate.getFullYear(), eventDate.getMonth(), 1));
    setSelectedDate(eventDate);
  };

  const handleDeleteEvent = () => {
    if (eventToDelete) {
      setEvents(events.filter((e) => e.id !== eventToDelete.id));
      setDeleteModalOpen(false);
      setEventToDelete(null);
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
        className={`bg-card border rounded-lg overflow-hidden shadow-sm border-l-2 ${cfg.border} cursor-pointer group transition-all hover:shadow-md hover:-translate-y-0.5`}
        onClick={() => router.push(`/calendar/${event.id}`)}
      >
        <div className="p-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <div className={`p-1.5 rounded-md ${cfg.color} bg-current/10 shrink-0 mt-0.5`} style={{ background: 'transparent' }}>
                <div className={cfg.color}>{cfg.icon}</div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <Badge variant="outline" className="text-[9px] uppercase tracking-wider py-0 px-1 h-3.5">
                    {cfg.label}
                  </Badge>
                  {event.priority === EventPriority.HIGH && <Badge variant="destructive" size="sm" className="text-[9px] px-1 h-3.5">High</Badge>}
                  {isPast && <Badge variant="outline" size="sm" className="text-muted-foreground text-[9px] px-1 h-3.5">Past</Badge>}
                </div>
                <h4 className={`font-bold text-xs text-foreground group-hover:text-primary transition-colors ${compact ? 'truncate' : ''}`}>
                  {event.title}
                </h4>
                {!compact && event.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
                )}
                {!compact && (event.location || event.meeting_url) && (
                  <div className="flex items-center gap-1 mt-1.5">
                    {event.location && <span className="text-xs text-muted-foreground">📍 {event.location}</span>}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                className="opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 p-0 text-muted-foreground hover:text-foreground inline-flex items-center justify-center shadow-none border-none"
                onClick={(e) => { e.stopPropagation(); router.push(`/calendar/${event.id}`); }}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 p-0 text-destructive hover:bg-destructive/10 inline-flex items-center justify-center shadow-none border-none"
                onClick={(e) => { e.stopPropagation(); setEventToDelete(event); setDeleteModalOpen(true); }}
              >
                <Trash2 className="w-3.5 h-3.5" />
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
      <div className="flex flex-col sm:flex-row gap-2 mb-2.5">
        {/* Filters */}
        <div className="flex overflow-x-auto gap-1.5 pb-1 hide-scrollbar flex-1">
          {([
            { key: 'ALL', label: 'All', variant: 'primary' as const },
            { key: EventType.INTERVIEW, label: 'Interviews', variant: 'primary' as const },
            { key: EventType.DEADLINE, label: 'Deadlines', variant: 'destructive' as const },
            { key: EventType.REMINDER, label: 'Reminders', variant: 'warning' as const },
            { key: EventType.TASK, label: 'Tasks', variant: 'success' as const },
          ] as const).map(({ key, label, variant }) => (
            <Badge
              key={key}
              variant={activeFilters.has(key as EventType | 'ALL') ? variant : 'outline'}
              className="cursor-pointer whitespace-nowrap px-2 py-0.5 text-[10px]"
              onClick={() => toggleFilter(key as EventType | 'ALL')}
            >
              {label}
            </Badge>
          ))}
        </div>

        {/* View Toggle + Add Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* View Toggle */}
          <div className="flex items-center bg-muted/60 rounded-md p-0.5 border border-border">
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-1 rounded-md transition-colors ${viewMode === 'calendar' ? 'bg-background shadow text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1 rounded-md transition-colors ${viewMode === 'list' ? 'bg-background shadow text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Add */}
          <Button
            variant="outline"
            size="sm"
            icon={<Zap className="w-3.5 h-3.5" />}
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

          {/* Full Form */}
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => router.push('/calendar/new')}
          >
            Add Event
          </Button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'calendar' ? (
          /* ======================== CALENDAR VIEW ======================== */
          <motion.div key="calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col lg:flex-row gap-4 items-start">
            {/* Calendar Grid */}
            <div className="flex-1 w-full">
              <Card padding="none" className="overflow-hidden border-border/50 shadow-sm">
                {/* Header */}
                <div className="flex items-center justify-between p-2 border-b border-border bg-muted/10">
                  <h2 className="text-base font-bold text-foreground">
                    {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </h2>
                  <div className="flex items-center bg-background rounded-lg p-1 border border-border shadow-sm">
                    <Button variant="ghost" size="sm" onClick={handlePrevMonth} className="px-1.5 h-7">
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={handleToday} className="px-2 h-7 font-bold text-[10px]">Today</Button>
                    <Button variant="ghost" size="sm" onClick={handleNextMonth} className="px-1.5 h-7">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Days Header */}
                <div className="grid grid-cols-7 border-b border-border bg-muted/20">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="py-1.5 text-center text-[10px] font-bold text-muted-foreground uppercase tracking-tight">{d}</div>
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
                        className={`min-h-[55px] sm:min-h-[70px] bg-card p-1 sm:p-1 transition-colors cursor-pointer hover:bg-muted/30 flex flex-col gap-0.5
                          ${!dayObj.isCurrentMonth ? 'opacity-40 bg-muted/10' : ''}
                          ${isSelected ? 'ring-2 ring-inset ring-primary bg-primary/5 z-10 relative' : ''}
                        `}
                      >
                        <div className="flex items-start justify-between">
                          <span className={`text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shrink-0 ${dayIsToday ? 'bg-primary text-white' : 'text-foreground'}`}>
                            {dayObj.date.getDate()}
                          </span>
                          {dayEvents.length > 0 && (
                            <span className="text-[10px] text-muted-foreground font-medium sm:hidden">{dayEvents.length}</span>
                          )}
                        </div>
                        <div className="flex sm:flex-col flex-wrap gap-1 w-full">
                          {dayEvents.slice(0, 3).map((event) => {
                            const cfg = getTypeConfig(event.type);
                            return (
                              <div
                                key={event.id}
                                onClick={(e) => { e.stopPropagation(); router.push(`/calendar/${event.id}`); }}
                                className={`hidden sm:flex items-center gap-1 px-1 py-0.5 rounded text-[9px] font-bold truncate w-full hover:opacity-80 transition-opacity ${cfg.bg} bg-opacity-15 cursor-pointer`}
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
            </div>

            {/* Right Panel: Selected Day Events */}
            <div className="w-full lg:w-64 xl:w-72 shrink-0 lg:sticky lg:top-14">
              <Card className="flex flex-col h-[450px] overflow-hidden border-border/50 shadow-sm">
                {/* Panel Header */}
                <div className="p-2 border-b border-border bg-muted/10 shrink-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <h3 className="text-sm font-bold text-foreground">
                      {selectedDate.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </h3>
                    {isToday(selectedDate) && <Badge variant="primary" className="text-[9px] px-1 h-3.5">Today</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
                  </p>
                </div>

                {/* Events List */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1.5 bg-muted/5">
                  <AnimatePresence mode="popLayout">
                    {selectedDayEvents.length > 0 ? (
                      selectedDayEvents.map((event) => (
                        <EventCard key={event.id} event={event} compact />
                      ))
                    ) : (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-center py-12">
                        <CalendarIcon className="w-12 h-12 text-muted-foreground/20 mb-3" />
                        <p className="text-muted-foreground font-medium">No events scheduled</p>
                        <p className="text-xs text-muted-foreground mt-1">Enjoy your free time!</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Footer */}
                <div className="p-2 border-t border-border bg-card shrink-0 flex gap-2">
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
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 h-10 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>

            {/* Upcoming Events */}
            {groupedEvents.upcoming.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">Upcoming</h3>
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
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Past</h3>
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
          <Select
            label="Event Type"
            value={quickEvent.type}
            onChange={(e) => setQuickEvent({ ...quickEvent, type: e.target.value as EventType })}
            options={[
              { value: EventType.INTERVIEW, label: 'Interview' },
              { value: EventType.DEADLINE, label: 'Deadline' },
              { value: EventType.REMINDER, label: 'Reminder' },
              { value: EventType.TASK, label: 'Task' },
            ]}
          />
          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">Date & Time *</label>
            <input
              type="datetime-local"
              value={quickEvent.date || ''}
              onChange={(e) => setQuickEvent({ ...quickEvent, date: e.target.value })}
              required
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all mb-2"
            />
            <div className="flex flex-wrap gap-2 mt-1">
              {[{ label: 'Today', days: 0 }, { label: 'Tomorrow', days: 1 }, { label: 'Next Week', days: 7 }].map(({ label, days }) => (
                <button key={label} type="button" onClick={() => setQuickDate(days)} className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">
                  {label}
                </button>
              ))}
            </div>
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
              <Button type="button" variant="ghost" onClick={() => setIsQuickAddOpen(false)}>Cancel</Button>
              <Button type="submit">Save Event</Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setEventToDelete(null); }}
        onConfirm={handleDeleteEvent}
        title="Delete Event"
        description={`Are you sure you want to delete "${eventToDelete?.title}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}