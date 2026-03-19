/**
 * POST /api/compile
 *
 * Accepts a ResumeDocument JSON and returns a compiled PDF binary.
 * Validates the document with Zod, dispatches to the correct template,
 * compiles LaTeX to PDF, and returns the result.
 *
 * Requires authentication via requireAuth().
 * This is a non-AI route -- no API key check needed.
 */

import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import { generateLatex, templates } from '@/lib/latex/templates/index';
import { compileLatex } from '@/lib/latex/compiler';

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

  // 1. Validate the document with Zod
  const parseResult = resumeDocumentSchema.safeParse(body.document);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid document', details: parseResult.error.message },
      { status: 400 }
    );
  }

  const document = parseResult.data;

  // Determine LaTeX source: rawLatex (direct) or template rendering
  let texSource: string;

  if (document.rawLatex) {
    // Raw LaTeX path: compile user's original LaTeX directly
    console.log(`[compile] Using raw LaTeX source (${document.rawLatex.length} chars)`);
    texSource = document.rawLatex;
  } else {
    // Template rendering path: check template exists and generate LaTeX
    // 2. Check template exists
    if (!templates[document.templateId]) {
      return NextResponse.json(
        { error: `Unknown template: ${document.templateId}` },
        { status: 400 }
      );
    }

    // 3. Generate LaTeX source
    texSource = generateLatex(document);
  }

  // 4. Compile to PDF
  try {
    console.log(`[compile] Compiling ${texSource.length} chars of LaTeX...`);
    const pdfBuffer = await compileLatex(texSource);

    // Sanitize filename: strip non-alphanumeric chars except underscores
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
  } catch (error) {
    // Sanitize error messages: strip temp dir paths
    const message =
      error instanceof Error ? error.message : 'Unknown compilation error';
    const sanitized = message.replace(
      /\/[^\s]+\/resume-[a-f0-9]+/g,
      '[tempdir]'
    );

    console.error('[compile] LaTeX compilation failed:', sanitized);
    return NextResponse.json(
      { error: 'Compilation failed', details: sanitized },
      { status: 500 }
    );
  }
}
