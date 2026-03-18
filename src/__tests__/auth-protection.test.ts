/**
 * Auth Protection Tests
 *
 * Verifies that all API routes return 401 when no valid session exists.
 * Mocks requireAuth() to return no session, then calls each route handler directly.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock requireAuth to return 401 (no session)
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: null,
    error: new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    }),
  }),
}));

// Mock bank repository (routes import it)
vi.mock('@/lib/db/bank-repository', () => ({
  bankRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    bulkCreate: vi.fn(),
  },
}));

// Mock JD repository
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

// Mock JD analyzer
vi.mock('@/lib/ai/jd-analyzer', () => ({
  analyzeJobDescription: vi.fn(),
}));

// Mock resume schema
vi.mock('@/lib/resume/schema', () => ({
  resumeDocumentSchema: { safeParse: vi.fn().mockReturnValue({ success: false, error: { issues: [] } }) },
}));

// Mock tailoring service
vi.mock('@/lib/ai/tailoring-service', () => ({
  tailorResume: vi.fn(),
}));

// Mock LaTeX compiler and templates
vi.mock('@/lib/latex/templates/index', () => ({
  generateLatex: vi.fn(),
  templates: {},
}));
vi.mock('@/lib/latex/compiler', () => ({
  compileLatex: vi.fn(),
}));

// Mock PDF extractor
vi.mock('@/lib/pdf/extractor', () => ({
  extractTextFromPdf: vi.fn(),
  isImageBasedPdf: vi.fn(),
  normalizeExtractedText: vi.fn(),
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  MIN_TEXT_LENGTH: 50,
}));

// Mock TeX extractor
vi.mock('@/lib/tex/extractor', () => ({
  extractTextFromTex: vi.fn(),
}));

// Mock AI client
vi.mock('@/lib/ai/client', () => ({
  getAnthropicClient: vi.fn(),
}));

// Mock AI prompts
vi.mock('@/lib/ai/prompts/resume-parse', () => ({
  RESUME_PARSE_SYSTEM_PROMPT: '',
  resumeParseJsonSchema: {},
}));

// Mock enrichment
vi.mock('@/lib/ai/enrichment', () => ({
  enrichParseResult: vi.fn(),
}));

// Mock bank-schema for Zod validation
vi.mock('@/lib/db/bank-schema', () => ({
  createBankEntrySchema: { safeParse: vi.fn().mockReturnValue({ success: true, data: {} }) },
  updateBankEntrySchema: { safeParse: vi.fn().mockReturnValue({ success: true, data: {} }) },
}));

// Mock jd-schema for Zod validation
vi.mock('@/lib/db/jd-schema', () => ({
  createJobDescriptionSchema: { safeParse: vi.fn().mockReturnValue({ success: true, data: { label: 'Test', content: 'Long enough content here.' } }) },
  updateJobDescriptionSchema: { safeParse: vi.fn().mockReturnValue({ success: true, data: {} }) },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('API Route Auth Protection', () => {
  it('GET /api/bank returns 401 without session', async () => {
    const { GET } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank');
    const response = await GET(request);
    expect(response.status).toBe(401);
  });

  it('POST /api/bank returns 401 without session', async () => {
    const { POST } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'job', title: 'Test', bullets: [], skills: [] }),
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('GET /api/bank/[id] returns 401 without session', async () => {
    const { GET } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/test-id');
    const response = await GET(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('PUT /api/bank/[id] returns 401 without session', async () => {
    const { PUT } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/test-id', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated' }),
    });
    const response = await PUT(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('DELETE /api/bank/[id] returns 401 without session', async () => {
    const { DELETE } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/test-id', { method: 'DELETE' });
    const response = await DELETE(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('POST /api/bank/seed returns 401 without session', async () => {
    const { POST } = await import('@/app/api/bank/seed/route');
    const request = new Request('http://localhost:3000/api/bank/seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ category: 'job', title: 'Test', bullets: [], skills: [] }]),
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('GET /api/jd returns 401 without session', async () => {
    const { GET } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd');
    const response = await GET(request);
    expect(response.status).toBe(401);
  });

  it('POST /api/jd returns 401 without session', async () => {
    const { POST } = await import('@/app/api/jd/route');
    const request = new Request('http://localhost:3000/api/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Test JD', content: 'A long enough job description.' }),
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('GET /api/jd/[id] returns 401 without session', async () => {
    const { GET } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/test-id');
    const response = await GET(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('PUT /api/jd/[id] returns 401 without session', async () => {
    const { PUT } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/test-id', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Updated' }),
    });
    const response = await PUT(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('DELETE /api/jd/[id] returns 401 without session', async () => {
    const { DELETE } = await import('@/app/api/jd/[id]/route');
    const request = new Request('http://localhost:3000/api/jd/test-id', { method: 'DELETE' });
    const response = await DELETE(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('POST /api/jd/[id]/analyze returns 401 without session', async () => {
    const { POST } = await import('@/app/api/jd/[id]/analyze/route');
    const request = new Request('http://localhost:3000/api/jd/test-id/analyze', { method: 'POST' });
    const response = await POST(request, { params: Promise.resolve({ id: 'test-id' }) });
    expect(response.status).toBe(401);
  });

  it('POST /api/tailor returns 401 without session', async () => {
    const { POST } = await import('@/app/api/tailor/route');
    const request = new Request('http://localhost:3000/api/tailor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('POST /api/compile returns 401 without session', async () => {
    const { POST } = await import('@/app/api/compile/route');
    const request = new Request('http://localhost:3000/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('POST /api/parse returns 401 without session', async () => {
    const { POST } = await import('@/app/api/parse/route');
    const formData = new FormData();
    const request = new Request('http://localhost:3000/api/parse', {
      method: 'POST',
      body: formData,
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });
});
