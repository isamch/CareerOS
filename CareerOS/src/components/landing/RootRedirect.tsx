'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export function RootRedirect() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const hasAuthParams =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=');

    if (hasAuthParams && !isAuthenticated) {
      const timer = window.setTimeout(() => router.replace('/login'), 8000);
      return () => window.clearTimeout(timer);
    }

    if (isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) return null;

  const hasAuthParams =
    typeof window !== 'undefined' &&
    (window.location.hash.includes('access_token=') ||
      window.location.search.includes('code='));

  if (isAuthenticated || hasAuthParams) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  return null;
}
