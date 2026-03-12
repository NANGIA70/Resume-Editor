'use client';

/**
 * InlineDiffBullet component
 *
 * Renders a word-level diff for a single bullet suggestion.
 * - Pending: Shows red (removed) and green (added) word-level changes
 * - Accepted: Shows only the suggested text
 * - Rejected: Shows original text with dimmed styling
 *
 * Uses computeBulletDiff from diff-engine for word-level change detection.
 */

import { useMemo } from 'react';
import { computeBulletDiff } from '@/lib/ai/diff-engine';
import type { BulletSuggestion } from '@/types/tailoring';
import type { SuggestionDecision } from '@/lib/store/tailoring-store';
import { cn } from '@/lib/utils';

interface InlineDiffBulletProps {
  suggestion: BulletSuggestion;
  decision: SuggestionDecision;
}

const confidenceColors: Record<string, string> = {
  high: 'bg-emerald-100 text-emerald-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-red-100 text-red-700',
};

export function InlineDiffBullet({ suggestion, decision }: InlineDiffBulletProps) {
  const diff = useMemo(
    () => computeBulletDiff(suggestion.originalText, suggestion.suggestedText),
    [suggestion.originalText, suggestion.suggestedText]
  );

  // Accepted: show final text only
  if (decision === 'accepted') {
    return (
      <div data-testid="diff-bullet" className="text-sm text-gray-900">
        {suggestion.suggestedText}
      </div>
    );
  }

  // Rejected: show original text with dimmed style
  if (decision === 'rejected') {
    return (
      <div data-testid="diff-bullet" className="text-sm text-gray-400 opacity-60">
        {suggestion.originalText}
      </div>
    );
  }

  // Pending: show word-level diff
  return (
    <div data-testid="diff-bullet" className="space-y-1">
      <div className="text-sm leading-relaxed">
        {diff.map((change, i) => {
          if (change.type === 'removed') {
            return (
              <span
                key={i}
                data-diff-type="removed"
                className="bg-red-100 text-red-800 line-through decoration-red-400"
              >
                {change.text}
              </span>
            );
          }
          if (change.type === 'added') {
            return (
              <span
                key={i}
                data-diff-type="added"
                className="bg-emerald-100 text-emerald-800"
              >
                {change.text}
              </span>
            );
          }
          return (
            <span key={i} data-diff-type="unchanged">
              {change.text}
            </span>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium',
            confidenceColors[suggestion.confidence] ?? confidenceColors.medium
          )}
        >
          {suggestion.confidence}
        </span>
        {suggestion.rationale && (
          <span className="text-[10px] text-gray-400 italic truncate max-w-[250px]" title={suggestion.rationale}>
            {suggestion.rationale}
          </span>
        )}
      </div>
    </div>
  );
}
