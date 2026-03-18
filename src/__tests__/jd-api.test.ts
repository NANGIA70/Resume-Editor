// @vitest-environment node
/**
 * Job Description API Route Tests
 *
 * Tests the REST API route handlers by calling them directly with
 * constructed Request objects and mocked repository/analyzer.
 * All routes now require auth -- requireAuth() is mocked to return a valid session.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { JobDescription, JDAnalysis } from '@/types/job-description';

const TEST_USER_ID = 'test-user-id';

// Mock requireAuth to return a valid session
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Mock the JD repository
vi.mock('@/lib/db/jd-repository', () => ({
  jdRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    updateAnalysis: vi.fn(),
  },
}));

// Mock the JD analyzer
vi.mock('@/lib/ai/jd-analyzer', () => ({
  analyzeJobDescription: vi.fn(),
}));

// Import after mocking
import { jdRepository } from '@/lib/db/jd-repository';
import { analyzeJobDescription } from '@/lib/ai/jd-analyzer';

/** A mock JDAnalysis object */
const mockAnalysis: JDAnalysis = {
  hardSkills: [
    { term: 'TypeScript', importance: 'required', context: 'Must have TypeScript' },
    { term: 'React', importance: 'required', context: 'React required' },
  ],
  softSkills: [
    { term: 'Communication', importance: 'preferred', context: 'Good communication' },
  ],
  keywords: ['full-stack', 'TypeScript', 'React'],
  experienceLevel: 'senior',
  educationRequirements: ["Bachelor's in CS"],
  industryTerms: ['SaaS'],
  priorities: [
    { category: 'technical skills', weight: 0.5 },
    { category: 'experience', weight: 0.5 },
  ],
};

/** Helper to create a mock JobDescription */
function makeJd(overrides?: Partial<JobDescription>): JobDescription {
  return {
    id: 'jd-test-1',
    label: 'Senior SWE at Stripe',
    content: 'Looking for a senior software engineer with TypeScript and React experience.',
    keywords: ['typescript', 'react'],
    analysis: mockAnalysis,
    companyName: 'Stripe',
    roleTitle: 'Senior Software Engineer',
    url: 'https://stripe.com/jobs/123',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archived: false,
    ...overrides,
  };
}

// --- POST /api/jd ---
describe('POST /api/jd', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 201 with created JD including analysis on success', async () => {
    const createdJd = makeJd({ keywords: null, analysis: null });
    const analyzedJd = makeJd();

    vi.mocked(jdRepository.create).mockResolvedValue(createdJd);
    vi.mocked(analyzeJobDescription).mockResolvedValue({
      analysis: mockAnalysis,
      keywords: ['typescript', 'react'],
    });
    vi.mocked(jdRepository.updateAnalysis).mockResolvedValue(analyzedJd);

    const { POST } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Senior SWE at Stripe',
        content: 'Looking for a senior software engineer with TypeScript and React experience.',
        companyName: 'Stripe',
        roleTitle: 'Senior Software Engineer',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(201);

    const body = await response.json();
    expect(body.label).toBe('Senior SWE at Stripe');
    expect(body.analysis).not.toBeNull();
    expect(jdRepository.create).toHaveBeenCalledTimes(1);
    expect(analyzeJobDescription).toHaveBeenCalledTimes(1);
    expect(jdRepository.updateAnalysis).toHaveBeenCalledTimes(1);
  });

  it('returns 201 with JD even if analysis fails', async () => {
    const createdJd = makeJd({ keywords: null, analysis: null });
    vi.mocked(jdRepository.create).mockResolvedValue(createdJd);
    vi.mocked(analyzeJobDescription).mockRejectedValue(new Error('API rate limit'));

    const { POST } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Test JD',
        content: 'Looking for an engineer with strong problem-solving skills.',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(201);

    const body = await response.json();
    expect(body.analysis).toBeNull();
  });

  it('returns 400 for missing label', async () => {
    const { POST } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'Looking for an engineer with strong skills.',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);

    const body = await response.json();
    expect(body.error).toBe('Validation failed');
  });

  it('returns 400 for content too short', async () => {
    const { POST } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Test JD',
        content: 'Short',
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });
});

// --- GET /api/jd ---
describe('GET /api/jd', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with array of non-archived JDs', async () => {
    const jds = [makeJd(), makeJd({ id: 'jd-test-2', label: 'PM at Google' })];
    vi.mocked(jdRepository.findAll).mockResolvedValue(jds);

    const { GET } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd');
    const response = await GET(request);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toHaveLength(2);
    expect(jdRepository.findAll).toHaveBeenCalledWith(TEST_USER_ID, {});
  });

  it('passes archived=true filter when query param present', async () => {
    vi.mocked(jdRepository.findAll).mockResolvedValue([]);

    const { GET } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd?archived=true');
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(jdRepository.findAll).toHaveBeenCalledWith(TEST_USER_ID, { archived: true });
  });
});

