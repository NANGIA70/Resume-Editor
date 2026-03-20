/**
 * Experience Bank API Route Tests
 *
 * Tests the REST API route handlers by calling them directly with
 * constructed Request objects and mocked repository.
 * All routes now require auth -- requireAuth() is mocked to return a valid session.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ExperienceBankEntry } from '@/types/experience-bank';

const TEST_USER_ID = 'test-user-id';

// Mock requireAuth to return a valid session
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: TEST_USER_ID, name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Mock the bank repository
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

// Mock dedup service (used by seed route for auto-detection)
vi.mock('@/lib/dedup/dedup-service', () => ({
  detectDuplicates: vi.fn().mockReturnValue([]),
  matchBullets: vi.fn().mockReturnValue([]),
}));

// Import after mocking
import { bankRepository } from '@/lib/db/bank-repository';

function makeEntry(overrides?: Partial<ExperienceBankEntry>): ExperienceBankEntry {
  return {
    id: 'test-id-1',
    category: 'job',
    title: 'Software Engineer',
    organization: 'Acme Corp',
    location: 'New York, NY',
    startDate: '2022-01',
    endDate: '2024-06',
    bullets: [
      { id: 'b1', text: 'Built REST APIs', skills: ['node.js'] },
    ],
    skills: ['typescript', 'node.js'],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    archived: false,
    ...overrides,
  };
}

describe('GET /api/bank', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with array of non-archived entries', async () => {
    const entries = [makeEntry(), makeEntry({ id: 'test-id-2', title: 'PM' })];
    vi.mocked(bankRepository.findAll).mockResolvedValue(entries);

    const { GET } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank');
    const response = await GET(request);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toHaveLength(2);
    expect(bankRepository.findAll).toHaveBeenCalledWith(TEST_USER_ID, {});
  });

  it('passes category filter from query params', async () => {
    vi.mocked(bankRepository.findAll).mockResolvedValue([makeEntry()]);

    const { GET } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank?category=job');
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(bankRepository.findAll).toHaveBeenCalledWith(TEST_USER_ID, { category: 'job' });
  });

  it('passes archived=true filter from query params', async () => {
    vi.mocked(bankRepository.findAll).mockResolvedValue([]);

    const { GET } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank?archived=true');
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(bankRepository.findAll).toHaveBeenCalledWith(TEST_USER_ID, { archived: true });
  });
});

describe('POST /api/bank', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 201 with created entry for valid body', async () => {
    const created = makeEntry();
    vi.mocked(bankRepository.create).mockResolvedValue(created);

    const { POST } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'job',
        title: 'Software Engineer',
        organization: 'Acme Corp',
        bullets: [{ id: 'b1', text: 'Built APIs', skills: ['node.js'] }],
        skills: ['typescript'],
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.title).toBe('Software Engineer');
    expect(bankRepository.create).toHaveBeenCalled();
  });

  it('returns 400 with error for invalid body (missing title)', async () => {
    const { POST } = await import('@/app/api/bank/route');
    const request = new Request('http://localhost:3000/api/bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'job',
        // missing title
        bullets: [],
        skills: [],
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBeDefined();
    expect(bankRepository.create).not.toHaveBeenCalled();
  });
});

describe('GET /api/bank/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with entry for valid id', async () => {
    const entry = makeEntry();
    vi.mocked(bankRepository.findById).mockResolvedValue(entry);

    const { GET } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/test-id-1');
    const response = await GET(request, { params: Promise.resolve({ id: 'test-id-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.id).toBe('test-id-1');
  });

  it('returns 404 for unknown id', async () => {
    vi.mocked(bankRepository.findById).mockResolvedValue(null);

    const { GET } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/unknown');
    const response = await GET(request, { params: Promise.resolve({ id: 'unknown' }) });

    expect(response.status).toBe(404);
  });
});

describe('PUT /api/bank/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with updated entry for valid updates', async () => {
    const updated = makeEntry({ title: 'Senior Engineer' });
    vi.mocked(bankRepository.update).mockResolvedValue(updated);

    const { PUT } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/test-id-1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Senior Engineer' }),
    });

    const response = await PUT(request, { params: Promise.resolve({ id: 'test-id-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.title).toBe('Senior Engineer');
  });

  it('returns 404 for unknown id', async () => {
    vi.mocked(bankRepository.update).mockResolvedValue(null);

    const { PUT } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/unknown', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated' }),
    });

    const response = await PUT(request, { params: Promise.resolve({ id: 'unknown' }) });

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/bank/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 and archives the entry (soft delete)', async () => {
    const archived = makeEntry({ archived: true });
    vi.mocked(bankRepository.archive).mockResolvedValue(archived);

    const { DELETE } = await import('@/app/api/bank/[id]/route');
    const request = new Request('http://localhost:3000/api/bank/test-id-1', {
      method: 'DELETE',
    });

    const response = await DELETE(request, { params: Promise.resolve({ id: 'test-id-1' }) });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.archived).toBe(true);
    expect(bankRepository.archive).toHaveBeenCalledWith(TEST_USER_ID, 'test-id-1');
  });
});

describe('POST /api/bank/seed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 201 with all created entries for valid array', async () => {
    const entries = [
      makeEntry({ id: 'new-1', title: 'Entry 1' }),
      makeEntry({ id: 'new-2', title: 'Entry 2' }),
    ];
    vi.mocked(bankRepository.bulkCreate).mockResolvedValue(entries);
    vi.mocked(bankRepository.findAll).mockResolvedValue(entries);

    const { POST } = await import('@/app/api/bank/seed/route');
    const request = new Request('http://localhost:3000/api/bank/seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        {
          category: 'job',
          title: 'Entry 1',
          bullets: [],
          skills: [],
        },
        {
          category: 'project',
          title: 'Entry 2',
          bullets: [],
          skills: [],
        },
      ]),
    });

    const response = await POST(request);

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.entries).toHaveLength(2);
    expect(body.duplicateCount).toBe(0);
    expect(bankRepository.bulkCreate).toHaveBeenCalled();
  });

  it('returns 400 for empty array', async () => {
    const { POST } = await import('@/app/api/bank/seed/route');
    const request = new Request('http://localhost:3000/api/bank/seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([]),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBeDefined();
    expect(bankRepository.bulkCreate).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid entries in array', async () => {
    const { POST } = await import('@/app/api/bank/seed/route');
    const request = new Request('http://localhost:3000/api/bank/seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        {
          category: 'job',
          // missing title
          bullets: [],
          skills: [],
        },
      ]),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(bankRepository.bulkCreate).not.toHaveBeenCalled();
  });
});
