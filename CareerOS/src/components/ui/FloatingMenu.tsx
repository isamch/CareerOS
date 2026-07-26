"use client";
import React, { useLayoutEffect, useRef, useState, useCallback } from 'react';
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

export function FloatingMenu({ open, onClose, triggerRef, children, width = 200, align = 'left', className = '' }: FloatingMenuProps) {
  const { isDark } = useTheme();
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const calcPos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const gap = 4;
    let top = rect.bottom + gap;
    let left = align === 'right' ? rect.right - width : rect.left;

    const menuH = menuRef.current?.offsetHeight || 200;
    if (top + menuH > window.innerHeight - 8) {
      top = rect.top - gap - menuH;
    }
    if (left + width > window.innerWidth - 8) {
      left = window.innerWidth - width - 8;
    }
    if (left < 8) left = 8;

    return { top, left };
  }, [triggerRef, width, align]);

  useLayoutEffect(() => {
    if (open) {
      const p = calcPos();
      if (p) setPos(p);
    } else {
      setPos(null);
    }
  }, [open, calcPos]);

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

  if (!open || !pos) return null;

  const menu = (
    <div
      ref={menuRef}
      data-dropdown
      onClick={(e) => e.stopPropagation()}
      className={`fixed rounded-lg border border-border shadow-xl z-[300] py-1 ${className}`}
      style={{
        top: pos.top,
        left: pos.left,
        width,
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
