"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, EyeOff, Lock, Rocket, XCircle } from 'lucide-react';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createClient } from '@/lib/supabase/client';
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/config';

function getPasswordStrength(password: string) {
  if (!password) return null;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak', color: 'text-destructive', bar: 'w-1/4 bg-destructive' };
  if (score === 2) return { label: 'Fair', color: 'text-warning', bar: 'w-2/4 bg-warning' };
  if (score === 3) return { label: 'Good', color: 'text-primary', bar: 'w-3/4 bg-primary' };
  return { label: 'Strong', color: 'text-success', bar: 'w-full bg-success' };
}

function PasswordField({
  label,
  value,
  onChange,
  visible,
  onToggle,
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  placeholder: string;
  autoComplete: string;
}) {
  return (
    <div className="relative">
      <Input
        label={label}
        type={visible ? 'text' : 'password'}
        icon={Lock}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="pr-11"
        required
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-1.5 top-[26px] flex h-10 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [canReset, setCanReset] = useState(false);
  const [tokenHash, setTokenHash] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.search).get('token_hash');
    if (hash) {
      setTokenHash(hash);
      setCanReset(true);
      setReady(true);
      return;
    }

    let settled = false;
    const supabase = createClient();
    const finish = () => {
      if (!settled) {
        settled = true;
        setReady(true);
      }
    };
    const timer = window.setTimeout(() => {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) setCanReset(true);
        finish();
      });
    }, 1500);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setCanReset(true);
        window.clearTimeout(timer);
        finish();
      }
    });
    return () => {
      window.clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('The password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The passwords do not match.');
      return;
    }
    setIsLoading(true);
    try {
      if (tokenHash) {
        const recoveryClient = createSupabaseClient(
          getSupabaseUrl(),
          getSupabasePublishableKey(),
          {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
          }
        );
        const { error: verifyError } = await recoveryClient.auth.verifyOtp({
          type: 'recovery',
          token_hash: tokenHash,
        });
        if (verifyError) throw new Error('This reset link is invalid or has expired.');
        const { error: updateError } = await recoveryClient.auth.updateUser({ password });
        if (updateError) throw new Error(updateError.message);
      } else {
        const supabase = createClient();
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw new Error(updateError.message);
      }

      try {
        await createClient().auth.signOut();
      } catch {
        // The recovery session is memory-only; nothing to clear.
      }
      router.replace('/login?reset=success');
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update the password');
    } finally {
      setIsLoading(false);
    }
  };

  const strength = getPasswordStrength(password);
  const passwordsMatch = confirm.length > 0 && password === confirm;
  const canSubmit = password.length >= 8 && passwordsMatch;
  const rules = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    {
      label: 'Upper and lowercase letters',
      ok: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    {
      label: 'A number or symbol',
      ok: /\d/.test(password) || /[^A-Za-z0-9]/.test(password),
    },
  ];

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

        <Card className="p-8">
          {!ready ? (
            <p className="text-sm text-muted-foreground text-center">Verifying your link...</p>
          ) : !canReset ? (
            <div className="text-center space-y-4">
              <h1 className="text-xl font-bold text-foreground">Link expired</h1>
              <p className="text-sm text-muted-foreground">
                This password reset link is invalid or has expired.
              </p>
              <Link
                href="/forgot-password"
                className="text-sm text-primary hover:underline inline-block"
              >
                Request a new link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-foreground">Choose a new password</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Make it strong and different from your previous password. Your current password
                  stays active until you save the new one.
                </p>
              </div>

              <div className="space-y-3">
                <PasswordField
                  label="New password"
                  value={password}
                  onChange={setPassword}
                  visible={showPassword}
                  onToggle={() => setShowPassword((current) => !current)}
                  placeholder="Enter a new password"
                  autoComplete="new-password"
                />

                {strength && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Password strength</span>
                      <span className={strength.color}>{strength.label}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${strength.bar}`}
                      />
                    </div>
                  </div>
                )}

                <ul className="space-y-1.5">
                  {rules.map((rule) => (
                    <li
                      key={rule.label}
                      className={`flex items-center gap-2 text-xs ${
                        rule.ok ? 'text-success' : 'text-muted-foreground'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {rule.label}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <PasswordField
                  label="Confirm new password"
                  value={confirm}
                  onChange={setConfirm}
                  visible={showConfirm}
                  onToggle={() => setShowConfirm((current) => !current)}
                  placeholder="Repeat the new password"
                  autoComplete="new-password"
                />

                {confirm.length > 0 && (
                  <p
                    className={`flex items-center gap-2 text-xs ${
                      passwordsMatch ? 'text-success' : 'text-destructive'
                    }`}
                  >
                    {passwordsMatch ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                  </p>
                )}
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button type="submit" className="w-full" loading={isLoading} disabled={!canSubmit}>
                Update password
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
