import React from 'react';
import { cn } from '@/lib/utils';
interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?:
  'default' |
  'primary' |
  'success' |
  'warning' |
  'destructive' |
  'outline';
  size?: 'sm' | 'md';
}
export function Badge({
  className,
  variant = 'default',
  size = 'sm',
  children,
  ...props
}: BadgeProps) {
  const baseStyles =
  'inline-flex items-center rounded-full font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';
  const variants = {
    default: 'bg-muted text-muted-foreground',
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning-foreground',
    destructive: 'bg-destructive/10 text-destructive',
    outline: 'text-foreground border border-border'
  };
  const sizes = {
    sm: 'px-1.5 py-0 text-[8.5px] h-3.5',
    md: 'px-2 py-0.5 text-[10px] h-4.5'
  };
  return (
    <div
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}>
      
      {children}
    </div>);

}