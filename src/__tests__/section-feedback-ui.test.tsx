/**
 * Tests for section feedback UI components.
 *
 * Task 1: SectionScoreBar
 * Task 2: SectionFeedbackPanel
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { SectionScore, SectionIssue } from '@/lib/analysis/analysis-types';

// ─── Helpers ──────────────────────────────────────────────────

/** Create a minimal SectionScore */
function makeScore(overrides: Partial<SectionScore> = {}): SectionScore {
  return {
    sectionId: overrides.sectionId ?? 'sec-1',
    sectionType: overrides.sectionType ?? 'experience',
    score: overrides.score ?? 75,
    maxScore: overrides.maxScore ?? 100,
    issues: overrides.issues ?? [],
    mode: overrides.mode ?? 'general',
  };
}

/** Create a test SectionIssue */
function makeIssue(overrides: Partial<SectionIssue> = {}): SectionIssue {
  return {
    severity: overrides.severity ?? 'warning',
    category: overrides.category ?? 'Language',
    message: overrides.message ?? 'Test issue',
    suggestion: overrides.suggestion,
    bulletId: overrides.bulletId,
    entryId: overrides.entryId,
  };
}

// ─── SectionScoreBar Tests ────────────────────────────────────

describe('SectionScoreBar', () => {
  let SectionScoreBar: React.ComponentType<{
    label: string;
    score: number;
    maxScore?: number;
  }>;

  beforeEach(async () => {
    const mod = await import('@/components/analysis/section-score-bar');
    SectionScoreBar = mod.SectionScoreBar;
  });

  it('renders section name label', () => {
    render(<SectionScoreBar label="Experience" score={80} />);
    const bar = screen.getByTestId('section-score-bar');
    expect(bar).toHaveTextContent('Experience');
  });

  it('renders score value and /100 suffix', () => {
    render(<SectionScoreBar label="Skills" score={65} />);
    const bar = screen.getByTestId('section-score-bar');
    expect(bar).toHaveTextContent('65');
    expect(bar).toHaveTextContent('/100');
  });

  it('renders progress bar with width matching score percentage', () => {
    render(<SectionScoreBar label="Education" score={42} />);
    const bar = screen.getByTestId('section-score-bar');
    const innerBar = bar.querySelector('[data-testid="score-bar-fill"]');
    expect(innerBar).not.toBeNull();
    expect(innerBar!.getAttribute('style')).toContain('width: 42%');
  });

  it('shows emerald color for score > 70', () => {
    render(<SectionScoreBar label="Experience" score={85} />);
    const bar = screen.getByTestId('section-score-bar');
    const fill = bar.querySelector('[data-testid="score-bar-fill"]');
    expect(fill!.className).toMatch(/emerald/);
  });

  it('shows amber color for score 40-70', () => {
    render(<SectionScoreBar label="Experience" score={55} />);
    const bar = screen.getByTestId('section-score-bar');
    const fill = bar.querySelector('[data-testid="score-bar-fill"]');
    expect(fill!.className).toMatch(/amber/);
  });

  it('shows red color for score < 40', () => {
    render(<SectionScoreBar label="Experience" score={20} />);
    const bar = screen.getByTestId('section-score-bar');
    const fill = bar.querySelector('[data-testid="score-bar-fill"]');
    expect(fill!.className).toMatch(/red/);
  });

  it('clamps bar width to 100% for score > 100', () => {
    render(<SectionScoreBar label="Summary" score={120} />);
    const bar = screen.getByTestId('section-score-bar');
    const fill = bar.querySelector('[data-testid="score-bar-fill"]');
    expect(fill!.getAttribute('style')).toContain('width: 100%');
  });
});
