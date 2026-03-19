'use client';

/**
 * SaveIndicator - Subtle save status indicator for the editor header.
 *
 * Shows a small, Google Docs-like status text:
 * - idle: nothing visible (fades out)
 * - saving: "Saving..." with animated dots
 * - saved: "Saved" with a checkmark, fades out after a moment
 * - error: "Save failed" in destructive color
 */

import type { SaveStatus } from '@/lib/hooks/use-auto-save';

interface SaveIndicatorProps {
  status: SaveStatus;
}

export function SaveIndicator({ status }: SaveIndicatorProps) {
  if (status === 'idle') {
    return null;
  }

  return (
    <div
      className="flex items-center gap-1.5 text-xs transition-opacity duration-300"
      role="status"
      aria-live="polite"
    >
      {status === 'saving' && (
        <>
          <span className="inline-block h-3 w-3 animate-spin rounded-full border-[1.5px] border-muted-foreground/40 border-t-muted-foreground" />
          <span className="text-muted-foreground">Saving...</span>
        </>
      )}

      {status === 'saved' && (
        <>
          <svg
            className="h-3 w-3 text-muted-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-muted-foreground">Saved</span>
        </>
      )}

      {status === 'error' && (
        <span className="text-destructive font-medium">Save failed</span>
      )}
    </div>
  );
}
