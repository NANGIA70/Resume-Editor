/**
 * Tests for the tailoring Zustand store.
 *
 * Verifies state management for the full tailoring lifecycle:
 * JD selection, suggestion tracking, accept/reject decisions,
 * batch operations, intensity changes, and state clearing.
 *
 * Uses mocked suggestion applier to isolate store logic from
 * document mutation concerns (tested separately).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from '@testing-library/react';

// Mock the suggestion applier before importing the store
vi.mock('@/lib/ai/suggestion-applier', () => ({
  applySuggestion: vi.fn((doc, _suggestion) => ({
    ...doc,
    updatedAt: new Date().toISOString(),
    _applied: true,
  })),
  revertSuggestion: vi.fn((doc, _suggestion) => ({
    ...doc,
    updatedAt: new Date().toISOString(),
    _reverted: true,
  })),
  applyAllSuggestions: vi.fn((doc, _suggestions) => ({
    ...doc,
    updatedAt: new Date().toISOString(),
    _allApplied: true,
  })),
}));

// Mock the resume store
vi.mock('@/lib/store/resume-store', () => ({
  useResumeStore: {
    getState: vi.fn(() => ({
      document: {
        id: 'doc-1',
        metadata: { firstName: 'Jane', lastName: 'Doe', email: 'j@e.com' },
        sections: [],
        templateId: 'classic',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      setDocument: vi.fn(),
    })),
  },
}));

import { useTailoringStore } from '@/lib/store/tailoring-store';
import type { BulletSuggestion, SwapSuggestion, TailoringResult } from '@/types/tailoring';
import type { JobDescription, JDAnalysis, MatchScoreBreakdown } from '@/types/job-description';

// --- Fixtures ---

function makeSuggestion(id: string, overrides?: Partial<BulletSuggestion>): BulletSuggestion {
  return {
    sectionId: 'sec-exp',
    entryId: 'entry-1',
    bulletId: `bullet-${id}`,
    action: 'rewrite',
    originalText: `Original text ${id}`,
    suggestedText: `Suggested text ${id}`,
    rationale: `Reason ${id}`,
    confidence: 'high',
    ...overrides,
  };
}

function makeJd(): JobDescription {
  return {
    id: 'jd-1',
    label: 'Senior SWE at Stripe',
    content: 'We are looking for a senior engineer...',
    keywords: ['python', 'kubernetes'],
    analysis: null,
    companyName: 'Stripe',
    roleTitle: 'Senior SWE',
    url: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archived: false,
  };
}

function makeMatchScore(): MatchScoreBreakdown {
  return {
    overall: 72,
    breakdown: {
      hardSkills: { score: 80, matched: 4, total: 5, details: [] },
      softSkills: { score: 60, matched: 3, total: 5, details: [] },
      keywords: { score: 70, matched: 7, total: 10, details: [] },
      structure: { score: 75, matched: 3, total: 4, details: [] },
    },
  };
}

function makeTailoringResult(): {
  suggestions: BulletSuggestion[];
  swapSuggestions: SwapSuggestion[];
  matchScore: MatchScoreBreakdown;
  warnings: string[];
} {
  return {
    suggestions: [
      makeSuggestion('1'),
      makeSuggestion('2'),
      makeSuggestion('3'),
    ],
    swapSuggestions: [],
    matchScore: makeMatchScore(),
    warnings: [],
  };
}

// --- Tests ---

describe('tailoring store', () => {
  beforeEach(() => {
    // Reset the store to initial state before each test
    act(() => {
      useTailoringStore.getState().clearTailoring();
    });
    vi.clearAllMocks();
  });

  describe('initial state', () => {
    it('should have clean initial state', () => {
      const state = useTailoringStore.getState();

      expect(state.currentJd).toBeNull();
      expect(state.jdKeywords).toEqual([]);
      expect(state.jdAnalysis).toBeNull();
      expect(state.suggestions).toEqual([]);
      expect(state.swapSuggestions).toEqual([]);
      expect(state.matchScore).toBeNull();
      expect(state.suggestionDecisions).toEqual({});
      expect(state.tailoringIntensity).toBe('keyword');
      expect(state.isTailoring).toBe(false);
      expect(state.tailoringError).toBeNull();
      expect(state.showLatexDiff).toBe(false);
    });
  });

  describe('setCurrentJd', () => {
    it('should set JD and clear previous suggestions/decisions', () => {
      const store = useTailoringStore.getState();

      // Set some suggestions first
      act(() => {
        store.setTailoringResult(makeTailoringResult());
      });

      const jd = makeJd();
      act(() => {
        useTailoringStore.getState().setCurrentJd(jd);
      });

      const state = useTailoringStore.getState();
      expect(state.currentJd).toEqual(jd);
      expect(state.suggestions).toEqual([]);
      expect(state.swapSuggestions).toEqual([]);
      expect(state.suggestionDecisions).toEqual({});
      expect(state.matchScore).toBeNull();
    });
  });

  describe('setJdKeywords', () => {
    it('should update keyword tags', () => {
      act(() => {
        useTailoringStore.getState().setJdKeywords(['python', 'react', 'aws']);
      });

      expect(useTailoringStore.getState().jdKeywords).toEqual([
        'python',
        'react',
        'aws',
      ]);
    });
  });

  describe('setJdAnalysis', () => {
    it('should store analysis result', () => {
      const analysis: JDAnalysis = {
        hardSkills: [{ term: 'Python', importance: 'required', context: 'Required skill' }],
        softSkills: [],
        keywords: ['distributed systems'],
        experienceLevel: 'senior',
        educationRequirements: [],
        industryTerms: [],
        priorities: [],
      };

      act(() => {
        useTailoringStore.getState().setJdAnalysis(analysis);
      });

      expect(useTailoringStore.getState().jdAnalysis).toEqual(analysis);
    });
  });

  describe('setTailoringResult', () => {
    it('should store suggestions and initialize all decisions as pending', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      const state = useTailoringStore.getState();
      expect(state.suggestions).toHaveLength(3);
      expect(state.swapSuggestions).toEqual([]);
      expect(state.matchScore).toEqual(makeMatchScore());

      // All decisions should be pending
      expect(Object.keys(state.suggestionDecisions)).toHaveLength(3);
      for (const key of Object.keys(state.suggestionDecisions)) {
        expect(state.suggestionDecisions[key]).toBe('pending');
      }
    });
  });

  describe('acceptSuggestion', () => {
    it('should change decision to accepted', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      // Get the suggestion key (sectionId:entryId:bulletId)
      const key = 'sec-exp:entry-1:bullet-1';

      act(() => {
        useTailoringStore.getState().acceptSuggestion(key);
      });

      const state = useTailoringStore.getState();
      expect(state.suggestionDecisions[key]).toBe('accepted');
    });
  });

  describe('rejectSuggestion', () => {
    it('should change decision to rejected', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      const key = 'sec-exp:entry-1:bullet-2';

      act(() => {
        useTailoringStore.getState().rejectSuggestion(key);
      });

      const state = useTailoringStore.getState();
      expect(state.suggestionDecisions[key]).toBe('rejected');
    });

    it('should revert previously accepted suggestion', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      const key = 'sec-exp:entry-1:bullet-1';

      // First accept
      act(() => {
        useTailoringStore.getState().acceptSuggestion(key);
      });
      expect(useTailoringStore.getState().suggestionDecisions[key]).toBe('accepted');

      // Then reject (should revert)
      act(() => {
        useTailoringStore.getState().rejectSuggestion(key);
      });
      expect(useTailoringStore.getState().suggestionDecisions[key]).toBe('rejected');
    });
  });

  describe('acceptAllSuggestions', () => {
    it('should mark all pending suggestions as accepted', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      act(() => {
        useTailoringStore.getState().acceptAllSuggestions();
      });

      const state = useTailoringStore.getState();
      for (const key of Object.keys(state.suggestionDecisions)) {
        expect(state.suggestionDecisions[key]).toBe('accepted');
      }
    });

    it('should not change already rejected suggestions', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      // Reject one first
      const key = 'sec-exp:entry-1:bullet-1';
      act(() => {
        useTailoringStore.getState().rejectSuggestion(key);
      });

      // Accept all (should only change pending ones)
      act(() => {
        useTailoringStore.getState().acceptAllSuggestions();
      });

      const state = useTailoringStore.getState();
      expect(state.suggestionDecisions[key]).toBe('rejected');
    });
  });

  describe('rejectAllSuggestions', () => {
    it('should mark all pending suggestions as rejected', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      act(() => {
        useTailoringStore.getState().rejectAllSuggestions();
      });

      const state = useTailoringStore.getState();
      for (const key of Object.keys(state.suggestionDecisions)) {
        expect(state.suggestionDecisions[key]).toBe('rejected');
      }
    });
  });

  describe('setIntensity', () => {
    it('should set intensity level and clear suggestions', () => {
      const result = makeTailoringResult();

      act(() => {
        useTailoringStore.getState().setTailoringResult(result);
      });

      expect(useTailoringStore.getState().suggestions).toHaveLength(3);

      act(() => {
        useTailoringStore.getState().setIntensity('balanced');
      });

      const state = useTailoringStore.getState();
      expect(state.tailoringIntensity).toBe('balanced');
      expect(state.suggestions).toEqual([]);
      expect(state.swapSuggestions).toEqual([]);
      expect(state.suggestionDecisions).toEqual({});
      expect(state.matchScore).toBeNull();
    });
  });

  describe('setIsTailoring and setTailoringError', () => {
    it('should set loading state', () => {
      act(() => {
        useTailoringStore.getState().setIsTailoring(true);
      });
      expect(useTailoringStore.getState().isTailoring).toBe(true);

      act(() => {
        useTailoringStore.getState().setIsTailoring(false);
      });
      expect(useTailoringStore.getState().isTailoring).toBe(false);
    });

    it('should set error message', () => {
      act(() => {
        useTailoringStore.getState().setTailoringError('API rate limited');
      });
      expect(useTailoringStore.getState().tailoringError).toBe('API rate limited');

      act(() => {
        useTailoringStore.getState().setTailoringError(null);
      });
      expect(useTailoringStore.getState().tailoringError).toBeNull();
    });
  });

  describe('toggleLatexDiff', () => {
    it('should toggle showLatexDiff boolean', () => {
      expect(useTailoringStore.getState().showLatexDiff).toBe(false);

      act(() => {
        useTailoringStore.getState().toggleLatexDiff();
      });
      expect(useTailoringStore.getState().showLatexDiff).toBe(true);

      act(() => {
        useTailoringStore.getState().toggleLatexDiff();
      });
      expect(useTailoringStore.getState().showLatexDiff).toBe(false);
    });
  });

  describe('clearTailoring', () => {
    it('should reset all tailoring state to initial values', () => {
      // Set up various state
      const jd = makeJd();
      const result = makeTailoringResult();

      act(() => {
        const store = useTailoringStore.getState();
        store.setCurrentJd(jd);
        store.setTailoringResult(result);
        store.setIsTailoring(true);
        store.setTailoringError('Some error');
        store.toggleLatexDiff();
        store.setIntensity('balanced');
      });

      // Now clear
      act(() => {
        useTailoringStore.getState().clearTailoring();
      });

      const state = useTailoringStore.getState();
      expect(state.currentJd).toBeNull();
      expect(state.jdKeywords).toEqual([]);
      expect(state.jdAnalysis).toBeNull();
      expect(state.suggestions).toEqual([]);
      expect(state.swapSuggestions).toEqual([]);
      expect(state.matchScore).toBeNull();
      expect(state.suggestionDecisions).toEqual({});
      expect(state.tailoringIntensity).toBe('keyword');
      expect(state.isTailoring).toBe(false);
      expect(state.tailoringError).toBeNull();
      expect(state.showLatexDiff).toBe(false);
    });
  });
});
