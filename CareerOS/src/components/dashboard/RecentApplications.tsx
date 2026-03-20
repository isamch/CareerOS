import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { mockApplications } from '@/lib/mockData';
import { formatRelativeDate, getStatusColor } from '@/lib/utils';
import { Building2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function RecentApplications() {
  // Get 5 most recent applications
  const recentApps = [...mockApplications].
  sort(
    (a, b) =>
    new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
  ).
  slice(0, 5);
  return (
    <Card className="col-span-1 lg:col-span-2">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">
          Recent Applications
        </h3>
        <Link
          href="/applications"
          className="text-sm text-primary hover:underline flex items-center gap-1">
          
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
            <tr>
              <th className="px-4 py-3 rounded-tl-lg">Company & Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Applied</th>
              <th className="px-4 py-3 rounded-tr-lg text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {recentApps.map((app) =>
            <tr
              key={app.id}
              className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
              
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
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
                <td className="px-4 py-3">
                  <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(app.status)}`}>
                  
                    {app.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatRelativeDate(app.applied_at)}
                </td>
                <td className="px-4 py-3 text-right">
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
    </Card>);

}