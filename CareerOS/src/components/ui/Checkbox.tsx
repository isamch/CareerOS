"use client";

import React from 'react';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  disabled = false,
  className,
  size = 'md',
}: CheckboxProps) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]',
        active
          ? 'border-primary bg-primary text-white'
          : 'border-input bg-background hover:border-primary/50',
        className
      )}
    >
      {indeterminate ? (
        <Minus className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      ) : checked ? (
        <Check className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      ) : null}
    </button>
  );
}
