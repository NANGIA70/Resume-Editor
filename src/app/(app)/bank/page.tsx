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
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      <header className="flex-shrink-0 border-b border-border bg-card">
        <div className="flex items-center gap-3 px-4 py-3">
          <h1 className="text-xl font-bold text-foreground">Experience Bank</h1>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-4 py-6">
        <Suspense fallback={<BankPageLoading />}>
          <BankPage />
        </Suspense>
        </div>
      </main>
    </div>
  );
}
