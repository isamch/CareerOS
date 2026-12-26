import React from 'react';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { listGoals } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { GoalStatus } from '@/lib/types';
import { Target, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '../ui/Skeleton';

export function GoalsProgress() {
  const { data: goals, loading } = useAsyncData(() => listGoals(), []);
  const activeGoals = (goals ?? []).
  filter((g) => g.status === GoalStatus.ACTIVE).
  slice(0, 3);
  return (
    <Card className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary/10 text-primary rounded-lg">
            <Target className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            Active Goals
          </h3>
        </div>
        <Link
          href="/goals"
          className="text-sm text-primary hover:underline flex items-center gap-1">
          
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="space-y-3 flex-1">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-2.5 w-10" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          ))
        ) : activeGoals.length > 0 ?
        activeGoals.map((goal) => {
          const progress =
            goal.target_value > 0
              ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
              : 0;
          // Determine color based on progress
          let color: 'primary' | 'success' | 'warning' | 'accent' = 'primary';
          if (progress >= 100) color = 'success';else
          if (progress > 75) color = 'primary';else
          if (progress > 25) color = 'warning';else
          color = 'accent';
          return (
            <div key={goal.id} className="space-y-2">
                <div className="flex justify-between items-end">
                  <span className="text-sm font-medium text-foreground">
                    {goal.title}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {goal.current_value} / {goal.target_value}
                  </span>
                </div>
                <ProgressBar value={progress} color={color} size="sm" />
              </div>);

        }) :

        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-8">
            <Target className="w-8 h-8 mb-2 opacity-20" />
            <p className="text-sm">No active goals</p>
            <Link
            href="/goals"
            className="text-xs text-primary mt-1 hover:underline">
            
              Set a new goal
            </Link>
          </div>
        }
      </div>
    </Card>);

}