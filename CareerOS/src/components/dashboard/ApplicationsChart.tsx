import React, { useMemo, useState } from 'react';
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
  const [range, setRange] = useState<'30d' | '3m' | '1y'>('30d');
  const chartData = useMemo(() => {
    const applicationsList = applications ?? [];
    const now = new Date();
    const data: { label: string; applications: number }[] = [];

    if (range === '30d') {
      for (let i = 29; i >= 0; i--) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
        const count = applicationsList.filter((app) => {
          const time = new Date(app.applied_at).getTime();
          return time >= day.getTime() && time < next.getTime();
        }).length;
        data.push({
          label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          applications: count,
        });
      }
      return data;
    }

    if (range === '3m') {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dayOfWeek = (today.getDay() + 6) % 7;
      const thisWeekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dayOfWeek);
      for (let i = 12; i >= 0; i--) {
        const start = new Date(thisWeekStart.getFullYear(), thisWeekStart.getMonth(), thisWeekStart.getDate() - i * 7);
        const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
        const count = applicationsList.filter((app) => {
          const time = new Date(app.applied_at).getTime();
          return time >= start.getTime() && time < end.getTime();
        }).length;
        data.push({
          label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          applications: count,
        });
      }
      return data;
    }

    for (let i = 11; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const count = applicationsList.filter((app) => {
        const time = new Date(app.applied_at).getTime();
        return time >= start.getTime() && time < end.getTime();
      }).length;
      data.push({
        label: start.toLocaleDateString('en-US', { month: 'short' }),
        applications: count,
      });
    }
    return data;
  }, [applications, range]);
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
            {loading
              ? 'Loading…'
              : range === '30d'
                ? 'Last 30 days'
                : range === '3m'
                  ? 'Last 3 months'
                  : 'Last 12 months'}
          </p>
        </div>
        <select
          value={range}
          onChange={(event) => setRange(event.target.value as '30d' | '3m' | '1y')}
          aria-label="Chart date range"
          className="text-sm rounded-md px-3 py-1.5 text-foreground focus:ring-1 focus:ring-primary outline-none"
          style={{ backgroundColor: isDark ? '#1e293b' : '#f1f5f9', color: isDark ? '#f8fafc' : '#0f172a', border: isDark ? '1px solid #334155' : '1px solid #e2e8f0' }}
        >
          <option value="30d" style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a' }}>Last 30 days</option>
          <option value="3m" style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a' }}>Last 3 months</option>
          <option value="1y" style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a' }}>Last 12 months</option>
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
              dataKey="label"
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