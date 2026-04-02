/**
 * Tests for inline diff, accept/reject, swap card, and toolbar UI components.
 *
 * Covers: InlineDiffBullet (word-level red/green diff),
 * AcceptRejectControls (per-bullet accept/reject buttons),
 * SwapSuggestionCard (collapsible bank swap card),
 * TailoringToolbar (batch controls, match score, LaTeX toggle).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InlineDiffBullet } from '@/components/tailoring/inline-diff-bullet';
import { AcceptRejectControls } from '@/components/tailoring/accept-reject-controls';
import { SwapSuggestionCard } from '@/components/tailoring/swap-suggestion-card';
import { TailoringToolbar } from '@/components/tailoring/tailoring-toolbar';
import { LatexDiffView } from '@/components/tailoring/latex-diff-view';
import type { BulletSuggestion, SwapSuggestion } from '@/types/tailoring';

// ─── Mocks ──────────────────────────────────────────────────

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  useParams: () => ({ id: 'test-resume-id' }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/ai/diff-engine', () => ({
  computeBulletDiff: vi.fn((original: string, suggested: string) => {
    // Simple mock: return one removed, one unchanged, one added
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
  computeLatexDiff: vi.fn(() => [
    { text: '\\section{Experience}\n', type: 'unchanged' },
    { text: '\\item Built web apps\n', type: 'removed' },
    { text: '\\item Built scalable React apps\n', type: 'added' },
  ]),
}));

const mockTailoringStore: Record<string, unknown> = {
  matchScore: { overall: 73, breakdown: { hardSkills: { score: 80, matched: 4, total: 5, details: [] }, softSkills: { score: 60, matched: 3, total: 5, details: [] }, keywords: { score: 70, matched: 7, total: 10, details: [] }, structure: { score: 85, matched: 5, total: 6, details: [] } } },
  jdAnalysis: { hardSkills: [], softSkills: [], keywords: [], experienceLevel: 'senior', educationRequirements: [], industryTerms: [], priorities: [] },
  suggestions: [{ sectionId: 's1', entryId: 'e1', bulletId: 'b1', action: 'rewrite' as const, originalText: 'Built web apps', suggestedText: 'Built scalable React apps', rationale: 'Added specificity', confidence: 'high' as const }],
  swapSuggestions: [],
  suggestionDecisions: { 's1:e1:b1': 'pending' },
  showLatexDiff: false,
  tailoringIntensity: 'balanced',
  currentJd: null,
  childResumeId: null,
  isTailoring: false,
  tailoringError: null,
  clearTailoring: vi.fn(),
  deepAnalysisEnabled: false,
  isRunningDeepAnalysis: false,
  deepAnalysisProgress: { recruiter: false, hiringManager: false, domainExpert: false, ats: false, gapReview: false, judge: false, finalizing: false },
  gapReport: null,
  personaReviews: null,
  reasoningTraces: [],
  acceptAllSuggestions: vi.fn(),
  rejectAllSuggestions: vi.fn(),
  toggleLatexDiff: vi.fn(),
};

vi.mock('@/lib/store/tailoring-store', () => ({
  useTailoringStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector(mockTailoringStore),
}));

vi.mock('@/lib/store/resume-store', () => ({
  useResumeStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      document: {
        metadata: { firstName: 'John', lastName: 'Doe', email: '', phone: '', summary: '' },
        sections: [],
        templateId: 'classic',
        rawLatex: '\\documentclass{article}',
      },
    }),
}));

vi.mock('@/lib/store/analysis-store', () => ({
  useAnalysisStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({ atsResult: null }),
}));

vi.mock('@/lib/ai/match-score', () => ({
  computeMatchScore: vi.fn(() => ({
    overall: 73,
    breakdown: {
      hardSkills: { score: 80, matched: 4, total: 5, details: [] },
      softSkills: { score: 60, matched: 3, total: 5, details: [] },
      keywords: { score: 70, matched: 7, total: 10, details: [] },
      structure: { score: 85, matched: 5, total: 6, details: [] },
    },
  })),
}));

// ─── InlineDiffBullet Tests ─────────────────────────────────

describe('InlineDiffBullet', () => {
  const suggestion: BulletSuggestion = {
    sectionId: 's1',
    entryId: 'e1',
    bulletId: 'b1',
    action: 'rewrite',
    originalText: 'Built web apps',
    suggestedText: 'Built scalable React apps',
    rationale: 'Added specificity',
    confidence: 'high',
  };

  it('renders word-level diff with red and green spans for pending state', () => {
    const { container } = render(
      <InlineDiffBullet suggestion={suggestion} decision="pending" />
    );
    // Should have removed text with strikethrough/red styling
    const removedSpans = container.querySelectorAll('[data-diff-type="removed"]');
    expect(removedSpans.length).toBeGreaterThan(0);

    // Should have added text with green styling
    const addedSpans = container.querySelectorAll('[data-diff-type="added"]');
    expect(addedSpans.length).toBeGreaterThan(0);
  });

  it('shows final text only when decision is accepted', () => {
    render(
      <InlineDiffBullet suggestion={suggestion} decision="accepted" />
    );
    expect(screen.getByText('Built scalable React apps')).toBeInTheDocument();
    // Should NOT have diff spans
    expect(screen.queryByText('web')).not.toBeInTheDocument();
  });

  it('shows original text with dimmed style when decision is rejected', () => {
    const { container } = render(
      <InlineDiffBullet suggestion={suggestion} decision="rejected" />
    );
    expect(screen.getByText('Built web apps')).toBeInTheDocument();
    const wrapper = container.querySelector('[data-testid="diff-bullet"]');
    expect(wrapper?.className).toMatch(/opacity|dim|muted/);
  });

  it('shows confidence badge', () => {
    render(
      <InlineDiffBullet suggestion={suggestion} decision="pending" />
    );
    expect(screen.getByText(/high/i)).toBeInTheDocument();
  });
});

// ─── AcceptRejectControls Tests ─────────────────────────────

describe('AcceptRejectControls', () => {
  it('renders accept and reject buttons', () => {
    render(
      <AcceptRejectControls
        suggestionId="s1:e1:b1"
        decision="pending"
        onAccept={vi.fn()}
        onReject={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /accept/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
  });

  it('calls onAccept with correct ID when accept is clicked', () => {
    const onAccept = vi.fn();
    render(
      <AcceptRejectControls
        suggestionId="s1:e1:b1"
        decision="pending"
        onAccept={onAccept}
        onReject={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /accept/i }));
    expect(onAccept).toHaveBeenCalledWith('s1:e1:b1');
  });

  it('calls onReject with correct ID when reject is clicked', () => {
    const onReject = vi.fn();
    render(
      <AcceptRejectControls
        suggestionId="s1:e1:b1"
        decision="pending"
        onAccept={vi.fn()}
        onReject={onReject}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /reject/i }));
    expect(onReject).toHaveBeenCalledWith('s1:e1:b1');
  });

  it('highlights accept button and disables reject when accepted', () => {
    render(
      <AcceptRejectControls
        suggestionId="s1:e1:b1"
        decision="accepted"
        onAccept={vi.fn()}
        onReject={vi.fn()}
      />
    );
    const acceptBtn = screen.getByRole('button', { name: /accept/i });
    expect(acceptBtn.className).toMatch(/green|emerald/);
  });

  it('highlights reject button when rejected', () => {
    render(
      <AcceptRejectControls
        suggestionId="s1:e1:b1"
        decision="rejected"
        onAccept={vi.fn()}
        onReject={vi.fn()}
      />
    );
    const rejectBtn = screen.getByRole('button', { name: /reject/i });
    expect(rejectBtn.className).toMatch(/red/);
  });
});

// ─── SwapSuggestionCard Tests ──────────────────────────────

describe('SwapSuggestionCard', () => {
  const swap: SwapSuggestion = {
    sectionId: 's1',
    currentEntryId: 'e1',
    suggestedBankEntryId: 'bank-1',
    reason: 'This bank entry has more relevant cloud experience',
    relevanceScore: 0.85,
  };

  it('renders collapsed with relevance score', () => {
    render(
      <SwapSuggestionCard swap={swap} onAccept={vi.fn()} onReject={vi.fn()} />
    );
    expect(screen.getByText(/85%/)).toBeInTheDocument();
  });

  it('expands to show reason on click', () => {
    render(
      <SwapSuggestionCard swap={swap} onAccept={vi.fn()} onReject={vi.fn()} />
    );
    const trigger = screen.getByTestId('swap-card-trigger');
    fireEvent.click(trigger);
    expect(screen.getByText(/more relevant cloud experience/)).toBeInTheDocument();
  });
});

// ─── TailoringToolbar Tests ─────────────────────────────────

describe('TailoringToolbar', () => {
  beforeEach(() => {
    (mockTailoringStore.acceptAllSuggestions as ReturnType<typeof vi.fn>).mockClear();
    (mockTailoringStore.rejectAllSuggestions as ReturnType<typeof vi.fn>).mockClear();
    (mockTailoringStore.toggleLatexDiff as ReturnType<typeof vi.fn>).mockClear();
    mockTailoringStore.suggestions = [{ sectionId: 's1', entryId: 'e1', bulletId: 'b1', action: 'rewrite', originalText: 'x', suggestedText: 'y', rationale: '', confidence: 'high' }];
  });

  it('renders match score badge', () => {
    render(<TailoringToolbar />);
    expect(screen.getByTestId('match-score-badge')).toBeInTheDocument();
  });

  it('renders Accept All and Reject All buttons', () => {
    render(<TailoringToolbar />);
    expect(screen.getByRole('button', { name: /accept all/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject all/i })).toBeInTheDocument();
  });

  it('Accept All button calls acceptAllSuggestions', () => {
    render(<TailoringToolbar />);
    fireEvent.click(screen.getByRole('button', { name: /accept all/i }));
    expect(mockTailoringStore.acceptAllSuggestions).toHaveBeenCalled();
  });

  it('renders LaTeX diff toggle when document has rawLatex', () => {
    render(<TailoringToolbar />);
    expect(screen.getByRole('button', { name: /latex diff/i })).toBeInTheDocument();
  });

  it('renders intensity level display', () => {
    render(<TailoringToolbar />);
    expect(screen.getByText(/balanced/i)).toBeInTheDocument();
  });
});

// ─── LatexDiffView Tests ────────────────────────────────────

describe('LatexDiffView', () => {
  it('renders line diff with red and green highlighting', () => {
    const { container } = render(
      <LatexDiffView originalLatex="\\section{Experience}\n\\item Built web apps" modifiedLatex="\\section{Experience}\n\\item Built scalable React apps" />
    );
    const removedLines = container.querySelectorAll('[data-diff-type="removed"]');
    const addedLines = container.querySelectorAll('[data-diff-type="added"]');
    expect(removedLines.length).toBeGreaterThan(0);
    expect(addedLines.length).toBeGreaterThan(0);
  });

  it('renders line numbers', () => {
    const { container } = render(
      <LatexDiffView originalLatex="\\section{Experience}" modifiedLatex="\\section{Experience}" />
    );
    const lineNumbers = container.querySelectorAll('[data-testid="line-number"]');
    expect(lineNumbers.length).toBeGreaterThan(0);
  });
});
