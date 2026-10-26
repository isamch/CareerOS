import React from 'react';
import { Card } from '../ui/Card';
import { listApplications } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { formatRelativeDate, getStatusColor } from '@/lib/utils';
import { Building2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '../ui/Skeleton';

export function RecentApplications() {
  const { data: applications, loading } = useAsyncData(() => listApplications(), []);
  // Get 5 most recent applications
  const recentApps = [...(applications ?? [])].
  sort(
    (a, b) =>
    new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
  ).
  slice(0, 5);
  return (
    <Card className="col-span-1 lg:col-span-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold text-foreground">
          Recent Applications
        </h3>
        <Link
          href="/applications"
          className="text-sm text-primary hover:underline flex items-center gap-1">
          
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-7 w-7 rounded-md" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-2.5 w-1/4" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-[10px] text-muted-foreground uppercase bg-muted/30">
            <tr>
              <th className="px-3 py-2 rounded-tl-lg">Company & Role</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Applied</th>
              <th className="px-3 py-2 rounded-tr-lg text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {recentApps.map((app) =>
            <tr
              key={app.id}
              className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
              
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-muted flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {app.position}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {app.company?.name}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2">
                  <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${getStatusColor(app.status)}`}>
                  
                    {app.status}
                  </span>
                </td>
                <td className="px-3 py-2 text-muted-foreground text-xs">
                  {formatRelativeDate(app.applied_at)}
                </td>
                <td className="px-3 py-2 text-right">
                  <Link
                  href={`/applications/${app.id}`}
                  className="text-primary hover:underline font-medium text-xs">
                  
                    Details
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      )}
    </Card>);

}