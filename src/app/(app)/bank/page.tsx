'use client';

/**
 * /bank route - Experience Bank management page.
 * Provides full CRUD for the user's professional inventory.
 */

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BankPage } from '@/components/bank/bank-page';

export default function BankRoute() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link
            href="/editor"
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 transition-colors"
            data-testid="back-to-editor"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Editor
          </Link>
          <h1 className="text-xl font-bold text-gray-900">Experience Bank</h1>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <BankPage />
      </main>
    </div>
  );
}
