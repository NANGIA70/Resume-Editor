// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { execSync } from 'child_process';

// Mock requireAuth to return a valid session
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({
    session: { user: { id: 'test-user-id', name: 'Test User', email: 'test@example.com' } },
    error: null,
  }),
}));

// Guard: skip tests requiring pdflatex if not installed
const hasPdflatex = (() => {
  try {
    execSync('which pdflatex', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();
const describeIfLatex = hasPdflatex ? describe : describe.skip;

describeIfLatex('LaTeX Compiler Service', () => {
  it('compileLatex produces a valid PDF buffer (starts with %PDF)', async () => {
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);
    const pdfBuffer = await compileLatex(texSource);

    expect(pdfBuffer).toBeInstanceOf(Buffer);
    expect(pdfBuffer.length).toBeGreaterThan(0);
    // PDF magic bytes
    expect(pdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('compileLatex throws an error for invalid LaTeX source', async () => {
    const { compileLatex } = await import('@/lib/latex/compiler');

    const invalidTex = '\\documentclass{article}\n\\begin{document}\n\\undefinedcommand\n\\end{document}';

    await expect(compileLatex(invalidTex)).rejects.toThrow(/LaTeX compilation failed/);
  });

  it('extractLatexError extracts the first ! error line from LaTeX log', async () => {
    const { extractLatexError } = await import('@/lib/latex/compiler');

    const log = `This is pdfTeX, Version 3.14
! Undefined control sequence.
l.3 \\undefinedcommand

! Emergency stop.`;

    expect(extractLatexError(log)).toBe('Undefined control sequence.');
  });

  it('extractLatexError returns emergency stop message when no ! line found', async () => {
    const { extractLatexError } = await import('@/lib/latex/compiler');

    const log = 'Some output\nEmergency stop\nMore output';
    expect(extractLatexError(log)).toContain('Emergency stop');
  });
});

describeIfLatex('POST /api/compile', () => {
  it('returns 200 with Content-Type: application/pdf for valid document', async () => {
    const { POST } = await import('@/app/api/compile/route');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: sampleResume }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toContain('Jane_Doe_Resume.pdf');

    const buffer = Buffer.from(await response.arrayBuffer());
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
  }, 30000); // 30s timeout for compilation

  it('compiles successfully even with empty firstName (lenient validation)', async () => {
    const { POST } = await import('@/app/api/compile/route');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const docWithEmptyName = {
      ...sampleResume,
      metadata: { ...sampleResume.metadata, firstName: '' },
    };

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: docWithEmptyName }),
    });

    const response = await POST(request);

    // Route uses safeParse with passthrough — validation issues are warned but not rejected
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
  }, 30000);

  it('returns 400 for unknown templateId', async () => {
    const { POST } = await import('@/app/api/compile/route');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const docWithBadTemplate = {
      ...sampleResume,
      templateId: 'nonexistent-template',
    };

    const request = new Request('http://localhost/api/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document: docWithBadTemplate }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('Unknown template');
  });

  it('compilation of sampleResume completes in under 5 seconds', async () => {
    const { compileLatex } = await import('@/lib/latex/compiler');
    const { generateLatex } = await import('@/lib/latex/templates/index');
    const { sampleResume } = await import('@/lib/resume/fixtures');

    const texSource = generateLatex(sampleResume);

    const start = Date.now();
    await compileLatex(texSource);
    const elapsed = Date.now() - start;

    expect(elapsed).toBeLessThan(5000);
  }, 10000);
});
