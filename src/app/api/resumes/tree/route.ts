/**
 * Resume API - Tree
 *
 * GET /api/resumes/tree - Get all resumes for the user with child count map
 *
 * Returns a flat array of resumes plus a childCounts map for badge display.
 * Client builds the tree hierarchy using buildTree() from types/lineage.
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeRepository } from '@/lib/db/resume-repository';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const allResumes = await resumeRepository.findAll(userId);

    // Build childCounts map: { parentId: number_of_children }
    const childCounts: Record<string, number> = {};
    for (const resume of allResumes) {
      if (resume.parentResumeId) {
        childCounts[resume.parentResumeId] =
          (childCounts[resume.parentResumeId] || 0) + 1;
      }
    }

    return NextResponse.json({ resumes: allResumes, childCounts });
  } catch (error) {
    console.error('GET /api/resumes/tree error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch resume tree' },
      { status: 500 }
    );
  }
}
