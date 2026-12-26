"use client";
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Video,
  AlertCircle,
  CheckCircle2,
  Bell,
  Trash2,
  Edit2,
  ExternalLink,
  User,
  Zap,
  BookOpen,
  Link2,
  Timer,
  FileText,
  Target,
  Activity,
  ChevronDown,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { TimePicker } from '@/components/ui/TimePicker';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { deleteEvent, getApplication, getEvent, updateEvent as saveEvent } from '@/lib/data';
import { EventType, EventPriority, Event as CalEvent, type Application } from '@/lib/types';

// ── InlineEdit ───────────────────────────────────────────────────────────────
function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const tz = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tz).toISOString().slice(0, 16);
}


interface InlineEditProps {
  value: string;
  onSave: (val: string) => void;
  type?: 'text' | 'textarea' | 'select' | 'number' | 'datetime-local';
  options?: { label: string; value: string }[];
  placeholder?: string;
  prefixIcon?: React.ReactNode;
}

const selectBtnClass = "w-full h-9 px-2 text-sm bg-muted border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-foreground text-left flex items-center justify-between transition-all hover:border-primary/40 hover:bg-muted/80";

function InlineEdit({ value, onSave, type = 'text', options, placeholder, prefixIcon }: InlineEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);
  const inputRef = useRef<any>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calDate, setCalDate] = useState(new Date());

  useEffect(() => {
    if (isEditing && inputRef.current && type !== 'select' && type !== 'datetime-local') inputRef.current.focus();
  }, [isEditing, type]);

  const handleSave = () => {
    setIsEditing(false);
    if (tempValue !== value) onSave(tempValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && type !== 'textarea') handleSave();
    if (e.key === 'Escape') { setTempValue(value); setIsEditing(false); setDropdownOpen(false); setCalendarOpen(false); }
  };

  const formatDT = (val: string) => {
    if (!val) return null;
    const d = new Date(val);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  if (isEditing) {
    if (type === 'select' && options) {
      const selectedLabel = options.find(o => o.value === tempValue)?.label || placeholder || 'Select...';
      return (
        <div className="w-full" data-dropdown onClick={(e) => e.stopPropagation()}>
          <button type="button" data-dropdown ref={triggerRef}
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className={selectBtnClass}>
            <span className="text-sm font-medium truncate">{selectedLabel}</span>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>
          <FloatingMenu open={dropdownOpen} onClose={() => { setDropdownOpen(false); handleSave(); }} triggerRef={triggerRef}>
            {options.map(opt => (
              <button key={opt.value} type="button"
                onClick={() => { setTempValue(opt.value); setDropdownOpen(false); onSave(opt.value); setIsEditing(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-primary/10 transition-colors ${tempValue === opt.value ? 'text-primary font-medium' : 'text-foreground'}`}>
                {opt.label}
              </button>
            ))}
          </FloatingMenu>
        </div>
      );
    }
    if (type === 'datetime-local') {
      const datePart = tempValue ? tempValue.slice(0, 10) : '';
      const timePart = tempValue ? tempValue.slice(11, 16) : '10:00';
      return (
        <div className="w-full" data-dropdown onClick={(e) => e.stopPropagation()}>
          <button type="button" data-dropdown ref={triggerRef}
            onClick={() => {
              if (!calendarOpen) { setCalDate(tempValue ? new Date(tempValue) : new Date()); }
              setCalendarOpen(!calendarOpen);
            }}
            className={selectBtnClass}>
            <span className={`text-sm ${tempValue ? '' : 'text-muted-foreground'}`}>{tempValue ? formatDT(tempValue) : placeholder || 'Select date & time'}</span>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${calendarOpen ? 'rotate-180' : ''}`} />
          </button>
          <FloatingMenu open={calendarOpen} onClose={() => { setCalendarOpen(false); handleSave(); }} triggerRef={triggerRef} width={290}>
            <div className="p-3">
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                  <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                </button>
                <span className="text-sm font-semibold text-foreground">{calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                <button type="button" onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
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
                  const yr = calDate.getFullYear(); const mo = calDate.getMonth();
                  const firstDay = new Date(yr, mo, 1).getDay();
                  const daysInMonth = new Date(yr, mo + 1, 0).getDate();
                  const daysInPrevMonth = new Date(yr, mo, 0).getDate();
                  const today = new Date();
                  const cells: React.ReactNode[] = [];
                  for (let i = 0; i < firstDay; i++) {
                    const day = daysInPrevMonth - firstDay + i + 1;
                    cells.push(<button key={`p-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalDate(new Date(yr, mo - 1, day))}>{day}</button>);
                  }
                  for (let day = 1; day <= daysInMonth; day++) {
                    const ds = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isSel = datePart === ds;
                    const isT = today.getDate() === day && today.getMonth() === mo && today.getFullYear() === yr;
                    cells.push(
                      <button key={`c-${day}`} type="button"
                        onClick={() => { setTempValue(`${ds}T${timePart}`); setCalendarOpen(false); onSave(`${ds}T${timePart}`); setIsEditing(false); }}
                        className={`w-8 h-8 text-xs rounded-md transition-colors flex items-center justify-center font-medium ${isSel ? 'bg-primary text-white' : isT ? 'bg-primary/10 text-primary ring-1 ring-primary/30' : 'text-foreground hover:bg-primary/10'}`}>
                        {day}
                      </button>
                    );
                  }
                  const rem = 42 - cells.length;
                  for (let i = 1; i <= rem; i++) {
                    cells.push(<button key={`n-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalDate(new Date(yr, mo + 1, i))}>{i}</button>);
                  }
                  return cells;
                })()}
              </div>
              <div className="mt-3 pt-3 border-t border-border">
                <TimePicker
                  value={timePart}
                  onChange={(time) => { const dp = datePart || new Date().toISOString().slice(0, 10); setTempValue(`${dp}T${time}`); }}
                />
              </div>
            </div>
          </FloatingMenu>
        </div>
      );
    }
    if (type === 'textarea') {
      return (
        <Textarea
          ref={inputRef}
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="min-h-[120px] text-sm bg-background border-primary/50 focus:border-primary w-full text-foreground"
          placeholder={placeholder}
        />
      );
    }
    return (
      <input
        ref={inputRef}
        type={type}
        value={tempValue}
        onChange={(e) => setTempValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full h-9 px-2 text-sm bg-muted border border-primary/50 text-foreground rounded-md focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground"
      />
    );
  }

  return (
    <div
      onClick={() => { setTempValue(value); setIsEditing(true); }}
      className="group flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-1 -mx-1 rounded-md transition-colors min-h-[32px] w-full"
      title="Click to edit"
    >
      {prefixIcon}
      {value ? (
        <span className={`text-sm font-medium ${type === 'textarea' ? 'whitespace-pre-wrap' : 'truncate'}`}>{type === 'datetime-local' ? formatDT(value) || value : value}</span>
      ) : (
        <span className="text-sm font-medium italic text-muted-foreground opacity-60">{placeholder || 'Click to add...'}</span>
      )}
      <Edit2 className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity ml-auto shrink-0" />
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

type TabType = 'overview' | 'schedule' | 'notes';

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  const [event, setEvent] = useState<CalEvent | undefined>(undefined);
  const [linkedApp, setLinkedApp] = useState<Application | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    getEvent(id)
      .then(async (loadedEvent) => {
        if (cancelled || !loadedEvent) return;
        setEvent(loadedEvent);
        if (loadedEvent.application_id) {
          const application = await getApplication(loadedEvent.application_id);
          if (!cancelled && application) setLinkedApp(application);
        }
      })
      .catch((error: unknown) => {
        console.error('Could not load the event', error);
        toast.error('Could not load the event.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, toast]);

  const updateEvent = (updates: Partial<CalEvent>) => {
    setEvent(prev => prev ? { ...prev, ...updates } : prev);
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      patch[key] = value === undefined ? null : value;
    }
    saveEvent(id, patch as never)
      .then(() => toast.success('Changes saved.'))
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : 'Could not save the event');
      });
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Loading…" subtitle="">
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (!event) {
    return (
      <DashboardLayout title="Event Not Found" subtitle="">
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Calendar className="w-16 h-16 text-muted-foreground/30" />
          <h2 className="text-xl font-semibold text-foreground">Event not found</h2>
          <p className="text-muted-foreground">This event may have been deleted.</p>
          <Button onClick={() => router.push('/calendar')}>Back to Calendar</Button>
        </div>
      </DashboardLayout>
    );
  }



  const eventDate = new Date(event.date);
  const endDate = event.end_date ? new Date(event.end_date) : null;
  const isPast = eventDate < new Date();
  const isToday = eventDate.toDateString() === new Date().toDateString();

  const getTypeConfig = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW: return { icon: <Video className="w-4 h-4" />, label: 'Interview', color: 'text-primary', border: 'border-l-primary', bg: 'bg-primary/10' };
      case EventType.DEADLINE:  return { icon: <AlertCircle className="w-4 h-4" />, label: 'Deadline',  color: 'text-destructive', border: 'border-l-destructive', bg: 'bg-destructive/10' };
      case EventType.REMINDER:  return { icon: <Bell className="w-4 h-4" />, label: 'Reminder',  color: 'text-warning', border: 'border-l-warning', bg: 'bg-warning/10' };
      case EventType.TASK:      return { icon: <CheckCircle2 className="w-4 h-4" />, label: 'Task',      color: 'text-success', border: 'border-l-success', bg: 'bg-success/10' };
      default:                  return { icon: <Calendar className="w-4 h-4" />, label: 'Event',     color: 'text-muted-foreground', border: 'border-l-border', bg: 'bg-muted' };
    }
  };

  const tc = getTypeConfig(event.type);

  const tabs: { id: TabType; label: string; icon: any }[] = [
    { id: 'overview',  label: 'Overview',          icon: FileText },
    { id: 'schedule',  label: 'Schedule & Location', icon: Target },
    { id: 'notes',     label: 'Notes & Preparation', icon: Activity },
  ];

  return (
    <DashboardLayout title="Event Workspace" subtitle="Inline editable workspace for this event">
      <div className="space-y-6">

        {/* Back Button */}
        <button
          onClick={() => router.push('/calendar')}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Calendar
        </button>

        {/* Hero Header */}
        <div className={`bg-card border border-border rounded-xl p-5 shadow-sm overflow-hidden border-l-4 ${tc.border}`}>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className={`w-12 h-12 rounded-xl ${tc.bg} ${tc.color} flex items-center justify-center shrink-0 shadow-inner border border-current/20`}>
                {tc.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Badge variant="outline" className={`${tc.color} border-current text-xs uppercase tracking-wide`}>
                    {tc.label}
                  </Badge>
                  {event.priority && (
                    <Badge variant={event.priority === EventPriority.HIGH ? 'destructive' : event.priority === EventPriority.MEDIUM ? 'warning' : 'success'}>
                      {event.priority}
                    </Badge>
                  )}
                  {isToday && <Badge variant="primary">Today</Badge>}
                  {isPast && !isToday && <Badge variant="outline" className="text-muted-foreground">Past</Badge>}
                </div>
                <h1 className="text-xl font-extrabold text-foreground mb-1 leading-tight">
                  <InlineEdit
                    value={event.title}
                    onSave={val => updateEvent({ title: val })}
                    placeholder="Event Title"
                  />
                </h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap mt-1">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    {eventDate.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {endDate && <> → {endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>}
                  </span>
                  {event.organizer && (
                    <span className="flex items-center gap-1.5">
                      <User className="w-4 h-4 text-primary" />
                      {event.organizer}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              icon={<Trash2 className="w-4 h-4" />}
              className="text-destructive hover:bg-destructive/15 shrink-0"
              onClick={() => setDeleteModalOpen(true)}
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >

              {/* ── OVERVIEW TAB ─────────────────────────────────── */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                  <div className="xl:col-span-2">
                    <Card padding="none">
                      <div className="p-5 border-b border-border flex items-center justify-between">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground" /> Core Information
                        </h3>
                        <p className="text-xs text-muted-foreground">Click any field to edit</p>
                      </div>
                      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Event Type</p>
                          <InlineEdit
                            type="select"
                            value={event.type}
                            onSave={val => updateEvent({ type: val as EventType })}
                            options={[
                              { value: EventType.INTERVIEW, label: 'Interview' },
                              { value: EventType.DEADLINE,  label: 'Deadline' },
                              { value: EventType.REMINDER,  label: 'Reminder' },
                              { value: EventType.TASK,      label: 'Task' },
                            ]}
                            prefixIcon={<div className={tc.color}>{tc.icon}</div>}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Priority</p>
                          <InlineEdit
                            type="select"
                            value={event.priority || ''}
                            onSave={val => updateEvent({ priority: val as EventPriority })}
                            options={[
                              { value: EventPriority.LOW,    label: 'Low' },
                              { value: EventPriority.MEDIUM, label: 'Medium' },
                              { value: EventPriority.HIGH,   label: 'High' },
                            ]}
                            placeholder="Set priority"
                            prefixIcon={<Zap className="w-4 h-4 text-primary" />}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Organizer</p>
                          <InlineEdit
                            value={event.organizer || ''}
                            onSave={val => updateEvent({ organizer: val })}
                            placeholder="Who is organizing this?"
                            prefixIcon={<User className="w-4 h-4 text-primary" />}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Duration (min)</p>
                          <InlineEdit
                            type="number"
                            value={event.duration_minutes?.toString() || ''}
                            onSave={val => updateEvent({ duration_minutes: parseInt(val) || undefined })}
                            placeholder="e.g. 60"
                            prefixIcon={<Timer className="w-4 h-4 text-primary" />}
                          />
                        </div>
                      </div>

                      <div className="px-5 pb-5 border-t border-border pt-4">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Description</p>
                        <div className="bg-muted/10 p-3 rounded-xl">
                          <InlineEdit
                            type="textarea"
                            value={event.description || ''}
                            onSave={val => updateEvent({ description: val })}
                            placeholder="Click to add description..."
                          />
                        </div>
                      </div>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    {event.meeting_url && (
                      <Card padding="none">
                        <div className="p-4 border-b border-border flex items-center gap-2">
                          <Video className="w-4 h-4 text-muted-foreground" />
                          <h3 className="text-sm font-bold text-foreground">Join Meeting</h3>
                        </div>
                        <div className="p-4 space-y-3">
                          <a href={event.meeting_url} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-medium truncate max-w-full">
                            <span className="truncate">{event.meeting_url}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                          <Button variant="primary" className="w-full" icon={<Video className="w-4 h-4" />}
                            onClick={() => window.open(event.meeting_url, '_blank')}>
                            Join Meeting
                          </Button>
                        </div>
                      </Card>
                    )}

                    {linkedApp && (
                      <Card padding="none">
                        <div className="p-4 border-b border-border flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-muted-foreground" />
                          <h3 className="text-sm font-bold text-foreground">Linked Application</h3>
                        </div>
                        <div className="p-4 space-y-2">
                          <p className="font-bold text-foreground text-sm">{linkedApp.company?.name}</p>
                          <p className="text-sm text-muted-foreground">{linkedApp.position}</p>
                          <Badge variant="outline" className="uppercase">{linkedApp.status}</Badge>
                          <Button variant="outline" className="w-full mt-2"
                            icon={<ExternalLink className="w-4 h-4" />}
                            onClick={() => router.push(`/applications/${linkedApp.id}`)}>
                            View Application
                          </Button>
                        </div>
                      </Card>
                    )}

                    <Card padding="none">
                      <div className="p-4 border-b border-border">
                        <h3 className="text-sm font-bold text-foreground">Quick Info</h3>
                      </div>
                      <div className="p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Status</span>
                          <span className={`text-sm font-semibold ${isToday ? 'text-destructive' : isPast ? 'text-muted-foreground' : 'text-success'}`}>
                            {isToday ? 'Today' : isPast ? 'Past' : 'Upcoming'}
                          </span>
                        </div>
                        {event.duration_minutes && (
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Duration</span>
                            <span className="text-sm font-semibold text-foreground">
                              {event.duration_minutes >= 60
                                ? `${Math.floor(event.duration_minutes / 60)}h${event.duration_minutes % 60 > 0 ? ` ${event.duration_minutes % 60}m` : ''}`
                                : `${event.duration_minutes}m`}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Created</span>
                          <span className="text-sm font-semibold text-foreground">{new Date(event.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </Card>

                    <Card padding="none" className="border-dashed">
                      <div className="p-4">
                        <h3 className="text-xs font-bold text-muted-foreground uppercase mb-3">Workspace Controls</h3>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-destructive hover:bg-destructive/15"
                          icon={<Trash2 className="w-4 h-4" />}
                          onClick={() => setDeleteModalOpen(true)}
                        >
                          Delete Event
                        </Button>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* ── SCHEDULE & LOCATION TAB ──────────────────────── */}
              {activeTab === 'schedule' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* Schedule */}
                  <Card padding="lg">
                    <div className="flex items-center gap-2 border-b border-border pb-4 mb-6">
                      <Clock className="w-5 h-5 text-muted-foreground" />
                      <h3 className="text-lg font-semibold text-foreground">Schedule</h3>
                    </div>
                    <div className="space-y-6">
                      <div className="flex flex-col">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Start Date & Time</p>
                        <InlineEdit
                          type="datetime-local"
                          value={event.date ? toLocalDateTimeInput(event.date) : ''}
                          onSave={val => updateEvent({ date: new Date(val).toISOString() })}
                          prefixIcon={<Calendar className="w-4 h-4 text-primary" />}
                        />
                      </div>
                      <div className="flex flex-col">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">End Date & Time</p>
                        <InlineEdit
                          type="datetime-local"
                          value={event.end_date ? toLocalDateTimeInput(event.end_date) : ''}
                          onSave={val => updateEvent({ end_date: new Date(val).toISOString() })}
                          placeholder="Add end time"
                          prefixIcon={<Clock className="w-4 h-4 text-primary" />}
                        />
                      </div>
                      <div className="flex flex-col">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Duration (minutes)</p>
                        <InlineEdit
                          type="number"
                          value={event.duration_minutes?.toString() || ''}
                          onSave={val => updateEvent({ duration_minutes: parseInt(val) || undefined })}
                          placeholder="e.g. 60"
                          prefixIcon={<Timer className="w-4 h-4 text-primary" />}
                        />
                      </div>
                    </div>
                  </Card>

                  {/* Location */}
                  <Card padding="lg">
                    <div className="flex items-center gap-2 border-b border-border pb-4 mb-6">
                      <MapPin className="w-5 h-5 text-muted-foreground" />
                      <h3 className="text-lg font-semibold text-foreground">Location</h3>
                    </div>
                    <div className="space-y-6">
                      <div className="flex flex-col">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Location</p>
                        <InlineEdit
                          value={event.location || ''}
                          onSave={val => updateEvent({ location: val })}
                          placeholder="Add location"
                          prefixIcon={<MapPin className="w-4 h-4 text-primary" />}
                        />
                      </div>
                      <div className="flex flex-col">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Meeting URL</p>
                        <InlineEdit
                          value={event.meeting_url || ''}
                          onSave={val => updateEvent({ meeting_url: val })}
                          placeholder="https://meet.google.com/..."
                          prefixIcon={<Video className="w-4 h-4 text-primary" />}
                        />
                      </div>
                      {event.meeting_url && (
                        <Button
                          variant="primary"
                          className="w-full"
                          icon={<Video className="w-4 h-4" />}
                          onClick={() => window.open(event.meeting_url, '_blank')}
                        >
                          Join Meeting Now
                        </Button>
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {/* ── NOTES & PREPARATION TAB ──────────────────────── */}
              {activeTab === 'notes' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* Description */}
                  <Card padding="lg">
                    <div className="flex items-center gap-2 border-b border-border pb-4 mb-4">
                      <BookOpen className="w-5 h-5 text-muted-foreground" />
                      <h3 className="text-lg font-semibold text-foreground">Description</h3>
                    </div>
                    <div className="bg-muted/10 p-4 rounded-xl min-h-[200px]">
                      <InlineEdit
                        type="textarea"
                        value={event.description || ''}
                        onSave={val => updateEvent({ description: val })}
                        placeholder="Click to add description..."
                      />
                    </div>
                  </Card>

                  {/* Preparation Notes */}
                  <Card padding="lg" className="border-warning/30">
                    <div className="flex items-center gap-2 border-b border-border pb-4 mb-4">
                      <Zap className="w-5 h-5 text-warning" />
                      <h3 className="text-lg font-semibold text-foreground">Preparation Notes</h3>
                    </div>
                    <div className="bg-warning/5 p-4 rounded-xl min-h-[200px]">
                      <InlineEdit
                        type="textarea"
                        value={event.preparation_notes || ''}
                        onSave={val => updateEvent({ preparation_notes: val })}
                        placeholder="What do you need to prepare? Topics to review, materials to bring, questions to ask..."
                      />
                    </div>
                  </Card>
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Delete Confirm */}
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={async () => {
          if (isDeleting) return;
          setIsDeleting(true);
          try {
            await deleteEvent(id);
            setDeleteModalOpen(false);
            toast.success('Event deleted.');
            router.push('/calendar');
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not delete the event');
          } finally {
            setIsDeleting(false);
          }
        }}
        loading={isDeleting}
        title="Delete Event"
        description={`Are you sure you want to delete "${event.title}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}
