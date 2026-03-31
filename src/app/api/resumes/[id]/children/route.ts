/**
 * Resume API - Children
 *
 * GET /api/resumes/[id]/children - Get direct children of a resume
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeRepository } from '@/lib/db/resume-repository';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const children = await resumeRepository.findChildren(userId, id);
    return NextResponse.json(children);
  } catch (error) {
    console.error('GET /api/resumes/[id]/children error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch children' },
      { status: 500 }
    );
  }
}
