/**
 * Job Description API - Single JD Operations
 *
 * GET    /api/jd/[id] - Get a single JD with cached analysis
 * PUT    /api/jd/[id] - Update a JD (invalidates analysis if content/keywords change)
 * DELETE /api/jd/[id] - Soft-delete (archive) a JD
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { jdRepository } from '@/lib/db/jd-repository';
import { updateJobDescriptionSchema } from '@/lib/db/jd-schema';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const jd = await jdRepository.findById(userId, id);

    if (!jd) {
      return NextResponse.json(
        { error: 'Job description not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(jd);
  } catch (error) {
    console.error('[jd-api] GET /api/jd/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch job description' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateJobDescriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await jdRepository.update(userId, id, parsed.data);

    if (!updated) {
      return NextResponse.json(
        { error: 'Job description not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error('[jd-api] PUT /api/jd/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update job description' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const archived = await jdRepository.archive(userId, id);

    if (!archived) {
      return NextResponse.json(
        { error: 'Job description not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(archived);
  } catch (error) {
    console.error('[jd-api] DELETE /api/jd/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to archive job description' },
      { status: 500 }
    );
  }
}
