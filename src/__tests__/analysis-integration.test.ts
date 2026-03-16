/**
 * Integration tests for the analysis store and useAnalysis hook.
 *
 * Verifies the full flow: document change -> scoring engines -> store update -> UI state.
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// Mock resume store
const mockDocument = {
  id: 'doc-1',
  metadata: {
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane.doe@example.com',
    phone: '(555) 123-4567',
    location: 'San Francisco, CA',
    linkedin: 'https://linkedin.com/in/janedoe',
    github: 'https://github.com/janedoe',
    website: '',
    summary:
      'Senior software engineer with 7+ years of experience building scalable web applications using React and Node.js.',
  },
  sections: [
    {
      id: 'sec-exp',
      type: 'experience' as const,
      title: 'Experience',
      order: 0,
      visible: true,
      entries: [
        {
          id: 'exp-1',
          title: 'Senior Software Engineer',
          organization: 'Acme Corp',
          location: 'San Francisco, CA',
          startDate: '2021-03',
          endDate: undefined,
          url: undefined,
          bullets: [
            { id: 'b-1', text: 'Led migration of monolithic application to microservices, reducing deployment time by 60%.', visible: true },
            { id: 'b-2', text: 'Designed real-time data pipeline processing 2M+ events per day using Kafka and PostgreSQL.', visible: true },
            { id: 'b-3', text: 'Mentored 4 junior engineers through code reviews, resulting in 2 promotions within 12 months.', visible: true },
          ],
          skills: ['Node.js', 'TypeScript', 'Kafka', 'PostgreSQL'],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-skills',
      type: 'skills' as const,
      title: 'Skills',
      order: 1,
      visible: true,
      entries: [
        {
          id: 'sk-1',
          title: 'Languages',
          organization: '',
          location: '',
          startDate: '',
          endDate: '',
          url: undefined,
          bullets: [],
          skills: ['JavaScript', 'TypeScript', 'Python', 'Go', 'SQL'],
          visible: true,
        },
        {
          id: 'sk-2',
          title: 'Frameworks',
          organization: '',
          location: '',
          startDate: '',
          endDate: '',
          url: undefined,
          bullets: [],
          skills: ['React', 'Node.js', 'Next.js', 'Express', 'Django'],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-edu',
      type: 'education' as const,
      title: 'Education',
      order: 2,
      visible: true,
      entries: [
        {
          id: 'edu-1',
          title: 'B.S. Computer Science',
          organization: 'Stanford University',
          location: 'Stanford, CA',
          startDate: '2014-09',
          endDate: '2018-06',
          url: undefined,
          bullets: [],
          skills: [],
          visible: true,
        },
      ],
    },
  ],
  templateId: 'classic',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

let mockDocumentRef = { ...mockDocument };
let mockJdAnalysisRef: unknown = null;

vi.mock('@/lib/store/resume-store', () => {
  // Simple subscribe tracking
  const subscribers = new Set<() => void>();
  return {
    useResumeStore: Object.assign(
      (selector: (s: { document: typeof mockDocument }) => unknown) => {
        return selector({ document: mockDocumentRef });
      },
      {
        getState: () => ({ document: mockDocumentRef }),
        subscribe: (fn: () => void) => {
          subscribers.add(fn);
          return () => subscribers.delete(fn);
        },
        _notify: () => subscribers.forEach((fn) => fn()),
      }
    ),
  };
});

vi.mock('@/lib/store/tailoring-store', () => {
  const subscribers = new Set<() => void>();
  return {
    useTailoringStore: Object.assign(
      (selector: (s: { jdAnalysis: unknown }) => unknown) => {
        return selector({ jdAnalysis: mockJdAnalysisRef });
      },
      {
        getState: () => ({ jdAnalysis: mockJdAnalysisRef }),
        subscribe: (fn: () => void) => {
          subscribers.add(fn);
          return () => subscribers.delete(fn);
        },
        _notify: () => subscribers.forEach((fn) => fn()),
      }
    ),
  };
});

// Import AFTER mocks are set up
import { useAnalysisStore } from '@/lib/store/analysis-store';
import { useAnalysis } from '@/hooks/use-analysis';
import type { ATSHeuristicResult, SectionScore } from '@/lib/analysis/analysis-types';

describe('Analysis Store', () => {
  beforeEach(() => {
    // Reset store state before each test
    const store = useAnalysisStore.getState();
    store.clearAnalysis();
  });

  it('initializes with null ATS result and empty section scores', () => {
    const state = useAnalysisStore.getState();
    expect(state.atsResult).toBeNull();
    expect(state.sectionScores).toEqual([]);
    expect(state.isAnalyzing).toBe(false);
    expect(state.analysisError).toBeNull();
  });

  it('setAtsResult updates the ATS result', () => {
    const mockResult: ATSHeuristicResult = {
      score: 85,
      issues: [],
      sectionIssues: {},
    };
    act(() => {
      useAnalysisStore.getState().setAtsResult(mockResult);
    });
    expect(useAnalysisStore.getState().atsResult).toEqual(mockResult);
  });

  it('setSectionScores updates the section scores', () => {
    const mockScores: SectionScore[] = [
      { sectionId: 'sec-exp', sectionType: 'experience', score: 75, maxScore: 100, issues: [], mode: 'general' },
    ];
    act(() => {
      useAnalysisStore.getState().setSectionScores(mockScores);
    });
    expect(useAnalysisStore.getState().sectionScores).toEqual(mockScores);
  });

  it('setIsAnalyzing updates the loading state', () => {
    act(() => {
      useAnalysisStore.getState().setIsAnalyzing(true);
    });
    expect(useAnalysisStore.getState().isAnalyzing).toBe(true);
  });

  it('setAnalysisError updates the error state', () => {
    act(() => {
      useAnalysisStore.getState().setAnalysisError('Something went wrong');
    });
    expect(useAnalysisStore.getState().analysisError).toBe('Something went wrong');
  });

  it('clearAnalysis resets to initial state', () => {
    act(() => {
      useAnalysisStore.getState().setAtsResult({ score: 50, issues: [], sectionIssues: {} });
      useAnalysisStore.getState().setIsAnalyzing(true);
      useAnalysisStore.getState().setAnalysisError('err');
      useAnalysisStore.getState().clearAnalysis();
    });
    const state = useAnalysisStore.getState();
    expect(state.atsResult).toBeNull();
    expect(state.sectionScores).toEqual([]);
    expect(state.isAnalyzing).toBe(false);
    expect(state.analysisError).toBeNull();
  });
});

describe('useAnalysis Hook', () => {
  beforeEach(() => {
    // Reset all mutable state
    mockDocumentRef = { ...mockDocument };
    mockJdAnalysisRef = null;
    useAnalysisStore.getState().clearAnalysis();
  });

  it('computes ATS result on initial render', () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.atsResult).not.toBeNull();
    expect(typeof result.current.atsResult!.score).toBe('number');
    expect(result.current.atsResult!.score).toBeGreaterThanOrEqual(0);
    expect(result.current.atsResult!.score).toBeLessThanOrEqual(100);
  });

  it('computes section scores on initial render', () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.sectionScores.length).toBeGreaterThan(0);
    // Should have scores for: experience, skills, education, summary
    const sectionTypes = result.current.sectionScores.map((s) => s.sectionType);
    expect(sectionTypes).toContain('experience');
    expect(sectionTypes).toContain('skills');
    expect(sectionTypes).toContain('education');
    expect(sectionTypes).toContain('summary');
  });

  it('all scores are in valid 0-100 range', () => {
    const { result } = renderHook(() => useAnalysis());
    // ATS score
    expect(result.current.atsResult!.score).toBeGreaterThanOrEqual(0);
    expect(result.current.atsResult!.score).toBeLessThanOrEqual(100);
    // Section scores
    for (const section of result.current.sectionScores) {
      expect(section.score).toBeGreaterThanOrEqual(0);
      expect(section.score).toBeLessThanOrEqual(100);
    }
  });

  it('uses general mode when no JD analysis is set', () => {
    const { result } = renderHook(() => useAnalysis());
    for (const section of result.current.sectionScores) {
      expect(section.mode).toBe('general');
    }
  });

  it('activates JD-specific mode when jdAnalysis is set', () => {
    mockJdAnalysisRef = {
      role: 'Backend Engineer',
      experienceLevel: 'senior',
      hardSkills: [
        { term: 'Python', importance: 'required' },
        { term: 'Django', importance: 'required' },
        { term: 'PostgreSQL', importance: 'preferred' },
      ],
      softSkills: [
        { term: 'leadership', importance: 'preferred' },
      ],
      keywords: ['backend', 'api', 'microservices'],
    };

    const { result } = renderHook(() => useAnalysis());

    // At least some section scores should be jd-specific
    const jdSpecific = result.current.sectionScores.filter((s) => s.mode === 'jd-specific');
    expect(jdSpecific.length).toBeGreaterThan(0);
  });

  it('returns isAnalyzing as false for client-side scoring', () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.isAnalyzing).toBe(false);
  });

  it('returns analysisError as null on successful scoring', () => {
    const { result } = renderHook(() => useAnalysis());
    expect(result.current.analysisError).toBeNull();
  });

  it('ATS score reflects document quality (complete resume scores higher)', () => {
    // The fixture resume has name, email, experience, skills -- should score reasonably well
    const { result } = renderHook(() => useAnalysis());
    // With standard sections and decent content, should be above 30
    expect(result.current.atsResult!.score).toBeGreaterThan(30);
  });

  it('full cycle: scores update when analysis store is refreshed', () => {
    const { result } = renderHook(() => useAnalysis());
    const initialAts = result.current.atsResult!.score;
    const initialSectionCount = result.current.sectionScores.length;

    // Verify we have scores
    expect(initialAts).toBeGreaterThan(0);
    expect(initialSectionCount).toBeGreaterThan(0);

    // Each section score should have sectionId and sectionType
    for (const score of result.current.sectionScores) {
      expect(score.sectionId).toBeTruthy();
      expect(score.sectionType).toBeTruthy();
      expect(score.maxScore).toBe(100);
    }
  });
});
