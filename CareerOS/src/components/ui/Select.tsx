import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, LucideIcon } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends
  React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  icon?: LucideIcon;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, icon: Icon, ...props }, ref) => {
    return (
      <div className="w-full space-y-1">
        {label &&
          <label className="text-xs font-medium text-foreground">
            {label}
          </label>
        }
        <div className="relative group">
          {Icon && (
            <Icon className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-all pointer-events-none z-10" />
          )}
          <select
            className={cn(
              'flex h-7.5 w-full appearance-none rounded-lg border border-input bg-muted/5 px-2 py-1 text-[10.5px] text-foreground shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 hover:bg-muted/10 disabled:cursor-not-allowed disabled:opacity-50',
              Icon && 'pl-8',
              error && 'border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive',
              className
            )}
            ref={ref}
            {...props}>
            
            {placeholder &&
              <option value="" disabled>
                {placeholder}
              </option>
            }
            {options.map((option) => (
              <option 
                key={option.value} 
                value={option.value} 
                disabled={option.disabled}
                className="bg-card text-foreground"
              >
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center px-1.5 pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
            <ChevronDown className="h-3 w-3" />
          </div>
        </div>
        {error && <p className="text-[11px] text-destructive font-medium mt-1">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';