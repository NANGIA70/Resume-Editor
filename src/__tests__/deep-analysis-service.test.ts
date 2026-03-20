// @vitest-environment node
/**
 * Deep Analysis Service Tests
 *
 * Tests the multi-persona analysis pipeline:
 * - 4 parallel persona calls via Promise.allSettled
 * - Synthesis call combining all persona reviews
 * - Graceful handling of individual persona failures
 * - API route auth, validation, and happy path
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock auth helpers for API route tests
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: 'test-user-id', name: 'Test', email: 'test@test.com' } },
    error: null,
  }),
}));

// Mock getAnthropicClientForUser for API route tests
vi.mock('@/lib/ai/client', () => ({
  getAnthropicClientForUser: vi.fn(),
}));

// Mock runDeepAnalysis for API route tests
vi.mock('@/lib/ai/deep-analysis-service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/ai/deep-analysis-service')>();
  return {
    ...actual,
    runDeepAnalysis: vi.fn(actual.runDeepAnalysis),
  };
});

/** Helper to create a mock persona review response matching new structured types */
function makePersonaResponse(persona: string, score: number) {
  const baseFields = { persona, score, summary: `Summary from ${persona}` };

  let body: Record<string, unknown>;
  switch (persona) {
    case 'Recruiter':
      body = {
        ...baseFields,
        sixSecondImpression: 'Strong header, clear layout',
        titleAlignment: { jdTitle: 'Senior Engineer', resumeTitle: 'Software Engineer', aligned: false, suggestion: 'Add Senior prefix' },
        seniorityCalibration: { jdLevel: 'senior', resumeLevel: 'mid', match: false, note: 'Needs more leadership signals' },
        rejectionSignals: [],
        keywordDensity: { present: ['TypeScript'], missing: ['Kubernetes'], density: '50%' },
        passDecision: { pass: true, reasoning: 'Meets minimum bar' },
      };
      break;
    case 'Hiring Manager':
      body = {
        ...baseFields,
        responsibilityMapping: [{ jdResponsibility: 'Lead team', resumeEvidence: null, gapSeverity: 'missing' }],
        impactAssessment: [{ bulletId: 'b1', originalText: 'Built APIs', impactLevel: 'medium', note: 'Add scale metrics' }],
        levelCalibration: { jdLevel: 'senior', signals: ['IC work'], match: false },
        collaborationSignals: ['Cross-team work'],
        redFlags: [],
      };
      break;
    case 'Domain Expert':
      body = {
        ...baseFields,
        detectedRoleType: 'SWE',
        roleSpecificEvaluation: [{ criterion: 'System design', rating: 'adequate', evidence: 'Built microservices' }],
        technicalDepthAssessment: [{ skill: 'TypeScript', depth: 'proficient', evidence: 'Used in 3 projects' }],
        domainGaps: ['No distributed systems experience'],
      };
      break;
    case 'ATS':
      body = {
        ...baseFields,
        keywordMap: [{ jdKeyword: 'TypeScript', status: 'exact_match', location: 'Skills section', variants: [] }],
        formatCompliance: {
          sectionHeaders: { standard: true, issues: [] },
          dateFormats: { consistent: true, issues: [] },
          parsability: { score: 95, issues: [] },
        },
        keywordsBySection: { Skills: ['TypeScript'] },
        missingCriticalKeywords: ['Kubernetes'],
      };
      break;
    default:
      body = baseFields;
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(body),
      },
    ],
  };
}

/** Helper to create a mock synthesis response */
function makeSynthesisResponse() {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify({
          summary: 'Combined summary from all personas',
          prioritizedImprovements: ['Improvement 1', 'Improvement 2'],
          perfectVersions: [
            {
              originalBullet: 'Built APIs',
              perfectVersion: 'Architected RESTful APIs serving 10M req/day',
              rationale: 'Added scale metrics',
            },
          ],
        }),
      },
    ],
  };
}

/** Create a mock Anthropic client with a controllable messages.create */
function makeMockClient(mockCreate: ReturnType<typeof vi.fn>) {
  return { messages: { create: mockCreate } } as any;
}

