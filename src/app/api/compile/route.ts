/**
 * POST /api/compile
 *
 * Accepts a ResumeDocument JSON and returns a compiled PDF binary.
 * Validates the document with Zod, dispatches to the correct template,
 * compiles LaTeX to PDF, and returns the result.
 *
 * Compilation strategy:
 * 1. Try rawLatex if present
 * 2. If rawLatex fails, fall back to template rendering
 * 3. If all fail, return 500
 *
 * Note: Claude-based LaTeX fixing has been moved to the patch-latex
 * endpoint. This route is now fast (no AI calls).
 *
 * Requires authentication via requireAuth().
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import { generateLatex, templates } from '@/lib/latex/templates/index';
import { compileLatex } from '@/lib/latex/compiler';

/**
 * Sanitize error messages: strip temp dir paths for security.
 */
function sanitizeError(message: string): string {
  return message.replace(/\/[^\s]+\/resume-[a-f0-9]+/g, '[tempdir]');
}

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON in request body' },
      { status: 400 }
    );
  }

  // 1. Validate the document with Zod (lenient -- don't reject on extra fields)
  const parseResult = resumeDocumentSchema.passthrough().safeParse(body.document);
  if (!parseResult.success) {
    console.warn('[compile] Zod validation warning:', parseResult.error.message);
  }

  const document = parseResult.success
    ? parseResult.data
    : (body.document as z.infer<typeof resumeDocumentSchema>);

  // 2. Determine initial LaTeX source
  let texSource: string;
  let usedRawLatex = false;

  if (document.rawLatex) {
    console.log(`[compile] Using raw LaTeX source (${document.rawLatex.length} chars)`);
    texSource = document.rawLatex;
    usedRawLatex = true;
  } else {
    if (!templates[document.templateId]) {
      return NextResponse.json(
        { error: `Unknown template: ${document.templateId}` },
        { status: 400 }
      );
    }
    texSource = generateLatex(document);
  }

  // 3. Compile LaTeX to PDF
  let lastError = '';

  try {
    console.log(`[compile] Compiling ${texSource.length} chars...`);
    const pdfBuffer = await compileLatex(texSource);
    return pdfResponse(pdfBuffer, document);
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.warn(`[compile] Compilation failed: ${sanitizeError(lastError)}`);
  }

  // 4. Fallback: template rendering (only if rawLatex was the source)
  if (usedRawLatex && templates[document.templateId || 'classic']) {
    try {
      const fallbackTemplate = templates[document.templateId] ? document.templateId : 'classic';
      const templateSource = generateLatex({ ...document, templateId: fallbackTemplate });
      console.log(`[compile] Fallback: template rendering (${templateSource.length} chars)...`);
      const pdfBuffer = await compileLatex(templateSource);
      console.log('[compile] Template fallback succeeded');
      return pdfResponse(pdfBuffer, document);
    } catch {
      // Even template failed -- give up
    }
  }

  // All attempts exhausted
  console.error('[compile] All compilation attempts failed');
  return NextResponse.json(
    { error: 'Compilation failed', details: sanitizeError(lastError) },
    { status: 500 }
  );
}

/**
 * Build a PDF response with proper headers.
 */
function pdfResponse(
  pdfBuffer: Buffer,
  document: { metadata: { firstName?: string; lastName?: string } }
): NextResponse {
  const firstName = (document.metadata.firstName || 'Resume').replace(/[^a-zA-Z0-9]/g, '');
  const lastName = (document.metadata.lastName || '').replace(/[^a-zA-Z0-9]/g, '');
  const fileNameBase = [firstName, lastName].filter(Boolean).join('_');

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileNameBase}_Resume.pdf"`,
      'Content-Length': pdfBuffer.length.toString(),
    },
  });
}
