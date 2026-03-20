"use client";
import React, { useState } from 'react';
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
} from 'lucide-react';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { mockApplications } from '@/lib/mockData';
import { EventType, EventPriority } from '@/lib/types';

const TYPE_CONFIG = {
  [EventType.INTERVIEW]: { label: 'Interview', color: 'bg-primary/10 text-primary border-primary/30' },
  [EventType.DEADLINE]:  { label: 'Deadline',  color: 'bg-destructive/10 text-destructive border-destructive/30' },
  [EventType.REMINDER]:  { label: 'Reminder',  color: 'bg-warning/10 text-warning border-warning/30' },
  [EventType.TASK]:      { label: 'Task',       color: 'bg-success/10 text-success border-success/30' },
};

const PRIORITY_CONFIG = {
  [EventPriority.LOW]:    { label: 'Low',    color: 'bg-success/10 text-success' },
  [EventPriority.MEDIUM]: { label: 'Medium', color: 'bg-warning/10 text-warning' },
  [EventPriority.HIGH]:   { label: 'High',   color: 'bg-destructive/10 text-destructive' },
};

const setQuickDate = (daysToAdd: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysToAdd);
  d.setHours(10, 0, 0, 0);
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 16);
};

import { Select } from '@/components/ui/Select';

export default function NewEventPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'core' | 'schedule' | 'details'>('core');

  const [title, setTitle] = useState('');
  const [type, setType] = useState<EventType>(EventType.INTERVIEW);
  const [priority, setPriority] = useState<EventPriority>(EventPriority.MEDIUM);
  const [organizer, setOrganizer] = useState('');

  const [date, setDate] = useState(setQuickDate(0));
  const [endDate, setEndDate] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [location, setLocation] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');

  const [description, setDescription] = useState('');
  const [preparationNotes, setPreparationNotes] = useState('');
  const [applicationId, setApplicationId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    router.push('/calendar');
  };

  const tabs = [
    { id: 'core' as const, label: 'Core Information', icon: Tag },
    { id: 'schedule' as const, label: 'Schedule & Location', icon: CalendarDays },
    { id: 'details' as const, label: 'Details & Context', icon: FileText },
  ];

  const typeConf = TYPE_CONFIG[type];
  const priorityConf = PRIORITY_CONFIG[priority];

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
            <Button variant="ghost" type="button" onClick={() => router.push('/calendar')}>Cancel</Button>
            <Button type="submit" form="new-event-form" icon={<Save className="w-4 h-4" />} disabled={!title}>
              Save Event
            </Button>
          </div>
        </div>

        {/* Hero Preview */}
        <div className={`bg-card border rounded-xl p-6 sm:p-8 shadow-sm overflow-hidden border-l-4 ${typeConf.color.split(' ').find(c => c.startsWith('border-')) || 'border-primary/30'}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5 flex-1 min-w-0">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl shrink-0 shadow-inner border ${typeConf.color}`}>
                <Calendar className="w-8 h-8 opacity-70" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1 truncate">
                  {title || 'New Event'}
                </h1>
                <div className="flex items-center gap-3 text-muted-foreground text-sm flex-wrap pt-1">
                  <Badge variant="outline" className={`${typeConf.color} text-xs`}>{typeConf.label}</Badge>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityConf.color}`}>
                    {priorityConf.label} Priority
                  </span>
                  {date && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(date).toLocaleDateString('default', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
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
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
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
                      {/* Title — full width */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Event Title *</label>
                        <Input
                          placeholder="e.g. Technical Interview with Google"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          required
                          className="text-lg font-medium h-12"
                        />
                      </div>

                      {/* Type */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Event Type *</label>
                        <Select
                          value={type}
                          onChange={(e) => setType(e.target.value as EventType)}
                          options={Object.entries(TYPE_CONFIG).map(([key, conf]) => ({
                            value: key,
                            label: conf.label
                          }))}
                        />
                      </div>

                      {/* Priority */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Priority</label>
                        <Select
                          value={priority}
                          onChange={(e) => setPriority(e.target.value as EventPriority)}
                          options={Object.entries(PRIORITY_CONFIG).map(([key, conf]) => ({
                            value: key,
                            label: conf.label
                          }))}
                        />
                      </div>

                      {/* Organizer — full width */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Organizer</label>
                        <Input
                          icon={User}
                          value={organizer}
                          onChange={(e) => setOrganizer(e.target.value)}
                          placeholder="e.g. HR Team at Google, Self"
                        />
                      </div>
                    </Card>

                    <div className="flex justify-end p-2 pb-8">
                      <Button type="button" onClick={() => setActiveTab('schedule')}>
                        Continue to Schedule →
                      </Button>
                    </div>
                  </div>
                )}

                {/* TAB 2: Schedule & Location */}
                {activeTab === 'schedule' && (
                  <div className="space-y-6">
                    <Card padding="lg" className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Start Date */}
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Start Date & Time *</label>
                        <Input
                          type="datetime-local"
                          icon={Calendar}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          required
                          style={{ colorScheme: 'dark' }}
                        />
                        {/* Quick shortcuts */}
                        <div className="flex flex-wrap gap-2 mt-1">
                          {[{ label: 'Today', days: 0 }, { label: 'Tomorrow', days: 1 }, { label: 'Next Week', days: 7 }, { label: 'In 2 Weeks', days: 14 }].map(({ label, days }) => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => setDate(setQuickDate(days))}
                              className="text-xs px-2.5 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* End Date */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">End Date & Time</label>
                        <Input
                          type="datetime-local"
                          icon={Clock}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          style={{ colorScheme: 'dark' }}
                        />
                      </div>

                      {/* Duration */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Duration (minutes)</label>
                        <Input
                          type="number"
                          icon={Timer}
                          value={durationMinutes}
                          onChange={(e) => setDurationMinutes(e.target.value)}
                          placeholder="e.g. 60"
                        />
                      </div>

                      {/* Location */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Location</label>
                        <Input
                          icon={MapPin}
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="e.g. Google Meet, Office, etc."
                        />
                      </div>

                      {/* Meeting URL */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Meeting URL</label>
                        <Input
                          icon={Video}
                          value={meetingUrl}
                          onChange={(e) => setMeetingUrl(e.target.value)}
                          placeholder="https://meet.google.com/..."
                        />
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
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="text-sm font-medium text-foreground flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-muted-foreground" /> Link to Application (Optional)
                        </label>
                        <Select
                          value={applicationId}
                          onChange={(e) => setApplicationId(e.target.value)}
                          options={[
                            { value: '', label: 'No application linked' },
                            ...mockApplications.map(app => ({
                              value: app.id,
                              label: `${app.company?.name} — ${app.position}`
                            }))
                          ]}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Link this event to a job application to track them together.
                        </p>
                      </div>
                    </Card>

                    <div className="flex justify-end gap-3 p-2 pb-8">
                      <Button type="button" variant="ghost" onClick={() => setActiveTab('schedule')}>← Back to Schedule</Button>
                      <Button type="submit" icon={<Save className="w-4 h-4" />} disabled={!title}>
                        Save Event
                      </Button>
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
