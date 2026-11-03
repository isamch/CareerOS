import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

export interface InputProps extends
  React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: LucideIcon;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, icon: Icon, containerClassName, id, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;

    return (
      <div className={cn('w-full min-w-0 space-y-1.5', containerClassName)}>
        {label &&
          <label htmlFor={inputId} className="block text-sm font-medium leading-5 text-foreground">
            {label}
          </label>
        }
        <div className="relative group">
          {Icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
              <Icon className="h-4 w-4" />
            </div>
          )}
          <input
            id={inputId}
            type={type}
            aria-invalid={error ? true : undefined}
            className={cn(
              'flex h-10 w-full rounded-lg border border-input bg-muted px-3 py-2 text-sm text-foreground shadow-sm transition-all placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 hover:bg-muted/80 disabled:cursor-not-allowed disabled:opacity-50',
              Icon && 'pl-9',
              error && 'border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive',
              className
            )}
            ref={ref}
            {...props}
          />

        </div>
        {error && <p className="text-xs text-destructive font-medium">{error}</p>}
      </div>);

  }
);
Input.displayName = 'Input';
