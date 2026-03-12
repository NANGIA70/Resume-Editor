// @vitest-environment node
/**
 * Tailoring Validator Tests
 *
 * Tests the post-processing validator that catches hallucinated content,
 * out-of-scope suggestions, and invalid references in tailoring results.
 */
import { describe, it, expect } from 'vitest';
import { validateTailoringResult } from '@/lib/ai/tailoring-validator';
import type { ResumeDocument } from '@/types/resume';
import type { ExperienceBankEntry } from '@/types/experience-bank';
import type { TailoringResult, BulletSuggestion, SwapSuggestion } from '@/types/tailoring';
import type { IntensityLevel, MatchScoreBreakdown } from '@/types/job-description';

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

/** A minimal resume document for testing */
const mockDocument: ResumeDocument = {
  id: 'doc-1',
  metadata: {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
  },
  sections: [
    {
      id: 'sec-exp',
      type: 'experience',
      title: 'Experience',
      order: 0,
      visible: true,
      entries: [
        {
          id: 'entry-1',
          title: 'Software Engineer',
          organization: 'TechCo',
          bullets: [
            { id: 'bullet-1', text: 'Built APIs', visible: true },
            { id: 'bullet-2', text: 'Led team', visible: true },
          ],
          skills: ['typescript'],
          visible: true,
        },
        {
          id: 'entry-2',
          title: 'Junior Developer',
          organization: 'StartupCo',
          bullets: [
            { id: 'bullet-3', text: 'Frontend work', visible: true },
          ],
          skills: ['react'],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-edu',
      type: 'education',
      title: 'Education',
      order: 1,
      visible: true,
      entries: [
        {
          id: 'entry-edu-1',
          title: 'BS Computer Science',
          organization: 'State University',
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

/** Mock bank entries */
const mockBankEntries: ExperienceBankEntry[] = [
  {
    id: 'bank-1',
    category: 'job',
    title: 'ML Engineer',
    organization: 'AI Corp',
    bullets: [{ id: 'bb-1', text: 'Trained models', skills: ['python'] }],
    skills: ['python', 'tensorflow'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archived: false,
  },
  {
    id: 'bank-2',
    category: 'project',
    title: 'Data Pipeline',
    bullets: [{ id: 'bb-2', text: 'Built pipeline', skills: ['spark'] }],
    skills: ['spark', 'python'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archived: false,
  },
];

/** A mock MatchScoreBreakdown */
const mockMatchScore: MatchScoreBreakdown = {
  overall: 75,
  breakdown: {
    hardSkills: { score: 80, matched: 4, total: 5, details: [] },
    softSkills: { score: 70, matched: 2, total: 3, details: [] },
    keywords: { score: 75, matched: 6, total: 8, details: [] },
    structure: { score: 90, matched: 3, total: 3, details: [] },
  },
};

/** Helper to create a valid BulletSuggestion */
function makeSuggestion(overrides?: Partial<BulletSuggestion>): BulletSuggestion {
  return {
    sectionId: 'sec-exp',
    entryId: 'entry-1',
    bulletId: 'bullet-1',
    action: 'rewrite',
    originalText: 'Built APIs',
    suggestedText: 'Built RESTful APIs serving 10M requests/day',
    rationale: 'Added RESTful keyword from JD',
    sourceId: 'bullet-1',
    keywordsIncorporated: ['RESTful'],
    confidence: 'high',
    ...overrides,
  };
}

/** Helper to create a valid SwapSuggestion */
function makeSwap(overrides?: Partial<SwapSuggestion>): SwapSuggestion {
  return {
    sectionId: 'sec-exp',
    currentEntryId: 'entry-2',
    suggestedBankEntryId: 'bank-1',
    reason: 'Bank entry is more relevant to JD',
    relevanceScore: 0.85,
    ...overrides,
  };
}

/** Helper to create a valid TailoringResult */
function makeResult(overrides?: Partial<TailoringResult>): TailoringResult {
  return {
    suggestions: [makeSuggestion()],
    swapSuggestions: [],
    matchScore: mockMatchScore,
    warnings: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('validateTailoringResult', () => {
  it('returns valid: true for a correct TailoringResult', () => {
    const result = makeResult();
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  it('returns valid: true for empty suggestions array', () => {
    const result = makeResult({ suggestions: [], swapSuggestions: [] });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  // --- Structural integrity ---

  it('returns error for non-existent sectionId', () => {
    const result = makeResult({
      suggestions: [makeSuggestion({ sectionId: 'sec-nonexistent' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('sectionId') && e.includes('not found'))).toBe(true);
  });

  it('returns error for non-existent entryId', () => {
    const result = makeResult({
      suggestions: [makeSuggestion({ entryId: 'entry-nonexistent' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('entryId') && e.includes('not found'))).toBe(true);
  });

  it('returns error for non-existent bulletId on rewrite action', () => {
    const result = makeResult({
      suggestions: [makeSuggestion({ bulletId: 'bullet-nonexistent' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('bulletId') && e.includes('not found'))).toBe(true);
  });

  it('does not check bulletId for add actions (bulletId is null)', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({
          bulletId: null,
          action: 'add',
          originalText: '',
          suggestedText: 'New bullet',
          sourceId: 'bullet-1',
        }),
      ],
    });
    // balanced level allows add
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'balanced');

    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  // --- Keyword level scope enforcement ---

  it('returns error for add action at keyword level', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({
          action: 'add',
          bulletId: null,
          originalText: '',
          suggestedText: 'New bullet',
        }),
      ],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('"add" not allowed') && e.includes('keyword'))).toBe(true);
  });

  it('returns error for remove action at keyword level', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({
          action: 'remove',
          suggestedText: '',
        }),
      ],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('"remove" not allowed') && e.includes('keyword'))).toBe(true);
  });

  it('allows rewrite action at keyword level', () => {
    const result = makeResult({
      suggestions: [makeSuggestion({ action: 'rewrite' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(true);
  });

  it('allows keep action at keyword level', () => {
    const result = makeResult({
      suggestions: [makeSuggestion({ action: 'keep' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(true);
  });

  // --- Minor level scope enforcement ---

  it('allows add action at minor level (for bullet splitting)', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({
          action: 'add',
          bulletId: null,
          originalText: '',
          suggestedText: 'Split bullet',
          sourceId: 'bullet-1',
        }),
      ],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'minor');

    expect(validation.valid).toBe(true);
  });

  // --- Balanced/restart level scope enforcement ---

  it('warns when balanced level add action has no sourceId', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({
          action: 'add',
          bulletId: null,
          originalText: '',
          suggestedText: 'New content',
          sourceId: undefined,
        }),
      ],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'balanced');

    expect(validation.valid).toBe(true); // warnings don't fail validation
    expect(validation.warnings.some((w) => w.includes('sourceId'))).toBe(true);
  });

  it('does not warn when balanced level add action has sourceId', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({
          action: 'add',
          bulletId: null,
          originalText: '',
          suggestedText: 'New content',
          sourceId: 'bank-1',
        }),
      ],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'balanced');

    expect(validation.valid).toBe(true);
    expect(validation.warnings).toHaveLength(0);
  });

  // --- Swap suggestion validation ---

  it('validates swap suggestions at balanced level', () => {
    const result = makeResult({
      swapSuggestions: [makeSwap()],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'balanced');

    expect(validation.valid).toBe(true);
  });

  it('returns error for swap with non-existent bank entry', () => {
    const result = makeResult({
      swapSuggestions: [makeSwap({ suggestedBankEntryId: 'bank-nonexistent' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'balanced');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('suggestedBankEntryId') && e.includes('not found'))).toBe(true);
  });

  it('returns error for swap with non-existent currentEntryId', () => {
    const result = makeResult({
      swapSuggestions: [makeSwap({ currentEntryId: 'entry-nonexistent' })],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'balanced');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('currentEntryId') && e.includes('not found'))).toBe(true);
  });

  it('returns error for swap suggestions at keyword level', () => {
    const result = makeResult({
      swapSuggestions: [makeSwap()],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('swap suggestions not allowed'))).toBe(true);
  });

  it('returns error for swap suggestions at minor level', () => {
    const result = makeResult({
      swapSuggestions: [makeSwap()],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'minor');

    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('swap suggestions not allowed'))).toBe(true);
  });

  it('allows swap suggestions at restart level', () => {
    const result = makeResult({
      swapSuggestions: [makeSwap()],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'restart');

    expect(validation.valid).toBe(true);
  });

  // --- Multiple errors ---

  it('collects multiple errors from multiple invalid suggestions', () => {
    const result = makeResult({
      suggestions: [
        makeSuggestion({ sectionId: 'bad-sec' }),
        makeSuggestion({ entryId: 'bad-entry' }),
        makeSuggestion({ bulletId: 'bad-bullet' }),
      ],
    });
    const validation = validateTailoringResult(result, mockDocument, mockBankEntries, 'keyword');

    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBeGreaterThanOrEqual(3);
  });
});
