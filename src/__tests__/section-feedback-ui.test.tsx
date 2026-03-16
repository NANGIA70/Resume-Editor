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

// ─── SectionFeedbackPanel Tests ──────────────────────────────

describe('SectionFeedbackPanel', () => {
  let SectionFeedbackPanel: React.ComponentType<{
    scores: SectionScore[];
  }>;

  beforeEach(async () => {
    const mod = await import('@/components/analysis/section-feedback-panel');
    SectionFeedbackPanel = mod.SectionFeedbackPanel;
  });

  it('renders one score bar per section', () => {
    const scores = [
      makeScore({ sectionId: 'sec-1', sectionType: 'experience', score: 80 }),
      makeScore({ sectionId: 'sec-2', sectionType: 'skills', score: 60 }),
      makeScore({ sectionId: 'sec-3', sectionType: 'education', score: 90 }),
    ];
    render(<SectionFeedbackPanel scores={scores} />);
    const panel = screen.getByTestId('section-feedback-panel');
    const bars = panel.querySelectorAll('[data-testid="section-score-bar"]');
    expect(bars.length).toBe(3);
  });

  it('shows top 3 issues by default when more than 3 exist', () => {
    const issues = [
      makeIssue({ severity: 'critical', message: 'Critical issue one' }),
      makeIssue({ severity: 'warning', message: 'Warning issue two' }),
      makeIssue({ severity: 'warning', message: 'Warning issue three' }),
      makeIssue({ severity: 'info', message: 'Info issue four' }),
      makeIssue({ severity: 'info', message: 'Info issue five' }),
    ];
    const scores = [makeScore({ issues })];
    render(<SectionFeedbackPanel scores={scores} />);

    // First 3 issues visible
    expect(screen.getByText('Critical issue one')).toBeInTheDocument();
    expect(screen.getByText('Warning issue two')).toBeInTheDocument();
    expect(screen.getByText('Warning issue three')).toBeInTheDocument();

    // 4th and 5th hidden
    expect(screen.queryByText('Info issue four')).not.toBeInTheDocument();
    expect(screen.queryByText('Info issue five')).not.toBeInTheDocument();
  });

  it('reveals remaining issues when "Show all" button is clicked', () => {
    const issues = [
      makeIssue({ severity: 'critical', message: 'Critical issue one' }),
      makeIssue({ severity: 'warning', message: 'Warning issue two' }),
      makeIssue({ severity: 'warning', message: 'Warning issue three' }),
      makeIssue({ severity: 'info', message: 'Info issue four' }),
    ];
    const scores = [makeScore({ issues })];
    render(<SectionFeedbackPanel scores={scores} />);

    // Click "Show all" button
    const showAllBtn = screen.getByText(/show all 4 issues/i);
    fireEvent.click(showAllBtn);

    // Now the 4th issue should be visible
    expect(screen.getByText('Info issue four')).toBeInTheDocument();
  });

  it('issues are sorted by severity: critical > warning > info', () => {
    const issues = [
      makeIssue({ severity: 'info', message: 'Info first' }),
      makeIssue({ severity: 'critical', message: 'Critical first' }),
      makeIssue({ severity: 'warning', message: 'Warning first' }),
    ];
    const scores = [makeScore({ issues })];
    render(<SectionFeedbackPanel scores={scores} />);

    const panel = screen.getByTestId('section-feedback-panel');
    const text = panel.textContent ?? '';
    const criticalIdx = text.indexOf('Critical first');
    const warningIdx = text.indexOf('Warning first');
    const infoIdx = text.indexOf('Info first');
    expect(criticalIdx).toBeLessThan(warningIdx);
    expect(warningIdx).toBeLessThan(infoIdx);
  });

  it('displays suggestion text with "Try: " prefix', () => {
    const issues = [
      makeIssue({
        severity: 'warning',
        message: 'Weak verb start',
        suggestion: 'Use "Designed" instead of "Responsible for"',
      }),
    ];
    const scores = [makeScore({ issues })];
    render(<SectionFeedbackPanel scores={scores} />);

    expect(screen.getByText(/Try:/)).toBeInTheDocument();
    expect(screen.getByText(/Use "Designed" instead of "Responsible for"/)).toBeInTheDocument();
  });

  it('shows correct mode badge: "General" or "JD-Specific"', () => {
    const scores = [
      makeScore({ mode: 'general' }),
    ];
    render(<SectionFeedbackPanel scores={scores} />);
    expect(screen.getByText('General')).toBeInTheDocument();
  });

  it('shows "JD-Specific" mode badge when in jd-specific mode', () => {
    const scores = [
      makeScore({ mode: 'jd-specific' }),
    ];
    render(<SectionFeedbackPanel scores={scores} />);
    expect(screen.getByText('JD-Specific')).toBeInTheDocument();
  });

  it('shows "No issues found" with checkmark for sections with no issues', () => {
    const scores = [makeScore({ issues: [] })];
    render(<SectionFeedbackPanel scores={scores} />);
    expect(screen.getByText(/no issues found/i)).toBeInTheDocument();
  });

  it('collapses and expands section on header click', () => {
    const issues = [
      makeIssue({ severity: 'warning', message: 'Visible issue' }),
    ];
    const scores = [makeScore({ sectionType: 'experience', issues })];
    render(<SectionFeedbackPanel scores={scores} />);

    // Issue should be visible initially
    expect(screen.getByText('Visible issue')).toBeInTheDocument();

    // Click header to collapse
    const header = screen.getByTestId('section-feedback-header-sec-1');
    fireEvent.click(header);

    // Issue should be hidden
    expect(screen.queryByText('Visible issue')).not.toBeInTheDocument();

    // Click again to expand
    fireEvent.click(header);
    expect(screen.getByText('Visible issue')).toBeInTheDocument();
  });
});
