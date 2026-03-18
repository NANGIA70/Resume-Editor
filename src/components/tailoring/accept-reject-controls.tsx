'use client';

/**
 * AcceptRejectControls component
 *
 * Per-suggestion accept/reject buttons with visual state feedback.
 * - Pending: both buttons active
 * - Accepted: checkmark highlighted green, X available for undo
 * - Rejected: X highlighted red, checkmark available for undo
 */

import { cn } from '@/lib/utils';
import type { SuggestionDecision } from '@/lib/store/tailoring-store';

interface AcceptRejectControlsProps {
  suggestionId: string;
  decision: SuggestionDecision;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}

export function AcceptRejectControls({
  suggestionId,
  decision,
  onAccept,
  onReject,
}: AcceptRejectControlsProps) {
  return (
    <div className="flex items-center gap-1" data-testid="accept-reject-controls">
      <button
        type="button"
        className={cn(
          'inline-flex h-7 w-7 items-center justify-center rounded-md text-sm transition-colors',
          decision === 'accepted'
            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-300 dark:ring-emerald-800'
            : 'hover:bg-muted text-muted-foreground'
        )}
        onClick={() => onAccept(suggestionId)}
        aria-label="Accept suggestion"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>
      <button
        type="button"
        className={cn(
          'inline-flex h-7 w-7 items-center justify-center rounded-md text-sm transition-colors',
          decision === 'rejected'
            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 ring-1 ring-red-300 dark:ring-red-800'
            : 'hover:bg-muted text-muted-foreground'
        )}
        onClick={() => onReject(suggestionId)}
        aria-label="Reject suggestion"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
