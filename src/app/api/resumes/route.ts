/**
 * Resume API - List and Create
 *
 * GET  /api/resumes - List all resumes for the authenticated user
 * POST /api/resumes - Create a new resume
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeRepository } from '@/lib/db/resume-repository';
import { createResumeSchema } from '@/lib/db/resume-schema';

export async function GET(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const resumes = await resumeRepository.findAll(userId);
    return NextResponse.json(resumes);
  } catch (error) {
    console.error('GET /api/resumes error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch resumes' },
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
    const parsed = createResumeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const resume = await resumeRepository.create(userId, parsed.data);
    return NextResponse.json(resume, { status: 201 });
  } catch (error) {
    console.error('POST /api/resumes error:', error);
    return NextResponse.json(
      { error: 'Failed to create resume' },
      { status: 500 }
    );
  }
}
