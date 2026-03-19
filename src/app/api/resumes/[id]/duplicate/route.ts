/**
 * Resume API - Duplicate
 *
 * POST /api/resumes/[id]/duplicate - Create a copy of an existing resume
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeRepository } from '@/lib/db/resume-repository';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const duplicate = await resumeRepository.duplicate(userId, id);

    if (!duplicate) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(duplicate, { status: 201 });
  } catch (error) {
    console.error('POST /api/resumes/[id]/duplicate error:', error);
    return NextResponse.json(
      { error: 'Failed to duplicate resume' },
      { status: 500 }
    );
  }
}
