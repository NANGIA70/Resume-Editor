/**
 * Tests for ExplanationPanel, ConfidenceBadge, and updated InlineDiffBullet.
 *
 * Covers: ExplanationPanel collapsed/expanded states, keyword badges,
 * confidence explanations, edge cases, ConfidenceBadge colors,
 * InlineDiffBullet integration with ExplanationPanel.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExplanationPanel } from '@/components/analysis/explanation-panel';
import { ConfidenceBadge } from '@/components/analysis/confidence-badge';
import { InlineDiffBullet } from '@/components/tailoring/inline-diff-bullet';
import type { BulletSuggestion } from '@/types/tailoring';

// ─── Mocks ──────────────────────────────────────────────────

vi.mock('@/lib/ai/diff-engine', () => ({
  computeBulletDiff: vi.fn((original: string, suggested: string) => {
    if (original === 'Built web apps' && suggested === 'Built scalable React apps') {
      return [
        { text: 'Built ', type: 'unchanged' },
        { text: 'web', type: 'removed' },
        { text: 'scalable React', type: 'added' },
        { text: ' apps', type: 'unchanged' },
      ];
    }
    return [{ text: suggested || original, type: 'unchanged' }];
  }),
}));

// ─── Fixtures ───────────────────────────────────────────────

const baseSuggestion: BulletSuggestion = {
  sectionId: 's1',
  entryId: 'e1',
  bulletId: 'b1',
  action: 'rewrite',
  originalText: 'Built web apps',
  suggestedText: 'Built scalable React apps',
  rationale: 'Adding specificity about the technology used improves keyword matching with the JD requirement for React experience.',
  keywordsIncorporated: ['React', 'scalable', 'frontend'],
  confidence: 'high',
};

const noKeywordsSuggestion: BulletSuggestion = {
  ...baseSuggestion,
  keywordsIncorporated: [],
};

const emptyRationaleSuggestion: BulletSuggestion = {
  ...baseSuggestion,
  rationale: '',
};

const lowConfidenceSuggestion: BulletSuggestion = {
  ...baseSuggestion,
  confidence: 'low',
};

const mediumConfidenceSuggestion: BulletSuggestion = {
  ...baseSuggestion,
  confidence: 'medium',
};

// ─── ConfidenceBadge Tests ──────────────────────────────────

describe('ConfidenceBadge', () => {
  it('renders with emerald color for high confidence', () => {
    const { container } = render(<ConfidenceBadge confidence="high" />);
    const badge = container.querySelector('[data-testid="confidence-badge"]');
    expect(badge).toBeTruthy();
    expect(badge?.className).toMatch(/emerald/);
    expect(badge?.textContent).toMatch(/high/i);
  });

  it('renders with amber color for medium confidence', () => {
    const { container } = render(<ConfidenceBadge confidence="medium" />);
    const badge = container.querySelector('[data-testid="confidence-badge"]');
    expect(badge?.className).toMatch(/amber/);
  });

  it('renders with red color for low confidence', () => {
    const { container } = render(<ConfidenceBadge confidence="low" />);
    const badge = container.querySelector('[data-testid="confidence-badge"]');
    expect(badge?.className).toMatch(/red/);
  });
});

// ─── ExplanationPanel Tests ─────────────────────────────────

describe('ExplanationPanel', () => {
  it('shows 2-line clamp rationale and "Why this change?" button in collapsed state', () => {
    render(<ExplanationPanel suggestion={baseSuggestion} />);

    // Should have rationale text visible
    expect(screen.getByText(/Adding specificity/)).toBeInTheDocument();

    // Should have "Why this change?" button
    expect(screen.getByRole('button', { name: /why this change/i })).toBeInTheDocument();

    // Should NOT show expanded sections
    expect(screen.queryByText(/JD REQUIREMENTS ADDRESSED/i)).not.toBeInTheDocument();
  });

  it('expands when "Why this change?" is clicked, showing full rationale', () => {
    render(<ExplanationPanel suggestion={baseSuggestion} />);

    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));

    // Should show "WHY THIS CHANGE" header
    expect(screen.getByText(/WHY THIS CHANGE/)).toBeInTheDocument();

    // Should show full rationale without truncation
    expect(
      screen.getByText(/Adding specificity about the technology used improves keyword matching/)
    ).toBeInTheDocument();
  });

  it('shows keyword badges from keywordsIncorporated in expanded state', () => {
    render(<ExplanationPanel suggestion={baseSuggestion} />);
    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));

    // Should show JD REQUIREMENTS ADDRESSED section
    expect(screen.getByText(/JD REQUIREMENTS ADDRESSED/i)).toBeInTheDocument();

    // Should show each keyword as a badge
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('scalable')).toBeInTheDocument();
    expect(screen.getByText('frontend')).toBeInTheDocument();
  });

  it('shows confidence with explanation text in expanded state', () => {
    render(<ExplanationPanel suggestion={baseSuggestion} />);
    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));

    // Should show CONFIDENCE section
    expect(screen.getByText(/CONFIDENCE/)).toBeInTheDocument();

    // Should show high confidence explanation
    expect(screen.getByText(/Strong match with JD requirements/)).toBeInTheDocument();
  });

  it('handles empty keywordsIncorporated gracefully', () => {
    render(<ExplanationPanel suggestion={noKeywordsSuggestion} />);
    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));

    // Should show "No specific keywords" instead of badges
    expect(screen.getByText(/No specific keywords/)).toBeInTheDocument();
  });

  it('handles empty rationale gracefully', () => {
    render(<ExplanationPanel suggestion={emptyRationaleSuggestion} />);

    // Should still render the panel
    const panel = screen.getByTestId('explanation-panel');
    expect(panel).toBeInTheDocument();
  });

  it('collapses when "Collapse" button is clicked', () => {
    render(<ExplanationPanel suggestion={baseSuggestion} />);

    // Expand
    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));
    expect(screen.getByText(/WHY THIS CHANGE/)).toBeInTheDocument();

    // Collapse
    fireEvent.click(screen.getByRole('button', { name: /collapse/i }));

    // Should hide expanded content
    expect(screen.queryByText(/WHY THIS CHANGE/)).not.toBeInTheDocument();

    // Should show "Why this change?" again
    expect(screen.getByRole('button', { name: /why this change/i })).toBeInTheDocument();
  });

  it('shows medium confidence explanation', () => {
    render(<ExplanationPanel suggestion={mediumConfidenceSuggestion} />);
    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));

    expect(screen.getByText(/Good alignment, some subjective judgment/)).toBeInTheDocument();
  });

  it('shows low confidence explanation', () => {
    render(<ExplanationPanel suggestion={lowConfidenceSuggestion} />);
    fireEvent.click(screen.getByRole('button', { name: /why this change/i }));

    expect(screen.getByText(/Suggested improvement, but may need human review/)).toBeInTheDocument();
  });
});

// ─── InlineDiffBullet Integration Tests ─────────────────────

describe('InlineDiffBullet with ExplanationPanel', () => {
  it('renders ExplanationPanel in pending state (no truncation)', () => {
    render(<InlineDiffBullet suggestion={baseSuggestion} decision="pending" />);

    // Should have the explanation panel
    expect(screen.getByTestId('explanation-panel')).toBeInTheDocument();

    // Should NOT have the old truncated span
    const container = screen.getByTestId('diff-bullet');
    const truncatedSpan = container.querySelector('.truncate.max-w-\\[250px\\]');
    expect(truncatedSpan).toBeNull();
  });

  it('accepted/rejected states remain unchanged (no ExplanationPanel)', () => {
    const { rerender } = render(
      <InlineDiffBullet suggestion={baseSuggestion} decision="accepted" />
    );

    // Accepted: only final text, no explanation panel
    expect(screen.getByText('Built scalable React apps')).toBeInTheDocument();
    expect(screen.queryByTestId('explanation-panel')).not.toBeInTheDocument();

    rerender(
      <InlineDiffBullet suggestion={baseSuggestion} decision="rejected" />
    );

    // Rejected: original text with dimmed style, no explanation panel
    expect(screen.getByText('Built web apps')).toBeInTheDocument();
    expect(screen.queryByTestId('explanation-panel')).not.toBeInTheDocument();
  });
});
