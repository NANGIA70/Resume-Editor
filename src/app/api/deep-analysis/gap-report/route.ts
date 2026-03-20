/**
 * Gap Report API Route
 *
 * POST /api/deep-analysis/gap-report
 *
 * Phase 1 of the new Deep Analysis pipeline:
 * 1. Runs 4 persona analyses in parallel (Sonnet)
 * 2. Builds an interactive gap report from persona outputs
 * 3. Returns persona reviews + gap report for user interaction
 *
 * The editor shows the gap report UI, user interacts (unchecks gaps),
 * then calls POST /api/deep-analysis with checkedGaps for the judge step.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClientForUser } from '@/lib/ai/client';
import { runPersonas, buildGapReport } from '@/lib/ai/deep-analysis-service';

/** Zod schema for the gap report request body */
const gapReportRequestSchema = z.object({
  resumeDocument: z.object({}).passthrough(),
  jdContent: z.string().min(1, 'Job description content is required'),
  jdAnalysis: z.object({}).passthrough(),
  bankEntries: z.array(z.object({}).passthrough()).optional().default([]),
});

/**
 * POST /api/deep-analysis/gap-report
 *
 * Run personas and build an interactive gap report.
 *
 * @returns 200 with { reviews, gapReport }
 * @returns 400 for invalid input
 * @returns 401 for unauthenticated requests
 * @returns 502 for Claude API errors
 */
export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = gapReportRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { resumeDocument, jdContent, jdAnalysis, bankEntries } = parsed.data;

    console.log(
      `[gap-report-api] POST /api/deep-analysis/gap-report: ` +
      `user=${session.user.id}, jdLength=${jdContent.length}`
    );

    const client = await getAnthropicClientForUser(session.user.id);

    // Phase 1: Run all 4 personas in parallel
    const reviews = await runPersonas(
      client,
      JSON.stringify(resumeDocument),
      jdContent,
      JSON.stringify(jdAnalysis),
      JSON.stringify(bankEntries)
    );

    // Phase 2: Build the gap report from persona outputs
    const gapReport = buildGapReport(reviews);

    console.log(
      `[gap-report-api] Gap report built: ${gapReport.items.length} items, ` +
      `currentScore=${gapReport.currentScore}, ` +
      `projected=${gapReport.projectedScoreRange.min}-${gapReport.projectedScoreRange.max}`
    );

    return NextResponse.json({ reviews, gapReport }, { status: 200 });
  } catch (err) {
    console.error('[gap-report-api] POST /api/deep-analysis/gap-report error:', err);

    if (err instanceof Error) {
      return NextResponse.json(
        { error: 'Gap report generation failed', message: err.message },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
