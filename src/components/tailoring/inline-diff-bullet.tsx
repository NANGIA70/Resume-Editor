'use client';

/**
 * InlineDiffBullet component
 *
 * Renders a word-level diff for a single bullet suggestion.
 * - Pending: Shows red (removed) and green (added) word-level changes
 *            with ExplanationPanel for full, untruncated rationale display
 * - Accepted: Shows only the suggested text
 * - Rejected: Shows original text with dimmed styling
 *
 * Uses computeBulletDiff from diff-engine for word-level change detection.
 */

import { useMemo } from 'react';
import { computeBulletDiff } from '@/lib/ai/diff-engine';
import { ExplanationPanel } from '@/components/analysis/explanation-panel';
import type { BulletSuggestion } from '@/types/tailoring';
import type { SuggestionDecision } from '@/lib/store/tailoring-store';

interface InlineDiffBulletProps {
  suggestion: BulletSuggestion;
  decision: SuggestionDecision;
}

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

  // Pending: show word-level diff + expandable explanation panel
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
      <ExplanationPanel suggestion={suggestion} />
    </div>
  );
}
