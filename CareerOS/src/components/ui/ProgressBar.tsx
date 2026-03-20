import React from 'react';
import { cn } from '@/lib/utils';
interface ProgressBarProps {
  value: number;
  color?: 'primary' | 'success' | 'warning' | 'accent';
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}
export function ProgressBar({
  value,
  color = 'primary',
  size = 'md',
  showLabel = false,
  className
}: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));
  const colors = {
    primary: 'bg-primary',
    success: 'bg-success',
    warning: 'bg-warning',
    accent: 'bg-accent'
  };
  const sizes = {
    sm: 'h-1.5',
    md: 'h-2.5'
  };
  return (
    <div className={cn('w-full', className)}>
      {showLabel &&
      <div className="flex justify-between text-xs font-medium mb-1.5 text-muted-foreground">
          <span>Progress</span>
          <span>{Math.round(clampedValue)}%</span>
        </div>
      }
      <div
        className={cn(
          'w-full bg-muted rounded-full overflow-hidden',
          sizes[size]
        )}>
        
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500 ease-out',
            colors[color]
          )}
          style={{
            width: `${clampedValue}%`
          }} />
        
      </div>
    </div>);

}