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
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { mockEvents, mockApplications } from '@/lib/mockData';
import { EventType, EventPriority, Event as CalEvent } from '@/lib/types';

// ── InlineEdit ───────────────────────────────────────────────────────────────
interface InlineEditProps {
  value: string;
  onSave: (val: string) => void;
  type?: 'text' | 'textarea' | 'select' | 'number' | 'datetime-local';
  options?: { label: string; value: string }[];
  placeholder?: string;
  prefixIcon?: React.ReactNode;
}

function InlineEdit({ value, onSave, type = 'text', options, placeholder, prefixIcon }: InlineEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);
  const inputRef = useRef<any>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) inputRef.current.focus();
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    if (tempValue !== value) onSave(tempValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && type !== 'textarea') handleSave();
    if (e.key === 'Escape') { setTempValue(value); setIsEditing(false); }
  };

  if (isEditing) {
    if (type === 'select' && options) {
      return (
        <select
          ref={inputRef}
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="w-full h-9 px-2 text-sm bg-transparent border border-primary/50 text-foreground rounded-md focus:outline-none focus:ring-1 focus:ring-primary transition-all"
        >
          <option value="" className="bg-card text-foreground">{placeholder || 'Select...'}</option>
          {options.map(opt => (
            <option key={opt.value} value={opt.value} className="bg-card text-foreground">{opt.label}</option>
          ))}
        </select>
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
        className="w-full h-9 px-2 text-sm bg-transparent border border-primary/50 text-foreground rounded-md focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground"
      />
    );
  }

  return (
    <div
      onClick={() => { setTempValue(value); setIsEditing(true); }}
      className="group flex items-center gap-2 cursor-pointer hover:bg-muted/30 p-1 -mx-1 rounded-md transition-colors min-h-[32px] w-full"
      title="Click to edit"
    >
      {prefixIcon}
      {value ? (
        <span className={`text-sm font-medium ${type === 'textarea' ? 'whitespace-pre-wrap' : 'truncate'}`}>{value}</span>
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
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const found = mockEvents.find((e) => e.id === id);
  const [event, setEvent] = useState<CalEvent | undefined>(found);

  const updateEvent = (updates: Partial<CalEvent>) =>
    setEvent(prev => prev ? { ...prev, ...updates } : prev);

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

  const linkedApp = event.application_id
    ? mockApplications.find(a => a.id === event.application_id)
    : null;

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
        <div className={`bg-card border border-border rounded-lg p-2.5 sm:p-3 shadow-sm overflow-hidden border-l-4 ${tc.border}`}>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex items-center gap-2.5 flex-1">
              <div className={`w-9 h-9 rounded-lg ${tc.bg} ${tc.color} flex items-center justify-center shrink-0 shadow-inner border border-current/20`}>
                {tc.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <Badge variant="outline" className={`${tc.color} border-current text-[10px] uppercase tracking-wider h-4 px-1.5`}>
                    {tc.label}
                  </Badge>
                  {event.priority && (
                    <Badge
                      variant={event.priority === EventPriority.HIGH ? 'destructive' : event.priority === EventPriority.MEDIUM ? 'warning' : 'success'}
                      size="sm"
                    >
                      {event.priority}
                    </Badge>
                  )}
                  {isToday && <Badge variant="primary" size="sm" className="text-[9px] px-1.5 h-3.5">Today</Badge>}
                  {isPast && !isToday && <Badge variant="outline" size="sm" className="text-muted-foreground text-[9px] px-1.5 h-3.5">Past</Badge>}
                </div>
                <h1 className="text-base md:text-lg font-extrabold text-foreground mb-0.5 leading-tight">
                  <InlineEdit
                    value={event.title}
                    onSave={val => updateEvent({ title: val })}
                    placeholder="Event Title"
                  />
                </h1>
                <div className="flex items-center gap-2.5 text-muted-foreground text-[9px] sm:text-[10px] font-medium flex-wrap mt-0.5">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {eventDate.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {endDate && <> → {endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>}
                  </span>
                  {event.organizer && (
                    <span className="flex items-center gap-1.5 text-[9px]">
                      <User className="w-3.5 h-3.5 text-primary" />
                      {event.organizer}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 className="w-3.5 h-3.5" />}
              className="text-destructive hover:bg-destructive/10 shrink-0 h-7"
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
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" /> {tab.label}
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
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-2.5">
                  {/* Core Information */}
                  <div className="xl:col-span-2">
                    <Card padding="sm">
                      <div className="flex items-center justify-between border-b border-border pb-2 mb-3">
                        <h3 className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-muted-foreground" /> Core Information
                        </h3>
                        <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-tighter">Click to edit</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4">
                        <div className="flex flex-col">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight mb-0.5">Event Type</p>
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

                        <div className="flex flex-col">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight mb-0.5">Priority</p>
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
                            prefixIcon={<Zap className="w-3.5 h-3.5 text-primary" />}
                          />
                        </div>

                        <div className="flex flex-col">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight mb-0.5">Organizer</p>
                          <InlineEdit
                            value={event.organizer || ''}
                            onSave={val => updateEvent({ organizer: val })}
                            placeholder="Who is organizing this?"
                            prefixIcon={<User className="w-3.5 h-3.5 text-primary" />}
                          />
                        </div>

                        <div className="flex flex-col">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight mb-0.5">Duration (min)</p>
                          <InlineEdit
                            type="number"
                            value={event.duration_minutes?.toString() || ''}
                            onSave={val => updateEvent({ duration_minutes: parseInt(val) || undefined })}
                            placeholder="e.g. 60"
                            prefixIcon={<Timer className="w-3.5 h-3.5 text-primary" />}
                          />
                        </div>
                      </div>

                      {/* Description */}
                      <div className="pt-3 border-t border-border mt-3">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-tight mb-1">Description</p>
                        <div className="bg-muted/10 p-2 rounded-lg">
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

                  {/* Sidebar */}
                  <div className="space-y-2.5">
                    {/* Meeting Link */}
                    {event.meeting_url && (
                      <Card padding="sm">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Video className="w-3.5 h-3.5 text-muted-foreground" />
                          <h3 className="text-[11px] font-bold text-foreground">Join Meeting</h3>
                        </div>
                        <a href={event.meeting_url} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-xs text-primary hover:underline font-medium mb-3 truncate max-w-full">
                          <span className="truncate">{event.meeting_url}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        <Button variant="primary" size="sm" className="w-full text-[11px] h-7.5" icon={<Video className="w-3.5 h-3.5" />}
                          onClick={() => window.open(event.meeting_url, '_blank')}>
                          Join Meeting
                        </Button>
                      </Card>
                    )}

                    {/* Linked Application */}
                    {linkedApp && (
                      <Card padding="sm">
                        <div className="flex items-center gap-1.5 mb-2">
                          <Link2 className="w-3.5 h-3.5 text-muted-foreground" />
                          <h3 className="text-[11px] font-bold text-foreground">Linked Application</h3>
                        </div>
                        <div className="space-y-1.5">
                          <p className="font-bold text-foreground text-[11px]">{linkedApp.company?.name}</p>
                          <p className="text-[10px] text-muted-foreground">{linkedApp.position}</p>
                          <Badge variant="outline" className="text-[9px] w-fit h-3.5 px-1 uppercase tracking-tighter">{linkedApp.status}</Badge>
                          <Button variant="outline" size="sm" className="w-full mt-1"
                            icon={<ExternalLink className="w-3.5 h-3.5" />}
                            onClick={() => router.push(`/applications/${linkedApp.id}`)}>
                            View Application
                          </Button>
                        </div>
                      </Card>
                    )}

                    {/* Quick Info */}
                    <Card padding="sm">
                      <h3 className="text-[11px] font-bold text-foreground mb-2">Quick Info</h3>
                      <div className="space-y-1.5 text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Status</span>
                          <span className={`font-medium ${isToday ? 'text-destructive' : isPast ? 'text-muted-foreground' : 'text-success'}`}>
                            {isToday ? 'Today' : isPast ? 'Past' : 'Upcoming'}
                          </span>
                        </div>
                        {event.duration_minutes && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Duration</span>
                            <span className="font-medium text-foreground">
                              {event.duration_minutes >= 60
                                ? `${Math.floor(event.duration_minutes / 60)}h${event.duration_minutes % 60 > 0 ? ` ${event.duration_minutes % 60}m` : ''}`
                                : `${event.duration_minutes}m`}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Created</span>
                          <span className="font-medium text-foreground">{new Date(event.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </Card>

                    {/* Controls */}
                    <Card padding="sm" className="border-dashed">
                      <h3 className="text-[10px] font-bold text-muted-foreground uppercase mb-1.5">Workspace Controls</h3>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-destructive hover:bg-destructive/10 border-transparent text-[10px] h-7 px-2"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setDeleteModalOpen(true)}
                      >
                        Delete Event
                      </Button>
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
                          value={event.date ? new Date(event.date).toISOString().slice(0, 16) : ''}
                          onSave={val => updateEvent({ date: new Date(val).toISOString() })}
                          prefixIcon={<Calendar className="w-4 h-4 text-primary" />}
                        />
                      </div>
                      <div className="flex flex-col">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">End Date & Time</p>
                        <InlineEdit
                          type="datetime-local"
                          value={event.end_date ? new Date(event.end_date).toISOString().slice(0, 16) : ''}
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
        onConfirm={() => { setDeleteModalOpen(false); router.push('/calendar'); }}
        title="Delete Event"
        description={`Are you sure you want to delete "${event.title}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}
