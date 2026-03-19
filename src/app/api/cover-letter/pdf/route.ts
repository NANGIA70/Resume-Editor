/**
 * POST /api/cover-letter/pdf
 *
 * Compiles a LaTeX cover letter to PDF.
 *
 * Accepts a complete LaTeX string and returns the compiled PDF binary.
 * Uses the same compileLatex pipeline as the resume compile route.
 *
 * Requires authentication via requireAuth().
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { compileLatex } from '@/lib/latex/compiler';

const requestSchema = z.object({
  latex: z.string().min(1, 'LaTeX source is required'),
});

export async function POST(request: Request) {
  const { error } = await requireAuth();
  if (error) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parseResult = requestSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parseResult.error.format() },
      { status: 400 },
    );
  }

  try {
    const pdfBuffer = await compileLatex(parseResult.data.latex);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="cover-letter.pdf"',
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (err) {
    console.error('[cover-letter/pdf] Compilation failed:', err);
    return NextResponse.json(
      {
        error: 'LaTeX compilation failed',
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 422 },
    );
  }
}
