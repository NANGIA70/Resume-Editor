/**
 * POST /api/compile
 *
 * Accepts a ResumeDocument JSON and returns a compiled PDF binary.
 * Validates the document with Zod, dispatches to the correct template,
 * compiles LaTeX to PDF, and returns the result.
 *
 * Compilation strategy (with fallbacks):
 * 1. Try rawLatex if present
 * 2. If rawLatex fails, fall back to template rendering
 * 3. If template rendering fails, ask Claude Sonnet to fix the LaTeX (max 2 retries)
 * 4. If all retries fail, return 500
 *
 * Requires authentication via requireAuth().
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import { generateLatex, templates } from '@/lib/latex/templates/index';
import { compileLatex } from '@/lib/latex/compiler';

const MAX_CLAUDE_RETRIES = 2;

/**
 * Ask Claude Sonnet to fix broken LaTeX source based on the compilation error.
 */
async function askClaudeToFixLatex(
  texSource: string,
  compilationError: string,
  apiKey: string
): Promise<string | null> {
  try {
    const client = new Anthropic({ apiKey });

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16384,
      messages: [
        {
          role: 'user',
          content: `You are a LaTeX expert. The following LaTeX source failed to compile with pdflatex. Fix the LaTeX so it compiles successfully. Return ONLY the fixed LaTeX source code, nothing else. No markdown code fences, no explanations.

COMPILATION ERROR:
${compilationError}

LATEX SOURCE:
${texSource}`,
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text' && content.text.trim()) {
      let fixed = content.text.trim();
      // Strip markdown code fences if Claude added them despite instructions
      if (fixed.startsWith('```')) {
        fixed = fixed.replace(/^```(?:latex|tex)?\n?/, '').replace(/\n?```$/, '');
      }
      return fixed;
    }
    return null;
  } catch (err) {
    console.error('[compile] Claude fix request failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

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

  // 1. Validate the document with Zod (lenient — don't reject on extra fields)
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

  // 3. Compile with fallback chain: rawLatex -> template -> Claude fix (x2)
  let lastError = '';

  // Attempt 1: compile current source
  try {
    console.log(`[compile] Attempt 1: Compiling ${texSource.length} chars...`);
    const pdfBuffer = await compileLatex(texSource);
    return pdfResponse(pdfBuffer, document);
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.warn(`[compile] Attempt 1 failed: ${sanitizeError(lastError)}`);
  }

  // Attempt 2: if rawLatex failed, try template rendering
  if (usedRawLatex) {
    try {
      const fallbackTemplate = templates[document.templateId] ? document.templateId : 'classic';
      texSource = generateLatex({ ...document, templateId: fallbackTemplate });
      console.log(`[compile] Attempt 2: Template fallback (${texSource.length} chars)...`);
      const pdfBuffer = await compileLatex(texSource);
      console.log('[compile] Template fallback succeeded');
      return pdfResponse(pdfBuffer, document);
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[compile] Attempt 2 (template fallback) failed: ${sanitizeError(lastError)}`);
    }
  }

  // Attempts 3-4: Ask Claude to fix the LaTeX (max 2 retries)
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    for (let retry = 1; retry <= MAX_CLAUDE_RETRIES; retry++) {
      console.log(`[compile] Claude fix attempt ${retry}/${MAX_CLAUDE_RETRIES}...`);
      const fixedLatex = await askClaudeToFixLatex(texSource, lastError, apiKey);

      if (!fixedLatex) {
        console.warn(`[compile] Claude returned no fix on attempt ${retry}`);
        continue;
      }

      try {
        console.log(`[compile] Compiling Claude-fixed LaTeX (${fixedLatex.length} chars)...`);
        const pdfBuffer = await compileLatex(fixedLatex);
        console.log(`[compile] Claude fix succeeded on attempt ${retry}`);
        return pdfResponse(pdfBuffer, document);
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        texSource = fixedLatex; // Use Claude's version as input for next retry
        console.warn(`[compile] Claude fix attempt ${retry} still failed: ${sanitizeError(lastError)}`);
      }
    }
  } else {
    console.warn('[compile] No ANTHROPIC_API_KEY — skipping Claude fix attempts');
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
