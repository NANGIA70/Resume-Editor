/**
 * Tests for match score UI components.
 *
 * Covers: MatchScoreBadge (display, color, click to expand),
 * and MatchScoreBreakdown (category scores, matched/missing terms).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MatchScoreBadge } from '@/components/tailoring/match-score-badge';
import { MatchScoreBreakdown } from '@/components/tailoring/match-score-breakdown';
import type { MatchScoreBreakdown as MatchScoreBreakdownType } from '@/types/job-description';

// ─── Mock stores ──────────────────────────────────────────────

const mockTailoringStore: Record<string, unknown> = {
  matchScore: null,
  jdAnalysis: null,
  suggestions: [],
};

vi.mock('@/lib/store/tailoring-store', () => ({
  useTailoringStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector(mockTailoringStore),
}));

const mockResumeStore: Record<string, unknown> = {
  document: {
    metadata: { firstName: 'John', lastName: 'Doe', email: '', phone: '', summary: 'Full stack developer' },
    sections: [
      {
        id: 's1',
        type: 'experience',
        title: 'Experience',
        entries: [
          {
            id: 'e1',
            title: 'Dev',
            organization: 'Corp',
            location: '',
            startDate: '',
            endDate: '',
            bullets: [{ id: 'b1', text: 'Built React apps', visible: true }],
            skills: ['react', 'typescript'],
            visible: true,
          },
        ],
        visible: true,
      },
    ],
    templateId: 'classic',
  },
};

vi.mock('@/lib/store/resume-store', () => ({
  useResumeStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector(mockResumeStore),
}));

vi.mock('@/lib/ai/match-score', () => ({
  computeMatchScore: vi.fn(() => ({
    overall: 73,
    breakdown: {
      hardSkills: { score: 80, matched: 4, total: 5, details: [{ term: 'React', found: true, importance: 'required' }, { term: 'Python', found: false, importance: 'required' }] },
      softSkills: { score: 60, matched: 3, total: 5, details: [{ term: 'Leadership', found: true, importance: 'preferred' }] },
      keywords: { score: 70, matched: 7, total: 10, details: [{ term: 'agile', found: true, importance: 'preferred' }] },
      structure: { score: 85, matched: 5, total: 6, details: [] },
    },
  })),
}));

// ─── Helper to build a breakdown object ──────────────────────

function makeBreakdown(overall = 73): MatchScoreBreakdownType {
  return {
    overall,
    breakdown: {
      hardSkills: {
        score: 80,
        matched: 4,
        total: 5,
        details: [
          { term: 'React', found: true, importance: 'required' },
          { term: 'TypeScript', found: true, importance: 'required' },
          { term: 'Python', found: false, importance: 'required' },
          { term: 'Docker', found: true, importance: 'preferred' },
          { term: 'GraphQL', found: false, importance: 'nice-to-have' },
        ],
      },
      softSkills: {
        score: 60,
        matched: 3,
        total: 5,
        details: [
          { term: 'Leadership', found: true, importance: 'preferred' },
          { term: 'Communication', found: true, importance: 'required' },
          { term: 'Teamwork', found: false, importance: 'preferred' },
        ],
      },
      keywords: {
        score: 70,
        matched: 7,
        total: 10,
        details: [
          { term: 'agile', found: true, importance: 'preferred' },
          { term: 'microservices', found: false, importance: 'preferred' },
        ],
      },
      structure: {
        score: 85,
        matched: 5,
        total: 6,
        details: [
          { term: 'Experience section', found: true, importance: 'required' },
          { term: 'Skills section', found: false, importance: 'required' },
        ],
      },
    },
  };
}

// ─── MatchScoreBadge Tests ──────────────────────────────────

describe('MatchScoreBadge', () => {
  beforeEach(() => {
    mockTailoringStore.matchScore = makeBreakdown(73);
    mockTailoringStore.jdAnalysis = { hardSkills: [{ term: 'React', importance: 'required', context: '' }], softSkills: [], keywords: [], experienceLevel: 'senior', educationRequirements: [], industryTerms: [], priorities: [] };
  });

  it('renders score text with percentage', () => {
    render(<MatchScoreBadge />);
    // Score is now rendered via AnimatedCounter in a separate span
    expect(screen.getByTestId('animated-counter')).toHaveTextContent('73');
    expect(screen.getByTestId('match-score-badge')).toHaveTextContent(/% match/);
  });

  it('renders green background for score > 70', () => {
    mockTailoringStore.matchScore = makeBreakdown(75);
    const { container } = render(<MatchScoreBadge />);
    const badge = container.querySelector('[data-testid="match-score-badge"]');
    expect(badge).toBeTruthy();
    expect(badge!.className).toMatch(/green|emerald/);
  });

  it('renders yellow background for score 40-70', () => {
    mockTailoringStore.matchScore = makeBreakdown(55);
    const { container } = render(<MatchScoreBadge />);
    const badge = container.querySelector('[data-testid="match-score-badge"]');
    expect(badge).toBeTruthy();
    expect(badge!.className).toMatch(/yellow|amber/);
  });

  it('renders red background for score < 40', () => {
    mockTailoringStore.matchScore = makeBreakdown(25);
    const { container } = render(<MatchScoreBadge />);
    const badge = container.querySelector('[data-testid="match-score-badge"]');
    expect(badge).toBeTruthy();
    expect(badge!.className).toMatch(/red/);
  });

  it('clicking badge toggles breakdown visibility', () => {
    render(<MatchScoreBadge />);
    const badge = screen.getByTestId('match-score-badge');

    // Breakdown should not be visible initially
    expect(screen.queryByTestId('match-score-breakdown')).not.toBeInTheDocument();

    // Click to open
    fireEvent.click(badge);
    expect(screen.getByTestId('match-score-breakdown')).toBeInTheDocument();

    // Click to close
    fireEvent.click(badge);
    expect(screen.queryByTestId('match-score-breakdown')).not.toBeInTheDocument();
  });

  it('shows placeholder when no JD analysis is available', () => {
    mockTailoringStore.jdAnalysis = null;
    mockTailoringStore.matchScore = null;
    render(<MatchScoreBadge />);
    expect(screen.getByText(/no jd/i)).toBeInTheDocument();
  });
});

// ─── MatchScoreBreakdown Tests ──────────────────────────────

describe('MatchScoreBreakdown', () => {
  const breakdown = makeBreakdown(73);

  it('renders all 4 category scores', () => {
    render(<MatchScoreBreakdown breakdown={breakdown} isOpen={true} />);
    expect(screen.getByText(/hard skills/i)).toBeInTheDocument();
    expect(screen.getByText(/soft skills/i)).toBeInTheDocument();
    expect(screen.getByText(/keywords/i)).toBeInTheDocument();
    expect(screen.getByText(/structure/i)).toBeInTheDocument();
  });

  it('renders category percentage scores', () => {
    render(<MatchScoreBreakdown breakdown={breakdown} isOpen={true} />);
    expect(screen.getByText(/80%/)).toBeInTheDocument(); // hard skills
    expect(screen.getByText(/60%/)).toBeInTheDocument(); // soft skills
    expect(screen.getByText(/70%/)).toBeInTheDocument(); // keywords
    expect(screen.getByText(/85%/)).toBeInTheDocument(); // structure
  });

  it('renders matched terms with found styling', () => {
    render(<MatchScoreBreakdown breakdown={breakdown} isOpen={true} />);
    const reactBadge = screen.getByText('React');
    expect(reactBadge).toBeInTheDocument();
  });

  it('renders missing terms with not-found styling', () => {
    render(<MatchScoreBreakdown breakdown={breakdown} isOpen={true} />);
    const pythonBadge = screen.getByText('Python');
    expect(pythonBadge).toBeInTheDocument();
  });

  it('does not render content when isOpen is false', () => {
    render(<MatchScoreBreakdown breakdown={breakdown} isOpen={false} />);
    expect(screen.queryByText(/hard skills/i)).not.toBeInTheDocument();
  });

  it('shows matched count out of total', () => {
    render(<MatchScoreBreakdown breakdown={breakdown} isOpen={true} />);
    // Hard skills: 4/5 matched (from the breakdown)
    expect(screen.getByText(/4.*\/.*5/)).toBeInTheDocument();
  });
});
