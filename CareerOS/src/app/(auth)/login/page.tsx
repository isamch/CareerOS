"use client";
import React, { useState } from 'react';
import Link from 'next/link';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { Rocket, Mail, Lock } from 'lucide-react';
export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('isamchajia@gmail.com');
  const [password, setPassword] = useState('@#isamchajia2003');
  const [isLoading, setIsLoading] = useState(false);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate network request
    setTimeout(() => {
      login(email);
      setIsLoading(false);
    }, 800);
  };
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4">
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
            <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Enter your credentials to access your account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1">
              <label className="text-sm font-medium text-foreground">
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
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Password
                </label>
                <a href="#" className="text-xs text-primary hover:underline">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  placeholder="••••••••"
                  required />

              </div>
            </div>

            <Button type="submit" className="w-full mt-2" loading={isLoading}>
              Sign In
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">
              Don&apos;t have an account?{' '}
            </span>
            <Link
              href="/register"
              className="text-primary font-medium hover:underline">

              Sign up
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-xs text-muted-foreground mb-3">Demo Accounts</p>
            <div className="flex gap-2 justify-center">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setEmail('isamchajia@gmail.com');
                  setPassword('@#isamchajia2003');
                }}>

                Admin
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setEmail('sarah.j@example.com');
                  setPassword('password123');
                }}>

                User
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>);

}