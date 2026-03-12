'use client';

/**
 * EntrySwapSuggestions component
 *
 * Renders swap suggestion cards below an entry if any swap suggestions
 * target this entry. Only shows when tailoring is active.
 */

import { useTailoringStore } from '@/lib/store/tailoring-store';
import type { SwapSuggestion } from '@/types/tailoring';
import { SwapSuggestionCard } from './swap-suggestion-card';

interface EntrySwapSuggestionsProps {
  sectionId: string;
  entryId: string;
}

export function EntrySwapSuggestions({ sectionId, entryId }: EntrySwapSuggestionsProps) {
  const swapSuggestions = useTailoringStore((s) => s.swapSuggestions);

  const entrySwaps = swapSuggestions.filter(
    (swap: SwapSuggestion) =>
      swap.sectionId === sectionId && swap.currentEntryId === entryId
  );

  if (entrySwaps.length === 0) return null;

  return (
    <div className="mt-2 space-y-2">
      {entrySwaps.map((swap: SwapSuggestion) => (
        <SwapSuggestionCard
          key={`${swap.sectionId}:${swap.currentEntryId}:${swap.suggestedBankEntryId}`}
          swap={swap}
          onAccept={() => {
            // Swap acceptance handled at higher level (04-07)
            console.log('Swap accepted:', swap.suggestedBankEntryId);
          }}
          onReject={() => {
            // Swap rejection handled at higher level (04-07)
            console.log('Swap rejected:', swap.suggestedBankEntryId);
          }}
        />
      ))}
    </div>
  );
}
