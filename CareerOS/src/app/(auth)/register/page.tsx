"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { Rocket, Mail, Lock, User, Briefcase, CheckCircle2, Eye, EyeOff } from 'lucide-react';
export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [careerField, setCareerField] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [resendError, setResendError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const result = await register(name, email, password, careerField);
      if (result.requiresConfirmation) {
        setEmailSent(true);
        return;
      }
      router.push('/dashboard');
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : 'Could not create the account');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setResendState('sending');
    setResendError(null);
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({ type: 'signup', email });
      if (resendError) throw new Error(resendError.message);
      setResendState('sent');
    } catch (error) {
      setResendError(error instanceof Error ? error.message : 'Could not resend the email');
      setResendState('idle');
    }
  };
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4 py-12">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8 animate-slideUp">
          <div className="p-2 bg-primary rounded-xl text-white shadow-lg shadow-primary/20">
            <Rocket className="w-6 h-6" />
          </div>
          <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            CareerOS
          </span>
        </div>

        <Card className="p-8 animate-fadeIn shadow-xl border-border/50">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-foreground">
              {emailSent ? 'Check your inbox' : 'Create an account'}
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              {emailSent
                ? 'Confirm your email address to activate your account.'
                : 'Start tracking your job search journey today'}
            </p>
          </div>

          {emailSent ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm text-foreground">
                  We sent a confirmation link to <span className="font-medium">{email}</span>.
                </p>
                <p className="text-xs text-muted-foreground">
                  Click the link in the email, then sign in. Check your spam folder if you do not
                  see it.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleResend}
                loading={resendState === 'sending'}
              >
                Resend confirmation email
              </Button>
              {resendState === 'sent' && <p className="text-xs text-success">Email sent again.</p>}
              {resendError && <p className="text-xs text-destructive">{resendError}</p>}
              <Link href="/login" className="text-sm text-primary hover:underline inline-block">
                Back to sign in
              </Link>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-sm font-medium leading-5 text-foreground">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  placeholder="John Doe"
                  required />
                
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium leading-5 text-foreground">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  placeholder="name@example.com"
                  required />
                
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium leading-5 text-foreground">
                Career Field
              </label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={careerField}
                  onChange={(e) => setCareerField(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  placeholder="e.g. Frontend Developer"
                  required />
                
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium leading-5 text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-11 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  placeholder="••••••••"
                  required
                  minLength={8} />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Must be at least 8 characters
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full mt-4" loading={isLoading}>
              Create Account
            </Button>
          </form>
          )}

          {!emailSent && (
            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">
                Already have an account?{' '}
              </span>
              <Link
                href="/login"
                className="text-primary font-medium hover:underline">
                Sign in
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>);

}