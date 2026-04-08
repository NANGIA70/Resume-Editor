/**
 * Resume API Route Tests
 *
 * Tests the REST API route handlers by calling them directly with
 * constructed Request objects and mocked repository.
 * All routes require auth -- requireAuth() is mocked to return a valid session.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const TEST_USER_ID = 'test-user-id';

// Mock requireAuth to return a valid session
// Note: vi.mock is hoisted, so we use a literal string instead of TEST_USER_ID
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: 'test-user-id', name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Mock the resume repository
vi.mock('@/lib/db/resume-repository', () => ({
  resumeRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    duplicate: vi.fn(),
    hasChildren: vi.fn().mockResolvedValue(false),
    findChildren: vi.fn().mockResolvedValue([]),
    findRootAncestor: vi.fn(),
    cloneForTailoring: vi.fn(),
  },
}));

// Import after mocking
import { resumeRepository } from '@/lib/db/resume-repository';
import { requireAuth } from '@/lib/auth-helpers';
import { NextResponse } from 'next/server';

interface ResumeRow {
  id: string;
  userId: string;
  name: string;
  documentJson: string;
  atsScore: number | null;
  templateId: string | null;
  parentResumeId: string | null;
  sourceJdId: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function makeResume(overrides?: Partial<ResumeRow>): ResumeRow {
  return {
    id: 'resume-1',
    userId: TEST_USER_ID,
    name: 'My Resume',
    documentJson: JSON.stringify({ id: 'doc-1', sections: [] }),
    atsScore: null,
    templateId: null,
    parentResumeId: null,
    sourceJdId: null,
    archivedAt: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('GET /api/resumes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Re-set the requireAuth mock (clearAllMocks resets return values)
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } } as any,
      error: null,
    });
  });

  it('returns 200 with array of resumes', async () => {
    const resumes = [makeResume(), makeResume({ id: 'resume-2', name: 'Second' })];
    vi.mocked(resumeRepository.findAll).mockResolvedValue(resumes);

    const { GET } = await import('@/app/api/resumes/route');
    const request = new Request('http://localhost:3000/api/resumes');
    const response = await GET(request);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toHaveLength(2);
    expect(resumeRepository.findAll).toHaveBeenCalledWith(TEST_USER_ID);
  });

  it('returns 401 for unauthenticated request', async () => {
    vi.mocked(requireAuth).mockResolvedValue({
      session: null,
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    });

    const { GET } = await import('@/app/api/resumes/route');
    const request = new Request('http://localhost:3000/api/resumes');
    const response = await GET(request);

    expect(response.status).toBe(401);
  });
});

describe('POST /api/resumes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } } as any,
      error: null,
    });
  });

  it('returns 201 with created resume for valid body', async () => {
    const created = makeResume();
    vi.mocked(resumeRepository.create).mockResolvedValue(created);

    const { POST } = await import('@/app/api/resumes/route');
    const request = new Request('http://localhost:3000/api/resumes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'My Resume',
        documentJson: JSON.stringify({ id: 'doc-1', sections: [] }),
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.name).toBe('My Resume');
    expect(resumeRepository.create).toHaveBeenCalledWith(TEST_USER_ID, expect.any(Object));
  });

  it('returns 400 for invalid body (missing name)', async () => {
    const { POST } = await import('@/app/api/resumes/route');
    const request = new Request('http://localhost:3000/api/resumes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentJson: '{}',
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(resumeRepository.create).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid body (missing documentJson)', async () => {
    const { POST } = await import('@/app/api/resumes/route');
    const request = new Request('http://localhost:3000/api/resumes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'My Resume',
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(resumeRepository.create).not.toHaveBeenCalled();
  });
});

describe('GET /api/resumes/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } } as any,
      error: null,
    });
  });

  it('returns 200 with resume for valid id', async () => {
    const resume = makeResume();
    vi.mocked(resumeRepository.findById).mockResolvedValue(resume);

    const { GET } = await import('@/app/api/resumes/[id]/route');
    const request = new Request('http://localhost:3000/api/resumes/resume-1');
    const response = await GET(request, { params: Promise.resolve({ id: 'resume-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.id).toBe('resume-1');
  });

  it('returns 404 for wrong user or unknown id', async () => {
    vi.mocked(resumeRepository.findById).mockResolvedValue(null);

    const { GET } = await import('@/app/api/resumes/[id]/route');
    const request = new Request('http://localhost:3000/api/resumes/unknown');
    const response = await GET(request, { params: Promise.resolve({ id: 'unknown' }) });

    expect(response.status).toBe(404);
  });
});

describe('PUT /api/resumes/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } } as any,
      error: null,
    });
  });

  it('returns 200 with updated resume for valid updates', async () => {
    const updated = makeResume({ name: 'Updated Resume' });
    vi.mocked(resumeRepository.update).mockResolvedValue(updated);

    const { PUT } = await import('@/app/api/resumes/[id]/route');
    const request = new Request('http://localhost:3000/api/resumes/resume-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Updated Resume' }),
    });

    const response = await PUT(request, { params: Promise.resolve({ id: 'resume-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.name).toBe('Updated Resume');
  });

  it('returns 404 for unknown id', async () => {
    vi.mocked(resumeRepository.update).mockResolvedValue(null);

    const { PUT } = await import('@/app/api/resumes/[id]/route');
    const request = new Request('http://localhost:3000/api/resumes/unknown', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Updated' }),
    });

    const response = await PUT(request, { params: Promise.resolve({ id: 'unknown' }) });

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/resumes/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } } as any,
      error: null,
    });
  });

  it('returns 200 on successful deletion', async () => {
    vi.mocked(resumeRepository.remove).mockResolvedValue(true);

    const { DELETE } = await import('@/app/api/resumes/[id]/route');
    const request = new Request('http://localhost:3000/api/resumes/resume-1', {
      method: 'DELETE',
    });

    const response = await DELETE(request, { params: Promise.resolve({ id: 'resume-1' }) });

    expect(response.status).toBe(200);
    expect(resumeRepository.remove).toHaveBeenCalledWith(TEST_USER_ID, 'resume-1');
  });

  it('returns 404 for unknown id', async () => {
    vi.mocked(resumeRepository.remove).mockResolvedValue(false);

    const { DELETE } = await import('@/app/api/resumes/[id]/route');
    const request = new Request('http://localhost:3000/api/resumes/unknown', {
      method: 'DELETE',
    });

    const response = await DELETE(request, { params: Promise.resolve({ id: 'unknown' }) });

    expect(response.status).toBe(404);
  });
});

describe('POST /api/resumes/[id]/duplicate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } } as any,
      error: null,
    });
  });

  it('returns 201 with duplicated resume', async () => {
    const dup = makeResume({ id: 'resume-dup', name: 'My Resume (Copy)' });
    vi.mocked(resumeRepository.duplicate).mockResolvedValue(dup);

    const { POST } = await import('@/app/api/resumes/[id]/duplicate/route');
    const request = new Request('http://localhost:3000/api/resumes/resume-1/duplicate', {
      method: 'POST',
    });

    const response = await POST(request, { params: Promise.resolve({ id: 'resume-1' }) });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.name).toBe('My Resume (Copy)');
    expect(resumeRepository.duplicate).toHaveBeenCalledWith(TEST_USER_ID, 'resume-1');
  });

  it('returns 404 for unknown id', async () => {
    vi.mocked(resumeRepository.duplicate).mockResolvedValue(null);

    const { POST } = await import('@/app/api/resumes/[id]/duplicate/route');
    const request = new Request('http://localhost:3000/api/resumes/unknown/duplicate', {
      method: 'POST',
    });

    const response = await POST(request, { params: Promise.resolve({ id: 'unknown' }) });

    expect(response.status).toBe(404);
  });
});
