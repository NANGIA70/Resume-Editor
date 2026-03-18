/**
 * Job Description API - List and Create
 *
 * GET  /api/jd - List JDs (supports ?archived=true filter)
 * POST /api/jd - Create a new JD (auto-triggers analysis via Claude Haiku)
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { jdRepository } from '@/lib/db/jd-repository';
import { createJobDescriptionSchema } from '@/lib/db/jd-schema';
import { analyzeJobDescription } from '@/lib/ai/jd-analyzer';

export async function GET(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { searchParams } = new URL(request.url);
    const filters: { archived?: boolean } = {};

    const archived = searchParams.get('archived');
    if (archived === 'true') {
      filters.archived = true;
    }

    const entries = await jdRepository.findAll(userId, filters);
    return NextResponse.json(entries);
  } catch (error) {
    console.error('[jd-api] GET /api/jd error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch job descriptions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    const parsed = createJobDescriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    // Create the JD first
    const jd = await jdRepository.create(userId, parsed.data);

    // Auto-trigger analysis via Claude Haiku
    try {
      const { analysis, keywords } = await analyzeJobDescription(jd.content);
      const updated = await jdRepository.updateAnalysis(userId, jd.id, analysis, keywords);
      return NextResponse.json(updated, { status: 201 });
    } catch (analysisError) {
      // If analysis fails, still return the created JD (analysis can be retried)
      console.error('[jd-api] Auto-analysis failed, returning JD without analysis:', analysisError);
      return NextResponse.json(jd, { status: 201 });
    }
  } catch (error) {
    console.error('[jd-api] POST /api/jd error:', error);
    return NextResponse.json(
      { error: 'Failed to create job description' },
      { status: 500 }
    );
  }
}
