import { Suspense } from 'react';
import { AuthPageClient } from './auth-page-client';

/**
 * Auth page server wrapper.
 *
 * Wraps the client component in Suspense to satisfy Next.js static generation
 * requirements for useSearchParams().
 */
export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-background">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
        </div>
      }
    >
      <AuthPageClient />
    </Suspense>
  );
}
