'use client';

/**
 * SwapSuggestionCard component
 *
 * Collapsible card for experience bank swap suggestions.
 * Collapsed: shows bank entry ID and relevance score.
 * Expanded: shows full reason text and accept/reject controls.
 */

import { useState } from 'react';
import type { SwapSuggestion } from '@/types/tailoring';
import { cn } from '@/lib/utils';

interface SwapSuggestionCardProps {
  swap: SwapSuggestion;
  onAccept: (swap: SwapSuggestion) => void;
  onReject: (swap: SwapSuggestion) => void;
}

export function SwapSuggestionCard({ swap, onAccept, onReject }: SwapSuggestionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const relevancePercent = Math.round(swap.relevanceScore * 100);

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/10 text-sm">
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-2 text-left"
        data-testid="swap-card-trigger"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
            <polyline points="17 1 21 5 17 9" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <polyline points="7 23 3 19 7 15" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
          <span className="font-medium text-primary">
            Swap suggestion
          </span>
          <span className="text-xs text-primary/80">
            Bank entry: {swap.suggestedBankEntryId}
          </span>
        </div>
        <span className={cn(
          'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
          relevancePercent > 70 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
        )}>
          {relevancePercent}% relevant
        </span>
      </button>
      {expanded && (
        <div className="border-t border-primary/30 px-3 py-2 space-y-2">
          <p className="text-xs text-primary">{swap.reason}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center rounded px-2 py-1 text-xs font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 transition-colors"
              onClick={() => onAccept(swap)}
            >
              Accept Swap
            </button>
            <button
              type="button"
              className="inline-flex items-center rounded px-2 py-1 text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
              onClick={() => onReject(swap)}
            >
              Reject Swap
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
