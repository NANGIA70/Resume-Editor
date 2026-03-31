/**
 * Resume API - Clone for Tailoring
 *
 * POST /api/resumes/[id]/clone - Clone a resume as a child for tailoring
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeRepository } from '@/lib/db/resume-repository';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const cloneBodySchema = z.object({
  jdId: z.string().min(1),
  childName: z.string().min(1).max(300),
});

export async function POST(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = cloneBodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const child = await resumeRepository.cloneForTailoring(
      userId,
      id,
      parsed.data.jdId,
      parsed.data.childName
    );

    if (!child) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(child, { status: 201 });
  } catch (error) {
    console.error('POST /api/resumes/[id]/clone error:', error);
    return NextResponse.json(
      { error: 'Failed to clone resume' },
      { status: 500 }
    );
  }
}
