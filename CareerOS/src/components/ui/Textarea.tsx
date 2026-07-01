import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
export interface TextareaProps extends
  React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, rows = 4, ...props }, ref) => {
    return (
      <div className="w-full">
        {label &&
          <label className="block text-sm font-medium text-foreground mb-1.5">
            {label}
          </label>
        }
        <textarea
          className={cn(
            'flex min-h-[100px] w-full rounded-lg border border-input bg-muted/5 px-3 py-2.5 text-sm text-foreground shadow-sm transition-all placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 hover:bg-muted/10 disabled:cursor-not-allowed disabled:opacity-50 resize-y',
            error && 'border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive',
            className
          )}
          rows={rows}
          ref={ref}
          {...props} />

        {error && <p className="mt-1.5 text-xs text-destructive font-medium">{error}</p>}
      </div>);

  }
);
Textarea.displayName = 'Textarea';
