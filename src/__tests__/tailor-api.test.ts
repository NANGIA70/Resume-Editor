// @vitest-environment node
/**
 * Tailor API Route Tests
 *
 * Tests the POST /api/tailor endpoint with mocked tailoring service.
 * Verifies request validation, happy path, and error handling.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { TailoringResult } from '@/types/tailoring';
import type { MatchScoreBreakdown } from '@/types/job-description';

// Mock requireAuth to return a valid session
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: 'test-user-id', name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Mock the tailoring service
vi.mock('@/lib/ai/tailoring-service', () => ({
  tailorResume: vi.fn(),
}));

import { tailorResume } from '@/lib/ai/tailoring-service';

/** A mock MatchScoreBreakdown */
const mockMatchScore: MatchScoreBreakdown = {
  overall: 78,
  breakdown: {
    hardSkills: { score: 80, matched: 4, total: 5, details: [] },
    softSkills: { score: 70, matched: 2, total: 3, details: [] },
    keywords: { score: 75, matched: 6, total: 8, details: [] },
    structure: { score: 90, matched: 3, total: 3, details: [] },
  },
};

/** A mock TailoringResult */
const mockTailoringResult: TailoringResult = {
  suggestions: [
    {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: 'bullet-1',
      action: 'rewrite',
      originalText: 'Built APIs',
      suggestedText: 'Built RESTful APIs serving 10M requests/day',
      rationale: 'Incorporated RESTful keyword from JD',
      sourceId: 'bullet-1',
      keywordsIncorporated: ['RESTful'],
      confidence: 'high',
    },
  ],
  swapSuggestions: [],
  matchScore: mockMatchScore,
  warnings: [],
};

/** Helper to create a valid request body */
function makeValidBody(overrides?: Record<string, unknown>) {
  return {
    document: {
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
              ],
              skills: ['typescript'],
              visible: true,
            },
          ],
        },
      ],
      templateId: 'classic',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    jdAnalysis: {
      hardSkills: [
        { term: 'TypeScript', importance: 'required', context: 'Required' },
      ],
      softSkills: [],
      keywords: ['typescript', 'api'],
      experienceLevel: 'senior',
      educationRequirements: [],
      industryTerms: [],
      priorities: [
        { category: 'technical skills', weight: 0.5 },
        { category: 'experience', weight: 0.5 },
      ],
    },
    jdContent: 'Looking for a senior engineer with TypeScript and API experience.',
    intensity: 'keyword',
    ...overrides,
  };
}

/** Helper to create a Request */
function makeRequest(body: unknown) {
  return new Request('http://localhost:3000/api/tailor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// --- Tests ---

describe('POST /api/tailor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with TailoringResult on success', async () => {
    vi.mocked(tailorResume).mockResolvedValue(mockTailoringResult);

    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(makeValidBody());
    const response = await POST(request);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.suggestions).toHaveLength(1);
    expect(body.suggestions[0].action).toBe('rewrite');
    expect(body.matchScore.overall).toBe(78);
  });

  it('calls tailorResume with correct parameters', async () => {
    vi.mocked(tailorResume).mockResolvedValue(mockTailoringResult);

    const { POST } = await import('@/app/api/tailor/route');
    const requestBody = makeValidBody();
    const request = makeRequest(requestBody);
    await POST(request);

    expect(tailorResume).toHaveBeenCalledTimes(1);
    const callArg = vi.mocked(tailorResume).mock.calls[0][0];
    expect(callArg.intensity).toBe('keyword');
    expect(callArg.document.id).toBe('doc-1');
    expect(callArg.jdContent).toContain('senior engineer');
  });

  it('returns 400 for invalid intensity level', async () => {
    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(makeValidBody({ intensity: 'extreme' }));
    const response = await POST(request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe('Validation failed');
  });

  it('returns 400 for missing jdContent', async () => {
    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(makeValidBody({ jdContent: '' }));
    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it('returns 400 for invalid document (missing metadata)', async () => {
    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(
      makeValidBody({
        document: { id: 'doc-1', sections: [], templateId: 'classic' },
      })
    );
    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it('returns 502 for Claude API failure', async () => {
    vi.mocked(tailorResume).mockRejectedValue(new Error('Tailoring failed: API timeout'));

    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(makeValidBody());
    const response = await POST(request);

    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error).toBe('AI tailoring service error');
  });

  it('returns 502 for invalid JSON from Claude', async () => {
    vi.mocked(tailorResume).mockRejectedValue(
      new Error('Claude returned invalid JSON for tailoring result')
    );

    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(makeValidBody());
    const response = await POST(request);

    expect(response.status).toBe(502);
  });

  it('accepts balanced level with bank entries', async () => {
    vi.mocked(tailorResume).mockResolvedValue({
      ...mockTailoringResult,
      swapSuggestions: [
        {
          sectionId: 'sec-exp',
          currentEntryId: 'entry-1',
          suggestedBankEntryId: 'bank-1',
          reason: 'More relevant',
          relevanceScore: 0.85,
        },
      ],
    });

    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(
      makeValidBody({
        intensity: 'balanced',
        bankEntries: [
          {
            id: 'bank-1',
            category: 'job',
            title: 'ML Engineer',
            bullets: [{ id: 'bb-1', text: 'Trained models', skills: ['python'] }],
            skills: ['python'],
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
            archived: false,
          },
        ],
      })
    );
    const response = await POST(request);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.swapSuggestions).toHaveLength(1);
  });

  it('accepts restart level with bank entries', async () => {
    vi.mocked(tailorResume).mockResolvedValue(mockTailoringResult);

    const { POST } = await import('@/app/api/tailor/route');
    const request = makeRequest(
      makeValidBody({
        intensity: 'restart',
        bankEntries: [
          {
            id: 'bank-1',
            category: 'job',
            title: 'ML Engineer',
            bullets: [],
            skills: ['python'],
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
            archived: false,
          },
        ],
      })
    );
    const response = await POST(request);

    expect(response.status).toBe(200);
  });
});
