import React from 'react';
import { Card } from '../ui/Card';
import { listEvents } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { EventType } from '@/lib/types';
import { Calendar, Clock, Video, AlertCircle } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';
import { Skeleton } from '../ui/Skeleton';

export function UpcomingEvents() {
  const { data: events, loading } = useAsyncData(() => listEvents(), []);
  // Only future events, closest first
  const now = Date.now();
  const upcomingEvents = [...(events ?? [])].
  filter((event) => new Date(event.date).getTime() >= now).
  sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).
  slice(0, 4);
  const getEventIcon = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW:
        return <Video className="w-4 h-4 text-primary" />;
      case EventType.DEADLINE:
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      case EventType.REMINDER:
        return <Clock className="w-4 h-4 text-warning" />;
      case EventType.TASK:
        return <Calendar className="w-4 h-4 text-success" />;
    }
  };
  const getEventBg = (type: EventType) => {
    switch (type) {
      case EventType.INTERVIEW:
        return 'bg-primary/10';
      case EventType.DEADLINE:
        return 'bg-destructive/10';
      case EventType.REMINDER:
        return 'bg-warning/10';
      case EventType.TASK:
        return 'bg-success/10';
    }
  };
  return (
    <Card className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold text-foreground">
          Upcoming Events
        </h3>
        <Link href="/calendar" className="text-sm text-primary hover:underline">
          Calendar
        </Link>
      </div>

      <div className="space-y-2 flex-1">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center gap-2 p-2">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-2.5 w-1/3" />
              </div>
            </div>
          ))
        ) : upcomingEvents.length > 0 ?
        upcomingEvents.map((event) => {
          const eventDate = new Date(event.date);
          const isToday =
          new Date().toDateString() === eventDate.toDateString();
          return (
            <div
              key={event.id}
              className="flex items-start gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors group">
              
                <div
                className={`p-1.5 rounded-lg shrink-0 ${getEventBg(event.type)}`}>
                
                  {getEventIcon(event.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                    {event.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isToday ? 'Today' : formatDate(event.date)}
                  </p>
                </div>
              </div>);

        }) :

        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-8">
            <Calendar className="w-8 h-8 mb-2 opacity-20" />
            <p className="text-sm">No upcoming events</p>
          </div>
        }
      </div>
    </Card>);

}