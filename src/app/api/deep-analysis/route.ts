/**
 * Deep Analysis API Route
 *
 * POST /api/deep-analysis
 *
 * Two modes:
 *
 * 1. JUDGE MODE (when checkedGaps is present):
 *    Accepts persona reviews + checked gaps + intensity, runs the Opus judge,
 *    returns a TailoringResult directly. This replaces the old synthesis +
 *    separate tailoring call when Deep Analysis is ON.
 *
 * 2. LEGACY MODE (when checkedGaps is absent):
 *    Runs the full old pipeline (personas + synthesis) for backward compat.
 *
 * Requires authentication via requireAuth().
 * Uses per-user Anthropic client (getAnthropicClientForUser).
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClientForUser } from '@/lib/ai/client';
import { runDeepAnalysis, runJudge } from '@/lib/ai/deep-analysis-service';
import type { PersonaReview } from '@/lib/ai/deep-analysis-service';

/** Zod schema for the deep analysis request body */
const deepAnalysisRequestSchema = z.object({
  resumeDocument: z.object({}).passthrough(),
  jdContent: z.string().min(1, 'Job description content is required'),
  jdAnalysis: z.object({}).passthrough(),
  bankEntries: z.array(z.object({}).passthrough()).optional().default([]),
  // Judge mode fields (optional -- when present, runs judge instead of legacy)
  checkedGaps: z.array(z.string()).optional(),
  personaReviews: z.array(z.object({}).passthrough()).optional(),
  intensity: z.string().optional(),
});

/**
 * POST /api/deep-analysis
 *
 * @returns 200 with TailoringResult (judge mode) or DeepAnalysisResult (legacy mode)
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

    const {
      resumeDocument,
      jdContent,
      jdAnalysis,
      bankEntries,
      checkedGaps,
      personaReviews,
      intensity,
    } = parsed.data;

    const client = await getAnthropicClientForUser(session.user.id);

    // --- Judge Mode ---
    if (checkedGaps && personaReviews && intensity) {
      console.log(
        `[deep-analysis-api] POST /api/deep-analysis (JUDGE MODE): ` +
        `user=${session.user.id}, gaps=${checkedGaps.length}, intensity=${intensity}`
      );

      const result = await runJudge(
        client,
        personaReviews as unknown as PersonaReview[],
        checkedGaps,
        JSON.stringify(resumeDocument),
        jdContent,
        JSON.stringify(jdAnalysis),
        JSON.stringify(bankEntries),
        intensity
      );

      return NextResponse.json(result, { status: 200 });
    }

    // --- Legacy Mode ---
    console.log(
      `[deep-analysis-api] POST /api/deep-analysis (LEGACY MODE): ` +
      `user=${session.user.id}, jdLength=${jdContent.length}`
    );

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
