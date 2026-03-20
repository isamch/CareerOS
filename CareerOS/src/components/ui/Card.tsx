import React from 'react';
import { cn } from '@/lib/utils';
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}
export function Card({
  className,
  padding = 'md',
  hover = false,
  children,
  ...props
}: CardProps) {
  const paddings = {
    none: '',
    sm: 'p-1.5',
    md: 'p-2.5',
    lg: 'p-4'
  };
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card text-card-foreground shadow-sm',
        hover &&
        'transition-all duration-200 hover:shadow-md hover:border-primary/30',
        paddings[padding],
        className
      )}
      {...props}>
      
      {children}
    </div>);

}