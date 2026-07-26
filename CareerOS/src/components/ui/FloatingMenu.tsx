"use client";
import React, { useLayoutEffect, useRef, useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '@/contexts/ThemeContext';

interface FloatingMenuProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
  width?: number;
  align?: 'left' | 'right';
  className?: string;
}

export function FloatingMenu({ open, onClose, triggerRef, children, width, align = 'left', className = '' }: FloatingMenuProps) {
  const { isDark } = useTheme();
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; menuWidth: number } | null>(null);

  const calcPos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const menuWidth = width || rect.width;
    const gap = 4;

    // Try below first
    let top = rect.bottom + gap;
    let left = align === 'right' ? rect.right - menuWidth : rect.left;

    // Measure actual rendered height (may be 0 on first pass)
    const menuH = menuRef.current?.offsetHeight || 0;

    // If we have a measured height and it overflows bottom, flip up
    if (menuH > 0 && top + menuH > window.innerHeight - 8) {
      top = rect.top - gap - menuH;
    }

    // If flipping up also overflows top, just clamp to top
    if (top < 8) {
      top = 8;
    }

    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }
    if (left < 8) left = 8;

    return { top, left, menuWidth };
  }, [triggerRef, width, align]);

  // Initial position on open
  useLayoutEffect(() => {
    if (open) {
      const p = calcPos();
      if (p) setPos(p);
    } else {
      setPos(null);
    }
  }, [open, calcPos]);

  // Re-measure after paint and correct if needed
  useLayoutEffect(() => {
    if (!open || !pos) return;
    const menuH = menuRef.current?.offsetHeight || 0;
    if (menuH <= 0) return;

    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 4;

    // Check if it overflows bottom
    const belowTop = rect.bottom + gap;
    const aboveTop = rect.top - gap - menuH;

    let newTop = pos.top;

    // If currently positioned below and overflows, flip up
    if (Math.abs(pos.top - belowTop) < 1 && belowTop + menuH > window.innerHeight - 8) {
      newTop = aboveTop;
    }
    // If currently positioned above and overflows top, clamp
    if (newTop < 8) {
      newTop = 8;
    }
    // If it still overflows bottom after all, clamp to max
    if (newTop + menuH > window.innerHeight - 8) {
      newTop = Math.max(8, window.innerHeight - menuH - 8);
    }

    if (newTop !== pos.top) {
      setPos({ ...pos, top: newTop });
    }
  }, [open, pos, triggerRef, width]);

  // Reposition on scroll/resize
  useLayoutEffect(() => {
    if (!open) return;
    const onScroll = () => {
      const p = calcPos();
      if (p) setPos(p);
    };
    const onResize = () => {
      const p = calcPos();
      if (p) setPos(p);
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, calcPos]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (menuRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open, onClose, triggerRef]);

  if (!open || !pos) return null;

  const menu = (
    <div
      ref={menuRef}
      data-dropdown
      onClick={(e) => e.stopPropagation()}
      className={`fixed rounded-lg border border-border shadow-xl z-[300] py-1 max-h-[calc(100vh-16px)] overflow-y-auto ${className}`}
      style={{
        top: pos.top,
        left: pos.left,
        width: pos.menuWidth,
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        boxShadow: isDark
          ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)'
          : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
      }}
    >
      {children}
    </div>
  );

  return createPortal(menu, document.body);
}
