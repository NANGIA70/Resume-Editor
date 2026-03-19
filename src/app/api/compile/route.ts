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
import { z } from 'zod';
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

  // 1. Validate the document with Zod (lenient — strip unknown fields but don't reject)
  const parseResult = resumeDocumentSchema.passthrough().safeParse(body.document);
  if (!parseResult.success) {
    // Log but try to compile anyway — better to attempt PDF than reject
    console.warn('[compile] Zod validation warning:', parseResult.error.message);
  }

  const document = parseResult.success ? parseResult.data : (body.document as z.infer<typeof resumeDocumentSchema>);

  // Determine LaTeX source: rawLatex (direct) or template rendering
  let texSource: string;
  let usedRawLatex = false;

  if (document.rawLatex) {
    // Raw LaTeX path: compile user's original LaTeX directly
    console.log(`[compile] Using raw LaTeX source (${document.rawLatex.length} chars)`);
    texSource = document.rawLatex;
    usedRawLatex = true;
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

  // 4. Compile to PDF (with rawLatex fallback to template if compilation fails)
  try {
    console.log(`[compile] Compiling ${texSource.length} chars of LaTeX...`);
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await compileLatex(texSource);
    } catch (rawErr) {
      if (usedRawLatex) {
        // rawLatex failed — fall back to template rendering
        console.warn('[compile] Raw LaTeX failed, falling back to template rendering:', rawErr instanceof Error ? rawErr.message : rawErr);
        const fallbackTemplate = templates[document.templateId] ? document.templateId : 'classic';
        texSource = generateLatex({ ...document, templateId: fallbackTemplate });
        pdfBuffer = await compileLatex(texSource);
        console.log('[compile] Template fallback succeeded');
      } else {
        throw rawErr;
      }
    }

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
