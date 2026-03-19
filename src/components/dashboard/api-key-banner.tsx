'use client';

/**
 * ApiKeyBanner component
 *
 * Persistent amber warning banner shown when user has no Claude API key set.
 * Dismissible per session (useState, not persisted). Re-appears on next page load.
 * Links to /settings for key configuration.
 */

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, X } from 'lucide-react';

export function ApiKeyBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="flex items-center gap-3 rounded-lg bg-amber-50 px-4 py-3 dark:bg-amber-950/30">
      <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <p className="flex-1 text-sm text-amber-800 dark:text-amber-200">
        AI features require a Claude API key.{' '}
        <Link
          href="/settings"
          className="font-medium underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-100"
        >
          Add one in Settings
        </Link>
        .
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 rounded-md p-1 text-amber-600 transition-colors hover:bg-amber-100 hover:text-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/50 dark:hover:text-amber-200"
        aria-label="Dismiss API key warning"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
