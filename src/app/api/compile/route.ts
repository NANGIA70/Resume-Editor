/**
 * POST /api/compile
 *
 * Accepts a ResumeDocument JSON and returns a compiled PDF binary.
 *
 * Compilation strategy:
 * 1. Try rawLatex if present
 * 2. If rawLatex fails, ask Claude to fix it (max 2 retries)
 * 3. Template rendering ONLY as absolute last resort
 * 4. If all fail, return 500
 *
 * Requires authentication via requireAuth().
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClient } from '@/lib/ai/client';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import { generateLatex, templates } from '@/lib/latex/templates/index';
import { compileLatex } from '@/lib/latex/compiler';

const MAX_CLAUDE_RETRIES = 2;

function sanitizeError(message: string): string {
  return message.replace(/\/[^\s]+\/resume-[a-f0-9]+/g, '[tempdir]');
}

async function askClaudeToFixLatex(
  texSource: string,
  compilationError: string
): Promise<string | null> {
  try {
    const client = getAnthropicClient();
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16384,
      messages: [
        {
          role: 'user',
          content: `You are a LaTeX expert. The following LaTeX source failed to compile with pdflatex. Fix the LaTeX so it compiles successfully. Return ONLY the fixed LaTeX source code, nothing else. No markdown code fences, no explanations. Preserve ALL formatting, custom commands, and document structure.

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
      if (fixed.startsWith('```')) {
        fixed = fixed.replace(/^```(?:latex|tex)?\n?/, '').replace(/\n?```$/, '');
      }
      return fixed;
    }
    return null;
  } catch (err) {
    console.error('[compile] Claude fix failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parseResult = resumeDocumentSchema.passthrough().safeParse(body.document);
  if (!parseResult.success) {
    console.warn('[compile] Zod warning:', parseResult.error.message);
  }
  const document = parseResult.success
    ? parseResult.data
    : (body.document as z.infer<typeof resumeDocumentSchema>);

  // Determine LaTeX source
  let texSource: string;
  let usedRawLatex = false;

  if (document.rawLatex) {
    console.log(`[compile] Using rawLatex (${document.rawLatex.length} chars)`);
    texSource = document.rawLatex;
    usedRawLatex = true;
  } else {
    if (!templates[document.templateId]) {
      return NextResponse.json({ error: `Unknown template: ${document.templateId}` }, { status: 400 });
    }
    texSource = generateLatex(document);
  }

  // Step 1: Try compiling as-is
  let lastError = '';
  try {
    const pdfBuffer = await compileLatex(texSource);
    return pdfResponse(pdfBuffer, document);
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    console.warn(`[compile] Direct compilation failed: ${sanitizeError(lastError)}`);
  }

  // Step 2: If rawLatex failed, ask Claude to fix it (max 2 retries)
  if (usedRawLatex) {
    try {
      for (let retry = 1; retry <= MAX_CLAUDE_RETRIES; retry++) {
        console.log(`[compile] Claude fix attempt ${retry}/${MAX_CLAUDE_RETRIES}...`);
        const fixedLatex = await askClaudeToFixLatex(texSource, lastError);

        if (!fixedLatex) {
          console.warn(`[compile] Claude returned no fix on attempt ${retry}`);
          continue;
        }

        try {
          const pdfBuffer = await compileLatex(fixedLatex);
          console.log(`[compile] Claude fix succeeded on attempt ${retry}`);
          return pdfResponse(pdfBuffer, document);
        } catch (err) {
          lastError = err instanceof Error ? err.message : String(err);
          texSource = fixedLatex;
          console.warn(`[compile] Claude fix attempt ${retry} still failed: ${sanitizeError(lastError)}`);
        }
      }
    } catch (clientErr) {
      console.warn('[compile] Claude unavailable:', clientErr instanceof Error ? clientErr.message : clientErr);
    }
  }

  // Step 3: ABSOLUTE LAST RESORT — template rendering
  if (usedRawLatex && templates[document.templateId || 'classic']) {
    try {
      const fallbackTemplate = templates[document.templateId] ? document.templateId : 'classic';
      const templateSource = generateLatex({ ...document, templateId: fallbackTemplate });
      console.log(`[compile] LAST RESORT: template rendering (${templateSource.length} chars)...`);
      const pdfBuffer = await compileLatex(templateSource);
      console.warn('[compile] Template last resort succeeded — rawLatex formatting lost');
      return pdfResponse(pdfBuffer, document);
    } catch {
      // Even template failed
    }
  }

  console.error('[compile] All compilation attempts failed');
  return NextResponse.json(
    { error: 'Compilation failed', details: sanitizeError(lastError) },
    { status: 500 }
  );
}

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
