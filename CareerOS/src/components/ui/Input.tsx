import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
export interface InputProps extends
  React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: LucideIcon;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, icon: Icon, ...props }, ref) => {
    return (
      <div className="w-full">
        {label &&
          <label className="block text-xs font-medium text-foreground mb-1">
            {label}
          </label>
        }
        <div className="relative group">
          {Icon && (
            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
              <Icon className="h-3 w-3" />
            </div>
          )}
          <input
            type={type}
            className={cn(
              'flex h-7.5 w-full rounded-lg border border-input bg-muted/5 px-2 py-1 text-[11px] text-foreground shadow-sm transition-all placeholder:text-muted-foreground/60 placeholder:font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 hover:bg-muted/10 disabled:cursor-not-allowed disabled:opacity-50',
              Icon && 'pl-7.5',
              error && 'border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive',
              className
            )}
            ref={ref}
            {...props} />
          
        </div>
        {error && <p className="mt-1 text-[11px] text-destructive font-medium">{error}</p>}
      </div>);

  }
);
Input.displayName = 'Input';