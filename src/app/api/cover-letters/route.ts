/**
 * Cover Letter API - List and Create
 *
 * GET  /api/cover-letters - List cover letters (optionally filtered by resumeId)
 * POST /api/cover-letters - Create a new cover letter
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { coverLetterRepository } from '@/lib/db/cover-letter-repository';
import { createCoverLetterSchema } from '@/lib/db/cover-letter-schema';

export async function GET(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { searchParams } = new URL(request.url);
    const resumeId = searchParams.get('resumeId');

    const coverLetters = resumeId
      ? await coverLetterRepository.findByResumeId(userId, resumeId)
      : await coverLetterRepository.findAll(userId);

    return NextResponse.json(coverLetters);
  } catch (error) {
    console.error('GET /api/cover-letters error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cover letters' },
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
    const parsed = createCoverLetterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const coverLetter = await coverLetterRepository.create(userId, parsed.data);
    return NextResponse.json(coverLetter, { status: 201 });
  } catch (error) {
    console.error('POST /api/cover-letters error:', error);
    return NextResponse.json(
      { error: 'Failed to create cover letter' },
      { status: 500 }
    );
  }
}
