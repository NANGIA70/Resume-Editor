'use client';

/**
 * ConfidenceBadge component (stub -- TDD RED phase)
 *
 * Displays confidence level as a small colored badge.
 * Colors: high = emerald, medium = amber, low = red.
 */

import type { SuggestionConfidence } from '@/types/tailoring';

interface ConfidenceBadgeProps {
  confidence: SuggestionConfidence;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  // Stub: returns empty div to allow tests to import but fail assertions
  return <div data-testid="confidence-badge" />;
}
