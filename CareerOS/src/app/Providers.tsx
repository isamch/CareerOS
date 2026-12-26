"use client";

import React from 'react';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';

export function Providers({
  children,
  blockUntilReady = true,
}: {
  children: React.ReactNode;
  blockUntilReady?: boolean;
}) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider blockUntilReady={blockUntilReady}>
          {children}
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
