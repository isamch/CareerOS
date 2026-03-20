"use client";
import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Video,
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Trash2,
  ChevronDown,
  ChevronUp } from
'lucide-react';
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
import { EventType, Event as CalEvent } from '@/lib/types';
import { generateId } from '@/lib/utils';
export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [events, setEvents] = useState<CalEvent[]>(mockEvents);
  const [activeFilters, setActiveFilters] = useState<Set<EventType | 'ALL'>>(
    new Set(['ALL'])
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEvent, setNewEvent] = useState<Partial<CalEvent>>({
    type: EventType.INTERVIEW,
    date: new Date().toISOString().slice(0, 16)
  });
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  // Delete Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<CalEvent | null>(null);
  // Calendar Math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const startingDay = firstDayOfMonth;
  const calendarDays = useMemo(() => {
    const days = [];
    // Previous month padding
    for (let i = 0; i < startingDay; i++) {
      days.push({
        date: new Date(year, month - 1, daysInPrevMonth - startingDay + i + 1),
        isCurrentMonth: false
      });
    }
    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }
    // Next month padding
    const remainingDays = 42 - days.length; // 6 rows * 7 days
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }
    return days;
  }, [year, month, daysInMonth, daysInPrevMonth, startingDay]);
  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const handleToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };
  const toggleFilter = (filter: EventType | 'ALL') => {
    const newFilters = new Set(activeFilters);
    if (filter === 'ALL') {
      newFilters.clear();
      newFilters.add('ALL');
    } else {
      newFilters.delete('ALL');
      if (newFilters.has(filter)) {
        newFilters.delete(filter);
        if (newFilters.size === 0) newFilters.add('ALL');
      } else {
        newFilters.add(filter);
      }
    }
    setActiveFilters(newFilters);
  };
  const filteredEvents = useMemo(() => {
    if (activeFilters.has('ALL')) return events;
    return events.filter((e) => activeFilters.has(e.type));
  }, [events, activeFilters]);
  const selectedDayEvents = useMemo(() => {
    if (!selectedDate) return [];
    return filteredEvents.
    filter((e) => {
      const eDate = new Date(e.date);
      return (
        eDate.getDate() === selectedDate.getDate() &&
        eDate.getMonth() === selectedDate.getMonth() &&
        eDate.getFullYear() === selectedDate.getFullYear());

    }).
    sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [filteredEvents, selectedDate]);
  const getEventColor = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW:
        return 'bg-primary';
      case EventType.DEADLINE:
        return 'bg-destructive';
      case EventType.REMINDER:
        return 'bg-warning';
      case EventType.TASK:
        return 'bg-success';
      default:
        return 'bg-muted-foreground';
    }
  };
  const getEventBorderColor = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW:
        return 'border-primary';
      case EventType.DEADLINE:
        return 'border-destructive';
      case EventType.REMINDER:
        return 'border-warning';
      case EventType.TASK:
        return 'border-success';
      default:
        return 'border-muted-foreground';
    }
  };
  const getEventIcon = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW:
        return <Video className="w-4 h-4 text-primary" />;
      case EventType.DEADLINE:
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      case EventType.REMINDER:
        return <Clock className="w-4 h-4 text-warning" />;
      case EventType.TASK:
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      default:
        return <CalendarIcon className="w-4 h-4 text-muted-foreground" />;
    }
  };
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title || !newEvent.date) return;
    const eventDate = new Date(newEvent.date);
    const event: CalEvent = {
      id: generateId(),
      user_id: currentUser.id,
      title: newEvent.title,
      type: newEvent.type as EventType,
      date: eventDate.toISOString(),
      description: newEvent.description,
      created_at: new Date().toISOString()
    };
    setEvents([...events, event]);
    setIsModalOpen(false);
    setNewEvent({
      type: EventType.INTERVIEW,
      date: new Date().toISOString().slice(0, 16)
    });
    // Auto-select the date of the new event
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
  const setQuickDate = (daysToAdd: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    // Keep current time or set to 10:00 AM if we want a default
    d.setHours(10, 0, 0, 0);
    // Format for datetime-local input (YYYY-MM-DDThh:mm)
    const tzoffset = d.getTimezoneOffset() * 60000;
    const localISOTime = new Date(d.getTime() - tzoffset).
    toISOString().
    slice(0, 16);
    setNewEvent({
      ...newEvent,
      date: localISOTime
    });
  };
  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear());

  };
  return (
    <DashboardLayout title="Calendar" subtitle="Plan and manage your schedule">
      {/* Filters */}
      <div className="flex overflow-x-auto gap-2 pb-4 mb-2 hide-scrollbar">
        <Badge
          variant={activeFilters.has('ALL') ? 'primary' : 'outline'}
          className="cursor-pointer whitespace-nowrap"
          onClick={() => toggleFilter('ALL')}>
          
          All Types
        </Badge>
        <Badge
          variant={
          activeFilters.has(EventType.INTERVIEW) ? 'primary' : 'outline'
          }
          className="cursor-pointer whitespace-nowrap"
          onClick={() => toggleFilter(EventType.INTERVIEW)}>
          
          Interviews
        </Badge>
        <Badge
          variant={
          activeFilters.has(EventType.DEADLINE) ? 'destructive' : 'outline'
          }
          className="cursor-pointer whitespace-nowrap"
          onClick={() => toggleFilter(EventType.DEADLINE)}>
          
          Deadlines
        </Badge>
        <Badge
          variant={
          activeFilters.has(EventType.REMINDER) ? 'warning' : 'outline'
          }
          className="cursor-pointer whitespace-nowrap"
          onClick={() => toggleFilter(EventType.REMINDER)}>
          
          Reminders
        </Badge>
        <Badge
          variant={activeFilters.has(EventType.TASK) ? 'success' : 'outline'}
          className="cursor-pointer whitespace-nowrap"
          onClick={() => toggleFilter(EventType.TASK)}>
          
          Tasks
        </Badge>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Side: Calendar Grid */}
        <div className="flex-1 w-full">
          <Card
            padding="none"
            className="overflow-hidden border-border/50 shadow-sm">
            
            {/* Calendar Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-muted/10">
              <h2 className="text-xl font-bold text-foreground">
                {currentDate.toLocaleString('default', {
                  month: 'long',
                  year: 'numeric'
                })}
              </h2>
              <div className="flex items-center bg-background rounded-lg p-1 border border-border shadow-sm">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handlePrevMonth}
                  className="px-2 h-8">
                  
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleToday}
                  className="px-3 h-8 font-medium">
                  
                  Today
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNextMonth}
                  className="px-2 h-8">
                  
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Days Header */}
            <div className="grid grid-cols-7 border-b border-border bg-muted/20">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) =>
              <div
                key={day}
                className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                
                  {day}
                </div>
              )}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-7 auto-rows-fr bg-border gap-px">
              {calendarDays.map((dayObj, i) => {
                const dayIsToday = isToday(dayObj.date);
                const isSelected =
                selectedDate?.toDateString() === dayObj.date.toDateString();
                const dayEvents = filteredEvents.filter((e) => {
                  const eDate = new Date(e.date);
                  return (
                    eDate.getDate() === dayObj.date.getDate() &&
                    eDate.getMonth() === dayObj.date.getMonth() &&
                    eDate.getFullYear() === dayObj.date.getFullYear());

                });
                return (
                  <div
                    key={i}
                    onClick={() => setSelectedDate(dayObj.date)}
                    className={`min-h-[80px] sm:min-h-[100px] bg-card p-1.5 sm:p-2 transition-colors cursor-pointer hover:bg-muted/30 flex flex-col items-center sm:items-start gap-1
                      ${!dayObj.isCurrentMonth ? 'opacity-40 bg-muted/10' : ''}
                      ${isSelected ? 'ring-2 ring-inset ring-primary bg-primary/5 z-10 relative' : ''}
                    `}>
                    
                    <span
                      className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full shrink-0
                      ${dayIsToday ? 'bg-primary text-white' : 'text-foreground'}
                    `}>
                      
                      {dayObj.date.getDate()}
                    </span>

                    <div className="flex sm:flex-col flex-wrap justify-center sm:justify-start gap-1 w-full mt-1">
                      {dayEvents.slice(0, 3).map((event) =>
                      <div
                        key={event.id}
                        className={`w-2 h-2 sm:w-full sm:h-auto sm:px-1.5 sm:py-0.5 rounded-full sm:rounded text-[10px] font-medium truncate ${getEventColor(event.type)} sm:bg-opacity-20 sm:text-foreground`}
                        title={event.title}>
                        
                          <span className="hidden sm:inline">
                            {event.title}
                          </span>
                        </div>
                      )}
                      {dayEvents.length > 3 &&
                      <div className="text-[10px] text-muted-foreground font-medium hidden sm:block pl-1">
                          +{dayEvents.length - 3} more
                        </div>
                      }
                    </div>
                  </div>);

              })}
            </div>
          </Card>
        </div>

        {/* Right Side: Events Panel */}
        <div className="w-full lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-24">
          <Card className="flex flex-col h-[600px] overflow-hidden border-border/50 shadow-sm">
            {/* Panel Header */}
            <div className="p-4 border-b border-border bg-muted/10 shrink-0">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-lg font-bold text-foreground">
                  {selectedDate.toLocaleDateString('default', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric'
                  })}
                </h3>
                {isToday(selectedDate) &&
                <Badge variant="primary" size="sm">
                    Today
                  </Badge>
                }
              </div>
              <p className="text-sm text-muted-foreground">
                {selectedDayEvents.length}{' '}
                {selectedDayEvents.length === 1 ? 'event' : 'events'} scheduled
              </p>
            </div>

            {/* Events List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/5">
              <AnimatePresence mode="popLayout">
                {selectedDayEvents.length > 0 ?
                selectedDayEvents.map((event) => {
                  const isExpanded = expandedEventId === event.id;
                  return (
                    <motion.div
                      layout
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
                      key={event.id}
                      className={`bg-card border border-border rounded-lg overflow-hidden shadow-sm border-l-4 ${getEventBorderColor(event.type)}`}>
                      
                        <div
                        className="p-3 cursor-pointer hover:bg-muted/30 transition-colors"
                        onClick={() =>
                        setExpandedEventId(isExpanded ? null : event.id)
                        }>
                        
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-semibold text-muted-foreground">
                              {new Date(event.date).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                            </span>
                            <div className="flex items-center gap-2">
                              <Badge
                              variant="outline"
                              className="text-[10px] uppercase tracking-wider py-0 px-1.5 h-4">
                              
                                {event.type}
                              </Badge>
                              {isExpanded ?
                            <ChevronUp className="w-4 h-4 text-muted-foreground" /> :

                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            }
                            </div>
                          </div>

                          <h4 className="font-semibold text-sm text-foreground pr-6">
                            {event.title}
                          </h4>

                          {!isExpanded && event.description &&
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                              {event.description}
                            </p>
                        }
                        </div>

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
                          className="px-3 pb-3 pt-1 border-t border-border/50 bg-muted/10">
                          
                              {event.description ?
                          <p className="text-sm text-foreground whitespace-pre-wrap mb-3">
                                  {event.description}
                                </p> :

                          <p className="text-sm text-muted-foreground italic mb-3">
                                  No description provided.
                                </p>
                          }

                              <div className="flex justify-end">
                                <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEventToDelete(event);
                                setDeleteModalOpen(true);
                              }}
                              icon={<Trash2 className="w-3.5 h-3.5" />}>
                              
                                  Delete
                                </Button>
                              </div>
                            </motion.div>
                        }
                        </AnimatePresence>
                      </motion.div>);

                }) :

                <motion.div
                  initial={{
                    opacity: 0
                  }}
                  animate={{
                    opacity: 1
                  }}
                  className="h-full flex flex-col items-center justify-center text-center py-12">
                  
                    <CalendarIcon className="w-12 h-12 text-muted-foreground/20 mb-3" />
                    <p className="text-muted-foreground font-medium">
                      No events scheduled
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Enjoy your free time!
                    </p>
                  </motion.div>
                }
              </AnimatePresence>
            </div>

            {/* Add Event Footer */}
            <div className="p-4 border-t border-border bg-card shrink-0">
              <Button
                className="w-full"
                icon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  // Pre-fill date with selected date
                  const d = new Date(selectedDate);
                  d.setHours(10, 0, 0, 0);
                  const tzoffset = d.getTimezoneOffset() * 60000;
                  const localISOTime = new Date(d.getTime() - tzoffset).
                  toISOString().
                  slice(0, 16);
                  setNewEvent({
                    ...newEvent,
                    date: localISOTime
                  });
                  setIsModalOpen(true);
                }}>
                
                Add Event
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Add Event Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add New Event"
        description="Schedule an interview, deadline, or reminder.">
        
        <form onSubmit={handleAddEvent} className="space-y-4 py-4">
          <Input
            label="Event Title"
            placeholder="e.g., Technical Interview with Google"
            value={newEvent.title || ''}
            onChange={(e) =>
            setNewEvent({
              ...newEvent,
              title: e.target.value
            })
            }
            required />
          

          <Select
            label="Event Type"
            options={[
            {
              value: EventType.INTERVIEW,
              label: 'Interview'
            },
            {
              value: EventType.DEADLINE,
              label: 'Deadline'
            },
            {
              value: EventType.REMINDER,
              label: 'Reminder'
            },
            {
              value: EventType.TASK,
              label: 'Task'
            }]
            }
            value={newEvent.type}
            onChange={(e) =>
            setNewEvent({
              ...newEvent,
              type: e.target.value as EventType
            })
            } />
          

          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">
              Date & Time
            </label>
            <input
              type="datetime-local"
              value={newEvent.date || ''}
              onChange={(e) =>
              setNewEvent({
                ...newEvent,
                date: e.target.value
              })
              }
              required
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all mb-2" />
            

            {/* Smart Date Input Buttons */}
            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={() => setQuickDate(0)}
                className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">
                
                Today
              </button>
              <button
                type="button"
                onClick={() => setQuickDate(1)}
                className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">
                
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setQuickDate(7)}
                className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">
                
                Next Week
              </button>
              <button
                type="button"
                onClick={() => setQuickDate(14)}
                className="text-xs px-2 py-1 bg-muted hover:bg-muted/80 text-foreground rounded border border-border transition-colors">
                
                In 2 Weeks
              </button>
            </div>
          </div>

          <Textarea
            label="Description (Optional)"
            placeholder="Add meeting links, notes, or preparation details..."
            value={newEvent.description || ''}
            onChange={(e) =>
            setNewEvent({
              ...newEvent,
              description: e.target.value
            })
            }
            rows={3} />
          

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsModalOpen(false)}>
              
              Cancel
            </Button>
            <Button type="submit">Save Event</Button>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setEventToDelete(null);
        }}
        onConfirm={handleDeleteEvent}
        title="Delete Event"
        description={`Are you sure you want to delete "${eventToDelete?.title}"? This action cannot be undone.`} />
      
    </DashboardLayout>);

}