"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Rocket } from 'lucide-react';
import type { EmailOtpType } from '@supabase/supabase-js';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { createClient } from '@/lib/supabase/client';

const ALLOWED_TYPES: EmailOtpType[] = ['signup', 'invite', 'magiclink', 'email_change', 'recovery'];

export default function AuthConfirmPage() {
  const router = useRouter();
  const [tokenHash, setTokenHash] = useState<string | null>(null);
  const [type, setType] = useState<EmailOtpType>('signup');
  const [next, setNext] = useState('/dashboard');
  const [ready, setReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = params.get('token_hash');
    const rawType = params.get('type') as EmailOtpType | null;
    const rawNext = params.get('next');

    setTokenHash(hash);
    if (rawType && ALLOWED_TYPES.includes(rawType)) setType(rawType);
    if (rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')) setNext(rawNext);
    setReady(true);
  }, []);

  const handleConfirm = async () => {
    if (!tokenHash) return;
    setIsLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });
      if (verifyError) throw new Error(verifyError.message);
      setSuccess(true);
      window.setTimeout(() => router.replace(next), 800);
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : 'Could not confirm the email');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="p-2 bg-primary rounded-xl text-white shadow-lg shadow-primary/20">
            <Rocket className="w-6 h-6" />
          </div>
          <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            CareerOS
          </span>
        </div>

        <Card className="p-8 text-center">
          {!ready ? (
            <p className="text-sm text-muted-foreground">Verifying your link...</p>
          ) : success ? (
            <div className="space-y-4">
              <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
              <h1 className="text-xl font-bold text-foreground">Email confirmed</h1>
              <p className="text-sm text-muted-foreground">Taking you to your dashboard...</p>
            </div>
          ) : !tokenHash ? (
            <div className="space-y-4">
              <h1 className="text-xl font-bold text-foreground">Invalid link</h1>
              <p className="text-sm text-muted-foreground">
                This confirmation link is missing or has expired.
              </p>
              <Link href="/login" className="text-sm text-primary hover:underline inline-block">
                Back to sign in
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-foreground">Confirm your email</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Click the button below to verify this email address and activate your account.
                </p>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button className="w-full" onClick={handleConfirm} loading={isLoading}>
                Confirm email
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
