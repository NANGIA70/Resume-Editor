/**
 * Job Description API - Re-analyze
 *
 * POST /api/jd/[id]/analyze - Re-analyze a JD (regenerate keywords and analysis)
 */
import { NextResponse } from 'next/server';
import { jdRepository } from '@/lib/db/jd-repository';
import { analyzeJobDescription } from '@/lib/ai/jd-analyzer';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const jd = await jdRepository.findById(id);

    if (!jd) {
      return NextResponse.json(
        { error: 'Job description not found' },
        { status: 404 }
      );
    }

    try {
      const { analysis, keywords } = await analyzeJobDescription(jd.content);
      const updated = await jdRepository.updateAnalysis(jd.id, analysis, keywords);
      return NextResponse.json(updated);
    } catch (analysisError) {
      console.error('[jd-api] Analysis failed:', analysisError);
      return NextResponse.json(
        { error: 'JD analysis failed. Please try again.' },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error('[jd-api] POST /api/jd/[id]/analyze error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze job description' },
      { status: 500 }
    );
  }
}
