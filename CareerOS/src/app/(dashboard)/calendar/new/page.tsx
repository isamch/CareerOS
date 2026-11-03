"use client";
import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Save,
  Calendar,
  Clock,
  MapPin,
  Video,
  BookOpen,
  Zap,
  Link2,
  User,
  Tag,
  Timer,
  CalendarDays,
  FileText,
  ChevronDown,
} from 'lucide-react';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { TimePicker } from '@/components/ui/TimePicker';
import { useToast } from '@/components/ui/Toast';
import { createEvent, listApplications } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { EventType, EventPriority } from '@/lib/types';

const TYPE_CONFIG = {
  [EventType.INTERVIEW]: { label: 'Interview', icon: <Video className="w-4 h-4" />, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30' },
  [EventType.DEADLINE]:  { label: 'Deadline',  icon: <Calendar className="w-4 h-4" />, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/30' },
  [EventType.REMINDER]:  { label: 'Reminder',  icon: <Zap className="w-4 h-4" />, color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30' },
  [EventType.TASK]:      { label: 'Task',       icon: <CalendarDays className="w-4 h-4" />, color: 'text-success', bg: 'bg-success/10', border: 'border-success/30' },
};

const PRIORITY_CONFIG = {
  [EventPriority.LOW]:    { label: 'Low',    color: 'text-success', bg: 'bg-success/10' },
  [EventPriority.MEDIUM]: { label: 'Medium', color: 'text-warning', bg: 'bg-warning/10' },
  [EventPriority.HIGH]:   { label: 'High',   color: 'text-destructive', bg: 'bg-destructive/10' },
};

const makeQuickDate = (daysToAdd: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysToAdd);
  d.setHours(10, 0, 0, 0);
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 16);
};

const selectBtnClass = "w-full h-10 px-3 rounded-lg border border-border bg-muted text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 hover:bg-muted/80 transition-all";

export default function NewEventPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'core' | 'schedule' | 'details'>('core');

  const toast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EventType>(EventType.INTERVIEW);
  const [priority, setPriority] = useState<EventPriority>(EventPriority.MEDIUM);
  const [organizer, setOrganizer] = useState('');

  const [date, setDate] = useState(makeQuickDate(0));
  const [endDate, setEndDate] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [location, setLocation] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');

  const [description, setDescription] = useState('');
  const [preparationNotes, setPreparationNotes] = useState('');
  const [applicationId, setApplicationId] = useState('');

  // FloatingMenu refs & state
  const typeRef = useRef<HTMLButtonElement>(null);
  const priorityRef = useRef<HTMLButtonElement>(null);
  const appRef = useRef<HTMLButtonElement>(null);
  const startDateRef = useRef<HTMLButtonElement>(null);
  const endDateRef = useRef<HTMLButtonElement>(null);

  const [typeOpen, setTypeOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [appOpen, setAppOpen] = useState(false);
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);

  const [startCalDate, setStartCalDate] = useState(new Date());
  const [endCalDate, setEndCalDate] = useState(new Date());

  // Close dropdowns on outside click
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-dropdown]')) {
        setTypeOpen(false);
        setPriorityOpen(false);
        setAppOpen(false);
        setStartDateOpen(false);
        setEndDateOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  const { data: applicationsData } = useAsyncData(() => listApplications(), []);
  const applications = applicationsData ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!title.trim() || !date) {
      toast.error('Please add an event title and date.');
      return;
    }
    setIsSaving(true);
    try {
      await createEvent({
        title,
        type,
        priority,
        organizer: organizer || null,
        date: new Date(date).toISOString(),
        end_date: endDate ? new Date(endDate).toISOString() : null,
        duration_minutes: durationMinutes ? parseInt(durationMinutes, 10) : null,
        location: location || null,
        meeting_url: meetingUrl || null,
        description: description || null,
        preparation_notes: preparationNotes || null,
        application_id: applicationId || null
      });
      toast.success('Event created.');
      router.push('/calendar');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the event');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: 'core' as const, label: 'Core Information', icon: Tag },
    { id: 'schedule' as const, label: 'Schedule & Location', icon: CalendarDays },
    { id: 'details' as const, label: 'Details & Context', icon: FileText },
  ];

  const typeConf = TYPE_CONFIG[type];
  const priorityConf = PRIORITY_CONFIG[priority];

  const formatDateTime = (val: string) => {
    if (!val) return null;
    const d = new Date(val);
    return d.toLocaleDateString('default', { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  // Calendar grid component
  const CalendarGrid = ({ calDate, setCalDate, onSelect, selectedVal }: {
    calDate: Date; setCalDate: (d: Date) => void; onSelect: (dateStr: string) => void; selectedVal: string;
  }) => {
    const yr = calDate.getFullYear();
    const mo = calDate.getMonth();
    const firstDay = new Date(yr, mo, 1).getDay();
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    const daysInPrevMonth = new Date(yr, mo, 0).getDate();
    const today = new Date();
    const cells: React.ReactNode[] = [];
    for (let i = 0; i < firstDay; i++) {
      const day = daysInPrevMonth - firstDay + i + 1;
      cells.push(
        <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalDate(new Date(yr, mo - 1, day))}>
          {day}
        </button>
      );
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isSelected = selectedVal === dateStr;
      const isToday = today.getDate() === day && today.getMonth() === mo && today.getFullYear() === yr;
      cells.push(
        <button
          key={`cur-${day}`}
          type="button"
          onClick={() => onSelect(dateStr)}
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
        <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalDate(new Date(yr, mo + 1, i))}>
          {i}
        </button>
      );
    }
    return (
      <div className="p-3">
        <div className="flex items-center justify-between mb-3">
          <button type="button" onClick={() => setCalDate(new Date(yr, mo - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
            <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
          </button>
          <span className="text-sm font-semibold text-foreground">
            {calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button type="button" onClick={() => setCalDate(new Date(yr, mo + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
            <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 mb-1">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
            <div key={d} className="text-[10px] font-semibold text-muted-foreground text-center py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5">{cells}</div>
      </div>
    );
  };

  return (
    <DashboardLayout title="New Event" subtitle="Record full details of your new calendar event">
      <div className="space-y-6">

        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push('/calendar')}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Calendar
          </button>
          <div className="flex items-center gap-3">
            <Button variant="ghost" type="button" onClick={() => router.push('/calendar')} disabled={isSaving}>Cancel</Button>
            <Button type="submit" form="new-event-form" icon={<Save className="w-4 h-4" />} loading={isSaving} disabled={!title || isSaving}>
              {isSaving ? 'Saving…' : 'Save Event'}
            </Button>
          </div>
        </div>

        {/* Hero Preview */}
        <div className={`bg-card border rounded-xl p-6 sm:p-8 shadow-sm overflow-hidden border-l-4 ${typeConf.border}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5 flex-1 min-w-0">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 shadow-inner border ${typeConf.bg} ${typeConf.color} border-current/20`}>
                {React.cloneElement(
                  typeConf.icon as React.ReactElement<{ className?: string }>,
                  { className: 'w-8 h-8 opacity-70' }
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1 truncate">
                  {title || 'New Event'}
                </h1>
                <div className="flex items-center gap-3 text-muted-foreground text-sm flex-wrap pt-1">
                  <Badge variant="outline" className={`${typeConf.color} ${typeConf.bg} border-current text-xs`}>{typeConf.label}</Badge>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityConf.bg} ${priorityConf.color}`}>
                    {priorityConf.label} Priority
                  </span>
                  {date && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateTime(date)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <form id="new-event-form" onSubmit={handleSubmit} className="space-y-6">
          {/* Tab Navigation */}
          <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                }`}
              >
                <tab.icon className="w-4 h-4" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-[320px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {/* TAB 1: Core Information */}
                {activeTab === 'core' && (
                  <div className="space-y-6">
                    <Card padding="lg" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Title */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Event Title *</label>
                        <Input
                          placeholder="e.g. Technical Interview with Google"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          required
                          className="text-lg font-medium h-12"
                        />
                      </div>

                      {/* Type Dropdown */}
                      <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Event Type *</label>
                        <button type="button" data-dropdown ref={typeRef} onClick={() => setTypeOpen(!typeOpen)} className={selectBtnClass}>
                          <div className="flex items-center gap-2">
                            <span className={typeConf.color}>{typeConf.icon}</span>
                            <span className="text-sm font-medium text-foreground">{typeConf.label}</span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${typeOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <FloatingMenu open={typeOpen} onClose={() => setTypeOpen(false)} triggerRef={typeRef}>
                          {Object.entries(TYPE_CONFIG).map(([val, cfg]) => (
                            <button key={val} type="button" onClick={() => { setType(val as EventType); setTypeOpen(false); }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                              <span className={cfg.color}>{cfg.icon}</span>
                              <span className="font-medium">{cfg.label}</span>
                            </button>
                          ))}
                        </FloatingMenu>
                      </div>

                      {/* Priority Dropdown */}
                      <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Priority</label>
                        <button type="button" data-dropdown ref={priorityRef} onClick={() => setPriorityOpen(!priorityOpen)} className={selectBtnClass}>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${PRIORITY_CONFIG[priority].bg} ${PRIORITY_CONFIG[priority].color}`}>{PRIORITY_CONFIG[priority].label}</span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${priorityOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <FloatingMenu open={priorityOpen} onClose={() => setPriorityOpen(false)} triggerRef={priorityRef}>
                          {Object.entries(PRIORITY_CONFIG).map(([val, cfg]) => (
                            <button key={val} type="button" onClick={() => { setPriority(val as EventPriority); setPriorityOpen(false); }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                              <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                            </button>
                          ))}
                        </FloatingMenu>
                      </div>

                      {/* Organizer */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Organizer</label>
                        <Input icon={User} value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="e.g. HR Team at Google, Self" />
                      </div>
                    </Card>

                    <div className="flex justify-end p-2 pb-8">
                      <Button type="button" onClick={() => setActiveTab('schedule')}>Continue to Schedule →</Button>
                    </div>
                  </div>
                )}

                {/* TAB 2: Schedule & Location */}
                {activeTab === 'schedule' && (
                  <div className="space-y-6">
                    <Card padding="lg" className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Start Date */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Start Date & Time *</label>
                        <button type="button" data-dropdown ref={startDateRef}
                          onClick={() => { if (!startDateOpen) { const d = date ? new Date(date) : new Date(); setStartCalDate(d); } setStartDateOpen(!startDateOpen); }}
                          className={selectBtnClass}>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className={date ? '' : 'text-muted-foreground'}>{date ? formatDateTime(date) : 'Select date & time'}</span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${startDateOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <FloatingMenu open={startDateOpen} onClose={() => setStartDateOpen(false)} triggerRef={startDateRef} width={290}>
                          <CalendarGrid
                            calDate={startCalDate} setCalDate={setStartCalDate}
                            selectedVal={date ? date.slice(0, 10) : ''}
                            onSelect={(dateStr) => {
                              const timePart = date ? date.slice(11, 16) : '10:00';
                              setDate(`${dateStr}T${timePart}`);
                              setStartDateOpen(false);
                            }}
                          />
                          <div className="px-3 pb-3 border-t border-border pt-2">
                            <TimePicker
                              value={date ? date.slice(11, 16) : '10:00'}
                              onChange={(time) => { const dp = date ? date.slice(0, 10) : new Date().toISOString().slice(0, 10); setDate(`${dp}T${time}`); }}
                            />
                          </div>
                          <div className="px-3 pb-3 pt-1 border-t border-border flex gap-1.5">
                            {[{ label: 'Today', days: 0 }, { label: 'Tomorrow', days: 1 }, { label: 'Next Week', days: 7 }].map(({ label, days }) => (
                              <button key={label} type="button" onClick={() => { setDate(makeQuickDate(days)); setStartDateOpen(false); }}
                                className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">{label}</button>
                            ))}
                          </div>
                        </FloatingMenu>
                      </div>

                      {/* End Date */}
                      <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <label className="block text-sm font-medium leading-5 text-foreground">End Date & Time</label>
                        <button type="button" data-dropdown ref={endDateRef}
                          onClick={() => { if (!endDateOpen) { const d = endDate ? new Date(endDate) : new Date(); setEndCalDate(d); } setEndDateOpen(!endDateOpen); }}
                          className={selectBtnClass}>
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className={endDate ? '' : 'text-muted-foreground'}>{endDate ? formatDateTime(endDate) : 'Select end time'}</span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${endDateOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <FloatingMenu open={endDateOpen} onClose={() => setEndDateOpen(false)} triggerRef={endDateRef} width={290}>
                          <CalendarGrid
                            calDate={endCalDate} setCalDate={setEndCalDate}
                            selectedVal={endDate ? endDate.slice(0, 10) : ''}
                            onSelect={(dateStr) => {
                              const timePart = endDate ? endDate.slice(11, 16) : '11:00';
                              setEndDate(`${dateStr}T${timePart}`);
                              setEndDateOpen(false);
                            }}
                          />
                          <div className="px-3 pb-3 border-t border-border pt-2">
                            <TimePicker
                              value={endDate ? endDate.slice(11, 16) : '11:00'}
                              onChange={(time) => { const dp = endDate ? endDate.slice(0, 10) : new Date().toISOString().slice(0, 10); setEndDate(`${dp}T${time}`); }}
                            />
                          </div>
                          <div className="px-3 pb-3 pt-1 border-t border-border">
                            <button type="button" onClick={() => { setEndDate(''); setEndDateOpen(false); }} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                          </div>
                        </FloatingMenu>
                      </div>

                      {/* Duration */}
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Duration (minutes)</label>
                        <Input type="number" icon={Timer} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} placeholder="e.g. 60" />
                      </div>

                      {/* Location */}
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Location</label>
                        <Input icon={MapPin} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Google Meet, Office, etc." />
                      </div>

                      {/* Meeting URL */}
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Meeting URL</label>
                        <Input icon={Video} value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://meet.google.com/..." />
                      </div>
                    </Card>

                    <div className="flex justify-end gap-3 p-2 pb-8">
                      <Button type="button" variant="outline" onClick={() => setActiveTab('core')}>← Back</Button>
                      <Button type="button" onClick={() => setActiveTab('details')}>Continue to Details →</Button>
                    </div>
                  </div>
                )}

                {/* TAB 3: Details & Context */}
                {activeTab === 'details' && (
                  <div className="space-y-6">
                    <Card padding="lg" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Description */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-muted-foreground" /> Description
                        </label>
                        <Textarea
                          placeholder="Add context, agenda, or notes about this event..."
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className="min-h-[200px] bg-transparent focus:bg-background text-foreground transition-colors resize-y shadow-sm"
                        />
                      </div>

                      {/* Preparation Notes */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground flex items-center gap-2">
                          <Zap className="w-4 h-4 text-warning" /> Preparation Notes
                        </label>
                        <Textarea
                          placeholder="Topics to review, materials to bring, questions to ask..."
                          value={preparationNotes}
                          onChange={(e) => setPreparationNotes(e.target.value)}
                          className="min-h-[200px] bg-transparent focus:bg-background text-foreground transition-colors resize-y shadow-sm"
                        />
                      </div>

                      {/* Link to Application */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <label className="text-sm font-medium text-foreground flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-muted-foreground" /> Link to Application (Optional)
                        </label>
                        <button type="button" data-dropdown ref={appRef} onClick={() => setAppOpen(!appOpen)} className={selectBtnClass}>
                          <div className="flex items-center gap-2 min-w-0">
                            <Link2 className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className={`truncate ${applicationId ? '' : 'text-muted-foreground'}`}>
                              {applicationId
                                ? (() => { const a = applications.find(a => a.id === applicationId); return a ? `${a.company?.name} — ${a.position}` : 'Linked'; })()
                                : 'No application linked'}
                            </span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${appOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <FloatingMenu open={appOpen} onClose={() => setAppOpen(false)} triggerRef={appRef}>
                          <button type="button" onClick={() => { setApplicationId(''); setAppOpen(false); }}
                            className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-primary/10 transition-colors ${!applicationId ? 'text-primary font-medium' : 'text-foreground'}`}>
                            No application linked
                          </button>
                          {applications.map(app => (
                            <button key={app.id} type="button" onClick={() => { setApplicationId(app.id); setAppOpen(false); }}
                              className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-primary/10 transition-colors ${applicationId === app.id ? 'text-primary font-medium' : 'text-foreground'}`}>
                              {app.company?.name} — {app.position}
                            </button>
                          ))}
                        </FloatingMenu>
                        <p className="text-xs text-muted-foreground mt-1">Link this event to a job application to track them together.</p>
                      </div>
                    </Card>

                    <div className="flex justify-end gap-3 p-2 pb-8">
                      <Button type="button" variant="ghost" onClick={() => setActiveTab('schedule')}>← Back to Schedule</Button>
                      <Button type="submit" icon={<Save className="w-4 h-4" />} loading={isSaving} disabled={!title || isSaving}>{isSaving ? 'Saving…' : 'Save Event'}</Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
