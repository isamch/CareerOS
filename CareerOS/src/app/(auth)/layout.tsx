"use client";
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Providers } from '@/app/Providers';

function AuthLayoutInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isPasswordRecovery = pathname === '/reset-password';

  useEffect(() => {
    if (isAuthenticated && !isPasswordRecovery) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isPasswordRecovery, router]);

  if (isAuthenticated && !isPasswordRecovery) return null;

  return <>{children}</>;
}

export default function AuthLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <AuthLayoutInner>{children}</AuthLayoutInner>
    </Providers>
  );
}
