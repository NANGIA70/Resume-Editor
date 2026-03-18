'use client';

/**
 * ConfidenceBadge component
 *
 * Displays confidence level as a small colored badge.
 * Colors: high = emerald, medium = amber, low = red.
 * Extracted from InlineDiffBullet for reuse across analysis components.
 */

import { cn } from '@/lib/utils';
import type { SuggestionConfidence } from '@/types/tailoring';

interface ConfidenceBadgeProps {
  /** Confidence level to display */
  confidence: SuggestionConfidence;
}

const confidenceColors: Record<SuggestionConfidence, string> = {
  high: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
  medium: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
  low: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
};

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  return (
    <span
      data-testid="confidence-badge"
      className={cn(
        'inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium',
        confidenceColors[confidence] ?? confidenceColors.medium
      )}
    >
      {confidence}
    </span>
  );
}
