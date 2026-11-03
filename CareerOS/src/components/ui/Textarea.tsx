import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends
  React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, rows = 4, containerClassName, id, ...props }, ref) => {
    const autoId = useId();
    const textareaId = id ?? autoId;

    return (
      <div className={cn('w-full min-w-0 space-y-1.5', containerClassName)}>
        {label &&
          <label htmlFor={textareaId} className="block text-sm font-medium leading-5 text-foreground">
            {label}
          </label>
        }
        <textarea
          id={textareaId}
          aria-invalid={error ? true : undefined}
          className={cn(
            'flex min-h-[100px] w-full rounded-lg border border-input bg-muted px-3 py-2.5 text-sm text-foreground shadow-sm transition-all placeholder:text-muted-foreground/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 hover:bg-muted/80 disabled:cursor-not-allowed disabled:opacity-50 resize-y',
            error && 'border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive',
            className
          )}
          rows={rows}
          ref={ref}
          {...props} />

        {error && <p className="text-xs text-destructive font-medium">{error}</p>}
      </div>);

  }
);
Textarea.displayName = 'Textarea';
