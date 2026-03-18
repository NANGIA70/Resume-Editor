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

// ─── ATSIndicator Tests ──────────────────────────────────────

describe('ATSIndicator', () => {
  let ATSIndicator: React.ComponentType<{
    sectionId: string;
    issues: ATSIssue[];
  }>;

  beforeEach(async () => {
    const mod = await import('@/components/analysis/ats-indicator');
    ATSIndicator = mod.ATSIndicator;
  });

  it('returns null when no issues exist', () => {
    const { container } = render(
      <ATSIndicator sectionId="sec1" issues={[]} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('shows red dot for sections with critical issues', () => {
    const issues = [
      makeIssue({ severity: 'critical', sectionId: 'sec1' }),
      makeIssue({ severity: 'warning', sectionId: 'sec1' }),
    ];
    render(<ATSIndicator sectionId="sec1" issues={issues} />);
    const indicator = screen.getByTestId('ats-indicator');
    // The dot element should have red classes
    expect(indicator.querySelector('[class*="bg-red"]')).not.toBeNull();
  });

  it('shows amber dot for sections with only warnings', () => {
    const issues = [
      makeIssue({ severity: 'warning', sectionId: 'sec1' }),
      makeIssue({ severity: 'info', sectionId: 'sec1' }),
    ];
    render(<ATSIndicator sectionId="sec1" issues={issues} />);
    const indicator = screen.getByTestId('ats-indicator');
    expect(indicator.querySelector('[class*="bg-amber"]')).not.toBeNull();
  });

  it('shows primary dot for info-only sections', () => {
    const issues = [
      makeIssue({ severity: 'info', sectionId: 'sec1' }),
    ];
    render(<ATSIndicator sectionId="sec1" issues={issues} />);
    const indicator = screen.getByTestId('ats-indicator');
    expect(indicator.querySelector('[class*="bg-primary"]')).not.toBeNull();
  });

  it('shows tooltip with issue count', () => {
    const issues = [
      makeIssue({ severity: 'warning', sectionId: 'sec1' }),
      makeIssue({ severity: 'info', sectionId: 'sec1' }),
      makeIssue({ severity: 'info', sectionId: 'sec1' }),
    ];
    render(<ATSIndicator sectionId="sec1" issues={issues} />);
    const button = screen.getByTestId('ats-indicator').querySelector('[role="button"]');
    expect(button).toHaveAttribute('title', '3 ATS issues');
  });

  it('shows singular "issue" for single issue', () => {
    const issues = [
      makeIssue({ severity: 'critical', sectionId: 'sec1' }),
    ];
    render(<ATSIndicator sectionId="sec1" issues={issues} />);
    const button = screen.getByTestId('ats-indicator').querySelector('[role="button"]');
    expect(button).toHaveAttribute('title', '1 ATS issue');
  });

  it('clicking indicator toggles detail panel visibility', () => {
    const issues = [
      makeIssue({ severity: 'warning', sectionId: 'sec1', message: 'Test warning' }),
    ];
    render(<ATSIndicator sectionId="sec1" issues={issues} />);

    // Detail panel should not be visible initially
    expect(screen.queryByTestId('ats-detail-panel')).toBeNull();

    // Click to open
    const button = screen.getByTestId('ats-indicator').querySelector('[role="button"]')!;
    fireEvent.click(button);
    expect(screen.getByTestId('ats-detail-panel')).toBeInTheDocument();

    // Click to close
    fireEvent.click(button);
    expect(screen.queryByTestId('ats-detail-panel')).toBeNull();
  });
});

// ─── ATSDetailPanel Tests ────────────────────────────────────

describe('ATSDetailPanel', () => {
  let ATSDetailPanel: React.ComponentType<{
    issues: ATSIssue[];
    isOpen: boolean;
  }>;

  beforeEach(async () => {
    const mod = await import('@/components/analysis/ats-detail-panel');
    ATSDetailPanel = mod.ATSDetailPanel;
  });

  it('renders nothing when isOpen is false', () => {
    const issues = [makeIssue({ severity: 'warning' })];
    const { container } = render(
      <ATSDetailPanel issues={issues} isOpen={false} />
    );
    // Should not render the panel content
    expect(screen.queryByTestId('ats-detail-panel')).toBeNull();
  });

  it('groups issues by severity: critical first, then warning, then info', () => {
    const issues = [
      makeIssue({ severity: 'info', message: 'Info issue one' }),
      makeIssue({ severity: 'critical', message: 'Critical issue one' }),
      makeIssue({ severity: 'warning', message: 'Warning issue one' }),
    ];
    render(<ATSDetailPanel issues={issues} isOpen={true} />);

    const panel = screen.getByTestId('ats-detail-panel');
    const text = panel.textContent ?? '';

    // Critical should appear before warning, warning before info
    const criticalIdx = text.indexOf('Critical issue one');
    const warningIdx = text.indexOf('Warning issue one');
    const infoIdx = text.indexOf('Info issue one');
    expect(criticalIdx).toBeLessThan(warningIdx);
    expect(warningIdx).toBeLessThan(infoIdx);
  });

  it('displays fix suggestions in detail text', () => {
    const issues = [
      makeIssue({
        severity: 'warning',
        message: 'Weak verb start',
        detail: 'Replace "responsible for" with a strong action verb',
      }),
    ];
    render(<ATSDetailPanel issues={issues} isOpen={true} />);

    expect(screen.getByText('Replace "responsible for" with a strong action verb')).toBeInTheDocument();
  });

  it('shows correct total count of issues', () => {
    const issues = [
      makeIssue({ severity: 'critical', message: 'Critical one' }),
      makeIssue({ severity: 'warning', message: 'Warning one' }),
      makeIssue({ severity: 'info', message: 'Info one' }),
    ];
    render(<ATSDetailPanel issues={issues} isOpen={true} />);

    const panel = screen.getByTestId('ats-detail-panel');
    // Should show all 3 issues
    expect(panel).toHaveTextContent('Critical one');
    expect(panel).toHaveTextContent('Warning one');
    expect(panel).toHaveTextContent('Info one');
  });

  it('shows severity group headers with color coding', () => {
    const issues = [
      makeIssue({ severity: 'critical', message: 'Missing contact info' }),
      makeIssue({ severity: 'warning', message: 'Weak verb' }),
      makeIssue({ severity: 'info', message: 'No LinkedIn' }),
    ];
    render(<ATSDetailPanel issues={issues} isOpen={true} />);

    const panel = screen.getByTestId('ats-detail-panel');
    // Should have severity group headers
    expect(panel).toHaveTextContent(/critical/i);
    expect(panel).toHaveTextContent(/warning/i);
    expect(panel).toHaveTextContent(/info/i);
  });
});
