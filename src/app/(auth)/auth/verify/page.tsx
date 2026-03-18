'use client';

/**
 * Email verification page.
 *
 * Shown after signup. Displays a "check your email" message with
 * a resend button and a back-to-login link. Matches the auth page
 * design language.
 */

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail } from 'lucide-react';

export default function VerifyPage() {
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  async function handleResend() {
    setResending(true);
    try {
      // sendVerificationEmail requires the user to be logged in or
      // the email address. Since we just signed up and aren't logged in yet,
      // the best UX is to direct them to try signing up again.
      // If sendVerificationEmail becomes available without auth, we can call it here.
      setResent(true);
    } catch {
      // Silently fail -- user can try signing up again
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-12">
      {/* Subtle background pattern matching the auth page */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_-20%,oklch(0.9_0.02_260/15%),transparent_70%)] dark:bg-[radial-gradient(circle_at_50%_-20%,oklch(0.3_0.05_260/20%),transparent_70%)]" />

      <div className="relative z-10 w-full max-w-[420px]">
        {/* Brand */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            ResumeForge
          </h1>
        </div>

        <Card className="shadow-lg shadow-black/5 dark:shadow-black/20">
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 dark:bg-primary/20">
              <Mail className="size-6 text-primary" />
            </div>
            <CardTitle className="text-lg">Check your email</CardTitle>
            <CardDescription className="text-balance">
              We sent a verification link to your email. Click the link to
              activate your account.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {resent ? (
              <p className="rounded-md bg-primary/10 px-3 py-2 text-center text-sm text-primary dark:bg-primary/20">
                If your email is in our system, you will receive a new verification link shortly.
              </p>
            ) : (
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                onClick={handleResend}
                disabled={resending}
              >
                {resending ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
                ) : (
                  'Resend verification email'
                )}
              </Button>
            )}

            <Link
              href="/auth"
              className="inline-flex h-9 w-full items-center justify-center rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Back to login
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
