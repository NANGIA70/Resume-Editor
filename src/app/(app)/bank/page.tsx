'use client';

/**
 * /bank route - Experience Bank management page.
 * Provides full CRUD for the user's professional inventory,
 * plus a Duplicates tab for reviewing and merging near-duplicates.
 *
 * Wrapped in Suspense because BankPage uses useSearchParams.
 */

import { Suspense } from 'react';
import { BankPage } from '@/components/bank/bank-page';

function BankPageLoading() {
  return (
    <div className="flex justify-center py-12">
      <span className="text-sm text-muted-foreground">Loading...</span>
    </div>
  );
}

export default function BankRoute() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="flex items-center gap-3 px-4 py-3">
          <h1 className="text-xl font-bold text-foreground">Experience Bank</h1>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <Suspense fallback={<BankPageLoading />}>
          <BankPage />
        </Suspense>
      </main>
    </div>
  );
}
