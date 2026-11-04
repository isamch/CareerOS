"use client";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function RootPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const hasAuthParams =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=');

    // Supabase email links land here with a session in the URL hash. Give the
    // auth provider time to process it before deciding to go to /login.
    if (hasAuthParams && !isAuthenticated) {
      const timer = window.setTimeout(() => router.replace('/login'), 8000);
      return () => window.clearTimeout(timer);
    }

    router.replace(isAuthenticated ? '/dashboard' : '/login');
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );
}