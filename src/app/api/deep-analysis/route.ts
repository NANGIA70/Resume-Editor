/**
 * Deep Analysis API Route
 *
 * POST /api/deep-analysis - Run multi-persona AI analysis on a resume.
 *
 * Requires authentication via requireAuth().
 * Uses per-user Anthropic client (getAnthropicClientForUser).
 * Returns a DeepAnalysisResult with persona reviews and synthesis.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClientForUser } from '@/lib/ai/client';
import { runDeepAnalysis } from '@/lib/ai/deep-analysis-service';

/** Zod schema for the deep analysis request body */
const deepAnalysisRequestSchema = z.object({
  resumeDocument: z.object({}).passthrough(),
  jdContent: z.string().min(1, 'Job description content is required'),
  jdAnalysis: z.object({}).passthrough(),
  bankEntries: z.array(z.object({}).passthrough()).optional().default([]),
});

/**
 * POST /api/deep-analysis
 *
 * Run multi-persona deep analysis on a resume against a job description.
 *
 * @returns 200 with DeepAnalysisResult on success
 * @returns 400 for invalid input
 * @returns 401 for unauthenticated requests
 * @returns 502 for Claude API errors
 */
export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = deepAnalysisRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { resumeDocument, jdContent, jdAnalysis, bankEntries } = parsed.data;

    console.log(
      `[deep-analysis-api] POST /api/deep-analysis: ` +
      `user=${session.user.id}, jdLength=${jdContent.length}`
    );

    const client = await getAnthropicClientForUser(session.user.id);

    const result = await runDeepAnalysis(
      client,
      JSON.stringify(resumeDocument),
      jdContent,
      JSON.stringify(jdAnalysis),
      JSON.stringify(bankEntries)
    );

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error('[deep-analysis-api] POST /api/deep-analysis error:', err);

    // Claude API errors return 502
    if (err instanceof Error) {
      return NextResponse.json(
        { error: 'Deep analysis service error', message: err.message },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