// --- GET /api/jd/[id] ---
describe('GET /api/jd/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with a single JD', async () => {
    const jd = makeJd();
    vi.mocked(jdRepository.findById).mockResolvedValue(jd);

    const { GET } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/jd-test-1');
    const response = await GET(request, { params: Promise.resolve({ id: 'jd-test-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.label).toBe('Senior SWE at Stripe');
  });

  it('returns 404 if JD not found', async () => {
    vi.mocked(jdRepository.findById).mockResolvedValue(null);

    const { GET } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/nonexistent');
    const response = await GET(request, { params: Promise.resolve({ id: 'nonexistent' }) });

    expect(response.status).toBe(404);
  });
});

// --- PUT /api/jd/[id] ---
describe('PUT /api/jd/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with updated JD', async () => {
    const updated = makeJd({ label: 'Updated Label' });
    vi.mocked(jdRepository.update).mockResolvedValue(updated);

    const { PUT } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/jd-test-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Updated Label' }),
    });
    const response = await PUT(request, { params: Promise.resolve({ id: 'jd-test-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.label).toBe('Updated Label');
  });

  it('returns 404 if JD not found', async () => {
    vi.mocked(jdRepository.update).mockResolvedValue(null);

    const { PUT } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/nonexistent', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Test' }),
    });
    const response = await PUT(request, { params: Promise.resolve({ id: 'nonexistent' }) });

    expect(response.status).toBe(404);
  });

  it('returns 400 for invalid update data (content too short)', async () => {
    const { PUT } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/jd-test-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Short' }),
    });
    const response = await PUT(request, { params: Promise.resolve({ id: 'jd-test-1' }) });

    expect(response.status).toBe(400);
  });
});

// --- DELETE /api/jd/[id] ---
describe('DELETE /api/jd/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with archived JD', async () => {
    const archived = makeJd({ archived: true });
    vi.mocked(jdRepository.archive).mockResolvedValue(archived);

    const { DELETE } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/jd-test-1', { method: 'DELETE' });
    const response = await DELETE(request, { params: Promise.resolve({ id: 'jd-test-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.archived).toBe(true);
  });

  it('returns 404 if JD not found', async () => {
    vi.mocked(jdRepository.archive).mockResolvedValue(null);

    const { DELETE } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/nonexistent', { method: 'DELETE' });
    const response = await DELETE(request, { params: Promise.resolve({ id: 'nonexistent' }) });

    expect(response.status).toBe(404);
  });
});

// --- POST /api/jd/[id]/analyze ---
describe('POST /api/jd/[id]/analyze', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with re-analyzed JD', async () => {
    const jd = makeJd({ analysis: null, keywords: null });
    const analyzedJd = makeJd();

    vi.mocked(jdRepository.findById).mockResolvedValue(jd);
    vi.mocked(analyzeJobDescription).mockResolvedValue({
      analysis: mockAnalysis,
      keywords: ['typescript', 'react'],
    });
    vi.mocked(jdRepository.updateAnalysis).mockResolvedValue(analyzedJd);

    const { POST } = await import('@/app/api/jd/[id]/analyze/route');
    const request = new Request('http://localhost:3000/api/jd/jd-test-1/analyze', { method: 'POST' });
    const response = await POST(request, { params: Promise.resolve({ id: 'jd-test-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.analysis).not.toBeNull();
    expect(analyzeJobDescription).toHaveBeenCalledWith(jd.content);
  });

  it('returns 404 if JD not found', async () => {
    vi.mocked(jdRepository.findById).mockResolvedValue(null);

    const { POST } = await import('@/app/api/jd/[id]/analyze/route');
    const request = new Request('http://localhost:3000/api/jd/nonexistent/analyze', { method: 'POST' });
    const response = await POST(request, { params: Promise.resolve({ id: 'nonexistent' }) });

    expect(response.status).toBe(404);
  });

  it('returns 502 if Claude API fails', async () => {
    const jd = makeJd({ analysis: null });
    vi.mocked(jdRepository.findById).mockResolvedValue(jd);
    vi.mocked(analyzeJobDescription).mockRejectedValue(new Error('API error'));

    const { POST } = await import('@/app/api/jd/[id]/analyze/route');
    const request = new Request('http://localhost:3000/api/jd/jd-test-1/analyze', { method: 'POST' });
    const response = await POST(request, { params: Promise.resolve({ id: 'jd-test-1' }) });

    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error).toContain('analysis failed');
  });
});
