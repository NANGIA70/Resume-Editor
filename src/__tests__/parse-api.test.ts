// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock requireAuth to return a valid session
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: 'test-user-id', name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Mock dependencies before importing the route
vi.mock('@/lib/pdf/extractor', () => ({
  extractTextFromPdf: vi.fn(),
  isImageBasedPdf: vi.fn(),
  normalizeExtractedText: vi.fn(),
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  MIN_TEXT_LENGTH: 100,
}));

vi.mock('@/lib/ai/client', () => ({
  getAnthropicClient: vi.fn(),
}));

vi.mock('@/lib/ai/enrichment', () => ({
  enrichParseResult: vi.fn(),
}));

import { POST } from '@/app/api/parse/route';
import { extractTextFromPdf, isImageBasedPdf, normalizeExtractedText } from '@/lib/pdf/extractor';
import { getAnthropicClient } from '@/lib/ai/client';
import { enrichParseResult } from '@/lib/ai/enrichment';
import type { ResumeDocument } from '@/types/resume';

const mockExtractTextFromPdf = vi.mocked(extractTextFromPdf);
const mockIsImageBasedPdf = vi.mocked(isImageBasedPdf);
const mockNormalizeExtractedText = vi.mocked(normalizeExtractedText);
const mockGetAnthropicClient = vi.mocked(getAnthropicClient);
const mockEnrichParseResult = vi.mocked(enrichParseResult);

/** Helper to create a FormData with a PDF file */
function createPdfFormData(
  content: string = 'PDF content',
  filename: string = 'resume.pdf',
  type: string = 'application/pdf',
  size?: number
): FormData {
  const blobContent = size
    ? new ArrayBuffer(size)
    : new TextEncoder().encode(content);
  const file = new File([blobContent], filename, { type });
  const formData = new FormData();
  formData.append('file', file);
  return formData;
}

/** Helper to create a Request from FormData */
function createRequest(formData: FormData): Request {
  return new Request('http://localhost:3000/api/parse', {
    method: 'POST',
    body: formData,
  });
}

/** A mock enriched ResumeDocument for successful parse */
const mockResumeDocument: ResumeDocument = {
  id: 'doc-1',
  metadata: {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
  },
  sections: [],
  templateId: 'classic',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

/** Mock Claude API response */
const mockClaudeResponse = {
  content: [
    {
      type: 'text' as const,
      text: JSON.stringify({
        metadata: { firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
        sections: [],
      }),
    },
  ],
  stop_reason: 'end_turn' as const,
};

describe('POST /api/parse', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default happy path mocks
    mockExtractTextFromPdf.mockResolvedValue({
      text: 'A'.repeat(200),
      pageCount: 1,
    });
    mockIsImageBasedPdf.mockReturnValue(false);
    mockNormalizeExtractedText.mockReturnValue('A'.repeat(200));
    mockGetAnthropicClient.mockReturnValue({
      messages: {
        create: vi.fn().mockResolvedValue(mockClaudeResponse),
      },
    } as unknown as ReturnType<typeof getAnthropicClient>);
    mockEnrichParseResult.mockReturnValue(mockResumeDocument);
  });

  it('returns 200 with ResumeDocument JSON for valid PDF upload', async () => {
    const formData = createPdfFormData();
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toBe('doc-1');
    expect(body.metadata.firstName).toBe('John');
    expect(body.templateId).toBe('classic');
  });

  it('returns 400 when no file is in formData', async () => {
    const formData = new FormData();
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/no file/i);
  });

  it('returns 400 for unsupported file type (not .pdf)', async () => {
    const formData = createPdfFormData('content', 'resume.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/unsupported|file type|pdf/i);
  });

  it('returns 400 when file exceeds 10MB size limit', async () => {
    // Create a file that exceeds the 10MB limit
    const formData = createPdfFormData('x', 'resume.pdf', 'application/pdf', 11 * 1024 * 1024);
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(/size|10.*mb/i);
  });

  it('returns 422 when PDF is image-based', async () => {
    mockIsImageBasedPdf.mockReturnValue(true);

    const formData = createPdfFormData();
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.error).toMatch(/image.based/i);
  });

  it('returns 422 when extracted text is under 100 characters', async () => {
    mockExtractTextFromPdf.mockResolvedValue({
      text: 'short',
      pageCount: 1,
    });
    mockIsImageBasedPdf.mockReturnValue(false);
    mockNormalizeExtractedText.mockReturnValue('short');

    const formData = createPdfFormData();
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.error).toMatch(/insufficient text/i);
  });

  it('returns 502 when Claude API call fails', async () => {
    mockGetAnthropicClient.mockReturnValue({
      messages: {
        create: vi.fn().mockRejectedValue(new Error('API Error')),
      },
    } as unknown as ReturnType<typeof getAnthropicClient>);

    const formData = createPdfFormData();
    const request = createRequest(formData);

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.error).toMatch(/temporarily unavailable|parsing/i);
  });

  it('calls modules in correct order: extract -> normalize -> Claude -> enrich', async () => {
    const formData = createPdfFormData();
    const request = createRequest(formData);

    await POST(request);

    // 1. Extract text from PDF
    expect(mockExtractTextFromPdf).toHaveBeenCalledTimes(1);

    // 2. Check if image-based
    expect(mockIsImageBasedPdf).toHaveBeenCalledTimes(1);

    // 3. Normalize text
    expect(mockNormalizeExtractedText).toHaveBeenCalledTimes(1);

    // 4. Call Claude API
    const client = mockGetAnthropicClient();
    expect(client.messages.create).toHaveBeenCalledTimes(1);

    // 5. Enrich result
    expect(mockEnrichParseResult).toHaveBeenCalledTimes(1);
  });

  it('passes Claude Sonnet model to the API call', async () => {
    const formData = createPdfFormData();
    const request = createRequest(formData);

    await POST(request);

    const client = mockGetAnthropicClient();
    const createCall = vi.mocked(client.messages.create).mock.calls[0][0];
    expect(createCall.model).toBe('claude-sonnet-4-20250514');
  });

  it('passes max_tokens 8192 to the API call', async () => {
    const formData = createPdfFormData();
    const request = createRequest(formData);

    await POST(request);

    const client = mockGetAnthropicClient();
    const createCall = vi.mocked(client.messages.create).mock.calls[0][0];
    expect(createCall.max_tokens).toBe(8192);
  });
});
