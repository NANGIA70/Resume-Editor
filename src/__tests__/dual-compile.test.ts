// @vitest-environment node
/**
 * Tests for the dual compile path in /api/compile:
 * - When rawLatex is present: compile directly from rawLatex, skip template rendering
 * - When rawLatex is absent: use existing template rendering pipeline
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock requireAuth to return a valid session
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: 'test-user-id', name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Mock compileLatex to return a fake PDF buffer
vi.mock('@/lib/latex/compiler', () => ({
  compileLatex: vi.fn().mockResolvedValue(Buffer.from('%PDF-1.4 fake pdf content')),
}));

// Mock generateLatex and templates
vi.mock('@/lib/latex/templates/index', () => ({
  generateLatex: vi.fn().mockReturnValue('\\documentclass{article}\\begin{document}Generated\\end{document}'),
  templates: {
    classic: { id: 'classic', name: 'Classic', description: 'Classic template', render: vi.fn() },
    modern: { id: 'modern', name: 'Modern', description: 'Modern template', render: vi.fn() },
  },
}));

import { compileLatex } from '@/lib/latex/compiler';
import { generateLatex } from '@/lib/latex/templates/index';

/** Helper to build a valid ResumeDocument JSON */
function makeDocument(overrides: Record<string, unknown> = {}) {
  return {
    id: 'test-id-1',
    metadata: {
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    },
    sections: [],
    templateId: 'classic',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('POST /api/compile - dual path', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('compiles rawLatex directly when rawLatex is present (skips template rendering)', async () => {
    const { POST } = await import('@/app/api/compile/route');

    const rawLatex = '\\documentclass{article}\\begin{document}Raw LaTeX Content\\end{document}';
    const doc = makeDocument({ rawLatex });

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: doc }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(compileLatex).toHaveBeenCalledWith(rawLatex);
    expect(generateLatex).not.toHaveBeenCalled();
  });

  it('uses template rendering when rawLatex is absent', async () => {
    const { POST } = await import('@/app/api/compile/route');

    const doc = makeDocument();

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: doc }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(generateLatex).toHaveBeenCalled();
    expect(compileLatex).toHaveBeenCalled();
  });

  it('does not check template existence when rawLatex is present', async () => {
    const { POST } = await import('@/app/api/compile/route');

    const rawLatex = '\\documentclass{article}\\begin{document}Test\\end{document}';
    // Use a non-existent template ID -- should NOT return 400 because rawLatex bypasses template check
    const doc = makeDocument({ rawLatex, templateId: 'nonexistent-template' });

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: doc }),
    });

    const response = await POST(request);

    // Should succeed because rawLatex path skips template check
    expect(response.status).toBe(200);
    expect(compileLatex).toHaveBeenCalledWith(rawLatex);
    expect(generateLatex).not.toHaveBeenCalled();
  });

  it('returns 400 for unknown templateId when rawLatex is absent', async () => {
    const { POST } = await import('@/app/api/compile/route');

    const doc = makeDocument({ templateId: 'nonexistent-template' });

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: doc }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('Unknown template');
  });

  it('returns PDF with correct content type and disposition for rawLatex path', async () => {
    const { POST } = await import('@/app/api/compile/route');

    const rawLatex = '\\documentclass{article}\\begin{document}My Resume\\end{document}';
    const doc = makeDocument({ rawLatex });

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: doc }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toContain('Jane_Doe_Resume.pdf');
  });

  it('rawLatex field passes Zod schema validation', async () => {
    const { resumeDocumentSchema } = await import('@/lib/resume/schema');

    const docWithRawLatex = makeDocument({
      rawLatex: '\\documentclass{article}\\begin{document}Test\\end{document}',
    });

    const result = resumeDocumentSchema.safeParse(docWithRawLatex);
    expect(result.success).toBe(true);
  });

  it('document without rawLatex passes Zod schema validation', async () => {
    const { resumeDocumentSchema } = await import('@/lib/resume/schema');

    const docWithout = makeDocument();

    const result = resumeDocumentSchema.safeParse(docWithout);
    expect(result.success).toBe(true);
  });
});
