import React, { useMemo } from 'react';
import { Card } from '../ui/Card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer } from
'recharts';
import { listApplications } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { useTheme } from '@/contexts/ThemeContext';
import { Skeleton } from '../ui/Skeleton';
export function ApplicationsChart() {
  const { isDark } = useTheme();
  const { data: applications, loading } = useAsyncData(() => listApplications(), []);
  const chartData = useMemo(() => {
    const applicationsList = applications ?? [];
    const data = [];
    const now = new Date();
    // Generate last 30 days
    for (let i = 30; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      // Count applications for this day
      const count = applicationsList.filter((app) =>
      app.applied_at.startsWith(dateStr)
      ).length;
      data.push({
        date: date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric'
        }),
        applications: count
      });
    }
    return data;
  }, [applications]);
  const primaryColor = isDark ? '#818cf8' : '#6c63ff';
  const gridColor = isDark ? '#1e293b' : '#f1f5f9';
  const textColor = isDark ? '#94a3b8' : '#64748b';
  return (
    <Card className="col-span-1 lg:col-span-2 flex flex-col h-[300px]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Application Activity
          </h3>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading…' : 'Last 30 days'}
          </p>
        </div>
        <select
          className="text-sm rounded-md px-3 py-1.5 text-foreground focus:ring-1 focus:ring-primary outline-none"
          style={{ backgroundColor: isDark ? '#1e293b' : '#f1f5f9', color: isDark ? '#f8fafc' : '#0f172a', border: isDark ? '1px solid #334155' : '1px solid #e2e8f0' }}
        >
          <option style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a' }}>Last 30 days</option>
          <option style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a' }}>Last 3 months</option>
          <option style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a' }}>This year</option>
        </select>
      </div>

      <div className="flex-1 w-full min-h-0">
        {loading ? (
          <Skeleton className="h-full w-full" />
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{
              top: 10,
              right: 10,
              left: -20,
              bottom: 0
            }}>
            
            <defs>
              <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={primaryColor} stopOpacity={0.3} />
                <stop offset="95%" stopColor={primaryColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={gridColor} />
            
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{
                fill: textColor,
                fontSize: 12
              }}
              dy={10}
              minTickGap={30} />
            
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{
                fill: textColor,
                fontSize: 12
              }}
              allowDecimals={false} />
            
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                borderColor: isDark ? '#1e293b' : '#e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                color: isDark ? '#f8fafc' : '#0f172a'
              }}
              itemStyle={{
                color: primaryColor
              }} />
            
            <Area
              type="monotone"
              dataKey="applications"
              stroke={primaryColor}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorApps)"
              activeDot={{
                r: 6,
                strokeWidth: 0
              }} />
            
          </AreaChart>
        </ResponsiveContainer>
        )}
      </div>
    </Card>);

}