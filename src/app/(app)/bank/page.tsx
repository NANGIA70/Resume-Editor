'use client';

/**
 * /bank route - Experience Bank management page.
 * Provides full CRUD for the user's professional inventory.
 */

import { BankPage } from '@/components/bank/bank-page';

export default function BankRoute() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="flex items-center gap-3 px-4 py-3">
          <h1 className="text-xl font-bold text-foreground">Experience Bank</h1>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <BankPage />
      </main>
    </div>
  );
}
