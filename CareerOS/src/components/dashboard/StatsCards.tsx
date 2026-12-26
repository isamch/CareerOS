import React from 'react';
import { Card } from '../ui/Card';
import { Briefcase, Calendar, CheckCircle, TrendingUp } from 'lucide-react';
import { listApplications } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { ApplicationStatus } from '@/lib/types';
import { Skeleton } from '../ui/Skeleton';
export function StatsCards() {
  const { data: applications, loading } = useAsyncData(() => listApplications(), []);
  const applicationsList = applications ?? [];
  const totalApps = applicationsList.length;
  const interviews = applicationsList.filter(
    (app) => app.status === ApplicationStatus.INTERVIEW
  ).length;
  const offers = applicationsList.filter(
    (app) =>
    app.status === ApplicationStatus.OFFER ||
    app.status === ApplicationStatus.ACCEPTED
  ).length;
  // Calculate success rate (offers / total apps)
  const successRate = totalApps > 0 ? Math.round(offers / totalApps * 100) : 0;
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentApps = applicationsList.filter(
    (app) => new Date(app.applied_at).getTime() >= thirtyDaysAgo
  ).length;
  const stats = [
  {
    title: 'Total Applications',
    value: loading ? '…' : totalApps.toString(),
    icon: Briefcase,
    trend: loading ? ' ' : `${recentApps} in last 30 days`,
    color: 'text-primary',
    bgColor: 'bg-primary/10'
  },
  {
    title: 'Interviews',
    value: loading ? '…' : interviews.toString(),
    icon: Calendar,
    trend: loading ? ' ' : `${interviews} active`,
    color: 'text-warning',
    bgColor: 'bg-warning/10'
  },
  {
    title: 'Offers',
    value: loading ? '…' : offers.toString(),
    icon: CheckCircle,
    trend: loading ? ' ' : `${offers} total`,
    color: 'text-success',
    bgColor: 'bg-success/10'
  },
  {
    title: 'Success Rate',
    value: loading ? '…' : `${successRate}%`,
    icon: TrendingUp,
    trend: loading ? ' ' : `${offers} of ${totalApps} applications`,
    color: 'text-accent',
    bgColor: 'bg-accent/10'
  }];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, index) =>
      <Card key={index} padding="md" hover className="flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </h3>
            <div className={`p-1.5 rounded-lg ${stat.bgColor} ${stat.color}`}>
              <stat.icon className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            {loading ? (
              <Skeleton className="h-7 w-12" />
            ) : (
              <span className="text-2xl font-bold text-foreground">
                {stat.value}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center text-xs">
            <span className="text-muted-foreground">{stat.trend}</span>
          </div>
        </Card>
      )}
    </div>);

}