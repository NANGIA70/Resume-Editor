/**
 * Tests for ATS UI components.
 *
 * Task 1: AnimatedCounter, ATSScoreBadge
 * Task 2: ATSIndicator, ATSDetailPanel
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import type { ATSIssue, ATSHeuristicResult } from '@/lib/analysis/analysis-types';

// ─── Helpers ──────────────────────────────────────────────────

/** Create a minimal ATSHeuristicResult */
function makeResult(score: number, issues: ATSIssue[] = []): ATSHeuristicResult {
  const sectionIssues: Record<string, ATSIssue[]> = {};
  for (const issue of issues) {
    if (issue.sectionId) {
      if (!sectionIssues[issue.sectionId]) sectionIssues[issue.sectionId] = [];
      sectionIssues[issue.sectionId].push(issue);
    }
  }
  return { score, issues, sectionIssues };
}

/** Create a test ATSIssue */
function makeIssue(
  overrides: Partial<ATSIssue> & Pick<ATSIssue, 'severity'>
): ATSIssue {
  return {
    id: overrides.id ?? `ATS-TEST-${Math.random().toString(36).slice(2, 6)}`,
    severity: overrides.severity,
    message: overrides.message ?? `Test ${overrides.severity} issue`,
    detail: overrides.detail ?? `Fix suggestion for ${overrides.severity}`,
    sectionId: overrides.sectionId,
    entryId: overrides.entryId,
    bulletId: overrides.bulletId,
  };
}

// ─── AnimatedCounter Tests ────────────────────────────────────

describe('AnimatedCounter', () => {
  let AnimatedCounter: React.ComponentType<{
    value: number;
    duration?: number;
    className?: string;
  }>;

  beforeEach(async () => {
    const mod = await import('@/components/analysis/animated-counter');
    AnimatedCounter = mod.AnimatedCounter;
  });

  it('renders initial value immediately without animation', () => {
    render(<AnimatedCounter value={85} />);
    const el = screen.getByTestId('animated-counter');
    expect(el).toHaveTextContent('85');
  });

  it('displays the target value after animation completes', async () => {
    // Use fake timers to control animation
    vi.useFakeTimers();

    const { rerender } = render(<AnimatedCounter value={50} duration={100} />);

    // Change value to trigger animation
    rerender(<AnimatedCounter value={90} duration={100} />);

    // Advance time well past the animation duration
    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    const el = screen.getByTestId('animated-counter');
    expect(el).toHaveTextContent('90');

    vi.useRealTimers();
  });

  it('applies custom className', () => {
    render(<AnimatedCounter value={75} className="text-lg font-bold" />);
    const el = screen.getByTestId('animated-counter');
    expect(el).toHaveClass('text-lg', 'font-bold');
  });

  it('renders as a span element', () => {
    render(<AnimatedCounter value={42} />);
    const el = screen.getByTestId('animated-counter');
    expect(el.tagName).toBe('SPAN');
  });
});

// ─── ATSScoreBadge Tests ──────────────────────────────────────

describe('ATSScoreBadge', () => {
  let ATSScoreBadge: React.ComponentType<{
    result: ATSHeuristicResult;
    onClick?: () => void;
  }>;

  beforeEach(async () => {
    const mod = await import('@/components/analysis/ats-score-badge');
    ATSScoreBadge = mod.ATSScoreBadge;
  });

  it('displays "ATS" label', () => {
    render(<ATSScoreBadge result={makeResult(85)} />);
    const badge = screen.getByTestId('ats-score-badge');
    expect(badge).toHaveTextContent('ATS');
  });

  it('shows emerald color for score > 70', () => {
    render(<ATSScoreBadge result={makeResult(85)} />);
    const badge = screen.getByTestId('ats-score-badge');
    expect(badge.className).toMatch(/emerald/);
  });

  it('shows amber color for score 40-70', () => {
    render(<ATSScoreBadge result={makeResult(55)} />);
    const badge = screen.getByTestId('ats-score-badge');
    expect(badge.className).toMatch(/amber/);
  });

  it('shows red color for score < 40', () => {
    render(<ATSScoreBadge result={makeResult(25)} />);
    const badge = screen.getByTestId('ats-score-badge');
    expect(badge.className).toMatch(/red/);
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<ATSScoreBadge result={makeResult(85)} onClick={handleClick} />);
    fireEvent.click(screen.getByTestId('ats-score-badge'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is rendered as a button for accessibility', () => {
    render(<ATSScoreBadge result={makeResult(85)} />);
    const badge = screen.getByTestId('ats-score-badge');
    expect(badge.tagName).toBe('BUTTON');
  });
});