describe('Deep Analysis Service', () => {
  let mockCreate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate = vi.fn();
  });

  it('calls all 4 personas in parallel', async () => {
    mockCreate
      .mockResolvedValueOnce(makePersonaResponse('Recruiter', 75))
      .mockResolvedValueOnce(makePersonaResponse('Hiring Manager', 80))
      .mockResolvedValueOnce(makePersonaResponse('Domain Expert', 70))
      .mockResolvedValueOnce(makePersonaResponse('ATS', 85))
      .mockResolvedValueOnce(makeSynthesisResponse());

    const { runDeepAnalysis } = await import('@/lib/ai/deep-analysis-service');
    const client = makeMockClient(mockCreate);

    const result = await runDeepAnalysis(
      client,
      '{"sections":[]}',
      'Looking for a senior engineer',
      '{"keywords":["typescript"]}',
      '[]'
    );

    // Should have made exactly 5 calls (4 personas + 1 synthesis)
    expect(mockCreate).toHaveBeenCalledTimes(5);
    expect(result.reviews).toHaveLength(4);
  });

  it('calls synthesis after all personas complete', async () => {
    mockCreate
      .mockResolvedValueOnce(makePersonaResponse('Recruiter', 75))
      .mockResolvedValueOnce(makePersonaResponse('Hiring Manager', 80))
      .mockResolvedValueOnce(makePersonaResponse('Domain Expert', 70))
      .mockResolvedValueOnce(makePersonaResponse('ATS', 85))
      .mockResolvedValueOnce(makeSynthesisResponse());

    const { runDeepAnalysis } = await import('@/lib/ai/deep-analysis-service');
    const client = makeMockClient(mockCreate);

    const result = await runDeepAnalysis(
      client,
      '{"sections":[]}',
      'Looking for a senior engineer',
      '{"keywords":["typescript"]}',
      '[]'
    );

    // 5th call should be the synthesis call
    expect(mockCreate).toHaveBeenCalledTimes(5);
    expect(result.synthesis).toBeDefined();
    expect(result.synthesis.summary).toBe('Combined summary from all personas');
    expect(result.synthesis.prioritizedImprovements).toHaveLength(2);
    expect(result.synthesis.perfectVersions).toHaveLength(1);
  });

  it('handles individual persona failures via Promise.allSettled', async () => {
    // Persona 2 (Hiring Manager) fails
    mockCreate
      .mockResolvedValueOnce(makePersonaResponse('Recruiter', 75))
      .mockRejectedValueOnce(new Error('API timeout for Hiring Manager'))
      .mockResolvedValueOnce(makePersonaResponse('Domain Expert', 70))
      .mockResolvedValueOnce(makePersonaResponse('ATS', 85))
      .mockResolvedValueOnce(makeSynthesisResponse());

    const { runDeepAnalysis } = await import('@/lib/ai/deep-analysis-service');
    const client = makeMockClient(mockCreate);

    const result = await runDeepAnalysis(
      client,
      '{"sections":[]}',
      'Looking for a senior engineer',
      '{"keywords":["typescript"]}',
      '[]'
    );

    // Should have 3 successful reviews (not 4)
    expect(result.reviews).toHaveLength(3);
    // Synthesis still runs with partial results
    expect(result.synthesis).toBeDefined();
  });

  it('result contains reviews with correct structure', async () => {
    mockCreate
      .mockResolvedValueOnce(makePersonaResponse('Recruiter', 75))
      .mockResolvedValueOnce(makePersonaResponse('Hiring Manager', 80))
      .mockResolvedValueOnce(makePersonaResponse('Domain Expert', 70))
      .mockResolvedValueOnce(makePersonaResponse('ATS', 85))
      .mockResolvedValueOnce(makeSynthesisResponse());

    const { runDeepAnalysis } = await import('@/lib/ai/deep-analysis-service');
    const client = makeMockClient(mockCreate);

    const result = await runDeepAnalysis(
      client,
      '{"sections":[]}',
      'Looking for a senior engineer',
      '{"keywords":["typescript"]}',
      '[]'
    );

    // Each review has base fields from the new structured types
    for (const review of result.reviews) {
      expect(review).toHaveProperty('persona');
      expect(review).toHaveProperty('score');
      expect(review).toHaveProperty('summary');
      expect(typeof review.score).toBe('number');
      expect(typeof review.summary).toBe('string');
    }

    // Synthesis has expected structure
    expect(result.synthesis).toHaveProperty('summary');
    expect(result.synthesis).toHaveProperty('prioritizedImprovements');
    expect(result.synthesis).toHaveProperty('perfectVersions');
    expect(result.synthesis.perfectVersions[0]).toHaveProperty('originalBullet');
    expect(result.synthesis.perfectVersions[0]).toHaveProperty('perfectVersion');
    expect(result.synthesis.perfectVersions[0]).toHaveProperty('rationale');
  });
});

describe('POST /api/deep-analysis', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function makeValidBody() {
    return {
      resumeDocument: {
        id: 'doc-1',
        metadata: { firstName: 'John', lastName: 'Doe', email: 'j@e.com' },
        sections: [],
        templateId: 'classic',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      jdContent: 'Looking for a senior TypeScript engineer',
      jdAnalysis: { keywords: ['typescript'], hardSkills: [], softSkills: [] },
      bankEntries: [],
    };
  }

  function makeRequest(body: unknown) {
    return new Request('http://localhost:3000/api/deep-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  it('returns 401 without auth', async () => {
    const { requireAuth } = await import('@/lib/auth-helpers');
    vi.mocked(requireAuth).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }) as any,
    });

    const { POST } = await import('@/app/api/deep-analysis/route');
    const response = await POST(makeRequest(makeValidBody()));

    expect(response.status).toBe(401);
  });

  it('returns 400 with invalid body (missing jdContent)', async () => {
    const { POST } = await import('@/app/api/deep-analysis/route');
    const body = { ...makeValidBody(), jdContent: '' };
    const response = await POST(makeRequest(body));

    expect(response.status).toBe(400);
  });

  it('returns 200 with valid request', async () => {
    // Mock the service to return a valid result directly
    const { runDeepAnalysis } = await import('@/lib/ai/deep-analysis-service');
    vi.mocked(runDeepAnalysis).mockResolvedValueOnce({
      reviews: [
        {
          persona: 'Recruiter' as const,
          score: 80,
          summary: 'Good overall',
          sixSecondImpression: 'Clean layout',
          titleAlignment: { jdTitle: 'Engineer', resumeTitle: 'Engineer', aligned: true },
          seniorityCalibration: { jdLevel: 'mid', resumeLevel: 'mid', match: true },
          rejectionSignals: [],
          keywordDensity: { present: ['TypeScript'], missing: [], density: '80%' },
          passDecision: { pass: true, reasoning: 'Strong match' },
        },
      ],
      synthesis: {
        summary: 'Good overall',
        prioritizedImprovements: ['More keywords'],
        perfectVersions: [],
      },
    });

    // Mock the client factory
    const { getAnthropicClientForUser } = await import('@/lib/ai/client');
    vi.mocked(getAnthropicClientForUser).mockResolvedValueOnce({
      messages: { create: vi.fn() },
    } as any);

    const { POST } = await import('@/app/api/deep-analysis/route');
    const response = await POST(makeRequest(makeValidBody()));

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.reviews).toBeDefined();
    expect(data.synthesis).toBeDefined();
  });
});
