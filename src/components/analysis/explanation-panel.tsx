'use client';

/**
 * ExplanationPanel component (stub -- TDD RED phase)
 *
 * Shows expandable explanation for AI suggestion:
 * - Collapsed: 2-line clamp rationale preview + "Why this change?" button
 * - Expanded: full rationale + keyword badges + confidence explanation
 */

import type { BulletSuggestion } from '@/types/tailoring';

interface ExplanationPanelProps {
  suggestion: BulletSuggestion;
}

export function ExplanationPanel({ suggestion }: ExplanationPanelProps) {
  // Stub: returns empty div to allow tests to import but fail assertions
  return <div data-testid="explanation-panel" />;
}
