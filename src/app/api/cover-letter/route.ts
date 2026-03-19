/**
 * POST /api/cover-letter
 *
 * Generates a cover letter using Claude AI.
 *
 * Accepts format (table/prose), resume data, JD content, and user details.
 * Returns the generated content (for editing) and complete LaTeX (for PDF).
 *
 * Requires authentication via requireAuth().
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClientForUser } from '@/lib/ai/client';
import { generateCoverLetter } from '@/lib/ai/cover-letter-service';

const requestSchema = z.object({
  format: z.enum(['table', 'prose']),
  resumeDocument: z.record(z.unknown()),
  jdContent: z.string().min(1),
  jdAnalysis: z.record(z.unknown()).nullable().optional(),
  bankEntries: z.array(z.record(z.unknown())).optional().default([]),
  userName: z.string().min(1),
  userEmail: z.string().min(1),
  userPhone: z.string().optional().default(''),
  companyName: z.string().min(1),
  recipientName: z.string().optional().default('Hiring Manager'),
});

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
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

  const data = parseResult.data;

  try {
    const client = await getAnthropicClientForUser(session.user.id);
    const result = await generateCoverLetter(client, {
      format: data.format,
      resumeJson: data.resumeDocument,
      jdContent: data.jdContent,
      jdAnalysis: data.jdAnalysis ?? null,
      bankEntries: data.bankEntries,
      userName: data.userName,
      userEmail: data.userEmail,
      userPhone: data.userPhone,
      companyName: data.companyName,
      recipientName: data.recipientName,
    });

    return NextResponse.json({
      content: result.content,
      latex: result.latex,
      format: result.format,
    });
  } catch (err) {
    console.error('[cover-letter] Generation failed:', err);
    return NextResponse.json(
      { error: 'Cover letter generation failed', details: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
