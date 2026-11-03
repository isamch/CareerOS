"use client";

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckSquare, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BulkActionBarProps {
  count: number;
  onClear: () => void;
  children: React.ReactNode;
}

export function BulkActionBar({ count, onClear, children }: BulkActionBarProps) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
          className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-border bg-card/95 px-2.5 py-2 shadow-2xl shadow-foreground/10 backdrop-blur-xl sm:bottom-6 sm:gap-2.5 sm:px-3 sm:py-2.5"
        >
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary/10 px-2.5 py-1.5 text-primary">
            <CheckSquare className="h-3.5 w-3.5" />
            <span className="text-xs font-bold tabular-nums">{count}</span>
            <span className="hidden text-xs font-medium sm:inline">selected</span>
          </span>

          <div className="h-6 w-px shrink-0 bg-border" />

          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">{children}</div>

          <div className="h-6 w-px shrink-0 bg-border" />

          <button
            type="button"
            onClick={onClear}
            aria-label="Clear selection"
            title="Clear selection"
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface BulkMenuItem {
  label: string;
  value: string;
  icon?: React.ReactNode;
  destructive?: boolean;
}

interface BulkMenuProps {
  label: string;
  items: BulkMenuItem[];
  onSelect: (value: string) => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  align?: 'left' | 'right';
}

export function BulkMenu({
  label,
  items,
  onSelect,
  icon,
  disabled = false,
  align = 'left',
}: BulkMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-primary/10 disabled:pointer-events-none disabled:opacity-50"
      >
        {icon}
        {label}
        <ChevronDown
          className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute bottom-full z-50 mb-2 w-48 rounded-xl border border-border bg-card p-1 shadow-xl',
              align === 'right' ? 'right-0' : 'left-0'
            )}
          >
            {items.map((item) => (
              <button
                key={item.value}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSelect(item.value);
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors',
                  item.destructive
                    ? 'text-destructive hover:bg-destructive/10'
                    : 'text-foreground hover:bg-primary/10'
                )}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
