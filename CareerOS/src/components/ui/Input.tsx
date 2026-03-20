import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { BoxIcon } from 'lucide-react';
export interface InputProps extends
  React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: BoxIcon;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, icon: Icon, ...props }, ref) => {
    return (
      <div className="w-full">
        {label &&
        <label className="block text-sm font-medium text-foreground mb-1.5">
            {label}
          </label>
        }
        <div className="relative">
          {Icon &&
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
              <Icon className="h-4 w-4" />
            </div>
          }
          <input
            type={type}
            className={cn(
              'flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
              Icon && 'pl-10',
              error && 'border-destructive focus-visible:ring-destructive',
              className
            )}
            ref={ref}
            {...props} />
          
        </div>
        {error && <p className="mt-1.5 text-sm text-destructive">{error}</p>}
      </div>);

  }
);
Input.displayName = 'Input';