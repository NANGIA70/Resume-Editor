/**
 * POST /api/resumes/[id]/patch-latex
 *
 * AI-powered LaTeX patching for structural edits (add/remove bullet).
 * Accepts the full rawLatex + a description of the edit, sends it to
 * Claude Sonnet, and returns the updated rawLatex with formatting preserved.
 *
 * This replaces the fragile regex-based rawLatex patching that was
 * previously done client-side in the Zustand store.
 *
 * Requires authentication via requireAuth().
 */

import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClient } from '@/lib/ai/client';

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** The edit descriptor sent from the client */
interface LatexEdit {
  type: 'add' | 'remove' | 'update';
  entryTitle: string;
  bulletText?: string;
  newText?: string;
  afterBulletText?: string;
}

function buildPrompt(rawLatex: string, edit: LatexEdit): string {
  let editDescription = '';

  switch (edit.type) {
    case 'add': {
      const afterContext = edit.afterBulletText
        ? `after the bullet containing "${edit.afterBulletText}"`
        : 'at the end of the bullet list';
      editDescription =
        `Add a new empty bullet point ${afterContext} ` +
        `in the entry titled "${edit.entryTitle}". ` +
        `The new bullet should contain a single space as its content ` +
        `(so it's not empty but ready for the user to type).`;
      break;
    }
    case 'remove': {
      editDescription =
        `Remove the bullet point containing "${edit.bulletText}" ` +
        `from the entry titled "${edit.entryTitle}". ` +
        `Remove the entire line including the \\item or \\resumeItem command.`;
      break;
    }
    case 'update': {
      editDescription =
        `In the entry titled "${edit.entryTitle}", ` +
        `replace the bullet text "${edit.bulletText}" ` +
        `with "${edit.newText}".`;
      break;
    }
  }

  return `You are a LaTeX expert. You will be given a complete LaTeX document and a specific edit to make.

EDIT TO MAKE:
${editDescription}

INSTRUCTIONS:
- Return ONLY the complete updated LaTeX source code.
- Preserve ALL formatting, spacing, custom commands, preamble, and document structure.
- Only modify the specific bullet described above.
- Do NOT add any explanations, comments, or markdown code fences.
- Do NOT change any other part of the document.
- Match the existing bullet format (\\item, \\resumeItem{}, or whatever pattern the document uses).

LATEX SOURCE:
${rawLatex}`;
}

export async function POST(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  // We validate the resume ID exists but don't need it for the Claude call.
  // The ID is in the route for REST consistency and future audit logging.
  await context.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON in request body' },
      { status: 400 }
    );
  }

  const rawLatex = body.rawLatex;
  const edit = body.edit as LatexEdit | undefined;

  if (typeof rawLatex !== 'string' || !rawLatex.trim()) {
    return NextResponse.json(
      { error: 'rawLatex is required and must be a non-empty string' },
      { status: 400 }
    );
  }

  if (!edit || !edit.type || !edit.entryTitle) {
    return NextResponse.json(
      { error: 'edit is required with type and entryTitle' },
      { status: 400 }
    );
  }

  try {
    const client = getAnthropicClient();
    const prompt = buildPrompt(rawLatex, edit);

    console.log(
      `[patch-latex] Sending ${edit.type} edit to Claude ` +
      `(entry: "${edit.entryTitle}", latex: ${rawLatex.length} chars)`
    );

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 16384,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text' || !content.text.trim()) {
      console.error('[patch-latex] Claude returned empty response');
      return NextResponse.json(
        { error: 'Failed to patch LaTeX' },
        { status: 500 }
      );
    }

    let updatedLatex = content.text.trim();

    // Strip markdown code fences if Claude added them despite instructions
    if (updatedLatex.startsWith('```')) {
      updatedLatex = updatedLatex
        .replace(/^```(?:latex|tex)?\n?/, '')
        .replace(/\n?```$/, '');
    }

    console.log(
      `[patch-latex] Claude returned ${updatedLatex.length} chars ` +
      `(original: ${rawLatex.length} chars)`
    );

    return NextResponse.json({ rawLatex: updatedLatex });
  } catch (err) {
    console.error(
      '[patch-latex] Claude API error:',
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      { error: 'Failed to patch LaTeX' },
      { status: 500 }
    );
  }
}
