'use client';

/**
 * ExplanationPanel component
 *
 * Shows expandable explanation for AI suggestion, replacing the old
 * truncated 250px rationale display.
 *
 * Collapsed state (default):
 * - ConfidenceBadge showing confidence level
 * - Rationale text with line-clamp-2 (CSS, NOT hard truncate)
 * - "Why this change?" button to expand
 *
 * Expanded state:
 * - "WHY THIS CHANGE" header + full untruncated rationale
 * - "JD REQUIREMENTS ADDRESSED" with keyword badges
 * - "CONFIDENCE" with badge + brief explanation
 * - "Collapse" button to close
 */

import { useState } from 'react';
import { ConfidenceBadge } from './confidence-badge';
import type { BulletSuggestion } from '@/types/tailoring';
import type { SuggestionConfidence } from '@/types/tailoring';

interface ExplanationPanelProps {
  /** The suggestion to explain */
  suggestion: BulletSuggestion;
}

/** Human-readable confidence explanations */
const confidenceExplanations: Record<SuggestionConfidence, string> = {
  high: 'Strong match with JD requirements and resume improvement patterns',
  medium: 'Good alignment, some subjective judgment involved',
  low: 'Suggested improvement, but may need human review',
};

export function ExplanationPanel({ suggestion }: ExplanationPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const keywords = suggestion.keywordsIncorporated ?? [];

  if (!isExpanded) {
    // Collapsed view
    return (
      <div data-testid="explanation-panel" className="mt-1 space-y-1">
        <div className="flex items-start gap-2">
          <ConfidenceBadge confidence={suggestion.confidence} />
          {suggestion.rationale && (
            <span className="line-clamp-2 text-xs text-muted-foreground">
              {suggestion.rationale}
            </span>
          )}
        </div>
        <button
          type="button"
          className="text-[11px] font-medium text-primary hover:text-primary/80 transition-colors"
          onClick={() => setIsExpanded(true)}
          aria-label="Why this change?"
        >
          Why this change?
        </button>
      </div>
    );
  }

  // Expanded view
  return (
    <div data-testid="explanation-panel" className="mt-1">
      <div className="rounded-md bg-muted p-3 space-y-3 text-xs">
        {/* Full rationale */}
        <div>
          <div className="font-semibold uppercase text-muted-foreground mb-1">WHY THIS CHANGE</div>
          <p className="text-foreground leading-relaxed">{suggestion.rationale}</p>
        </div>

        {/* Keywords */}
        <div>
          <div className="font-semibold uppercase text-muted-foreground mb-1">JD REQUIREMENTS ADDRESSED</div>
          {keywords.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {keywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center rounded-full bg-primary/15 text-primary px-2 py-0.5 text-[11px] font-medium"
                >
                  {kw}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground/70 italic">No specific keywords</p>
          )}
        </div>

        {/* Confidence */}
        <div>
          <div className="font-semibold uppercase text-muted-foreground mb-1">CONFIDENCE</div>
          <div className="flex items-center gap-2">
            <ConfidenceBadge confidence={suggestion.confidence} />
            <span className="text-muted-foreground">
              {confidenceExplanations[suggestion.confidence]}
            </span>
          </div>
        </div>

        {/* Collapse button */}
        <button
          type="button"
          className="text-[11px] font-medium text-primary hover:text-primary/80 transition-colors"
          onClick={() => setIsExpanded(false)}
          aria-label="Collapse"
        >
          Collapse
        </button>
      </div>
    </div>
  );
}
