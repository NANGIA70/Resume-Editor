/**
 * Resume API - Single Resume Operations
 *
 * GET    /api/resumes/[id] - Get a single resume
 * PUT    /api/resumes/[id] - Update a single resume
 * DELETE /api/resumes/[id] - Hard-delete a resume
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { resumeRepository } from '@/lib/db/resume-repository';
import { updateResumeSchema } from '@/lib/db/resume-schema';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const resume = await resumeRepository.findById(userId, id);

    if (!resume) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(resume);
  } catch (error) {
    console.error('GET /api/resumes/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch resume' },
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
    const parsed = updateResumeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await resumeRepository.update(userId, id, parsed.data);

    if (!updated) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/resumes/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update resume' },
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

    // Check for children before delete — return 409 with details
    const hasChildren = await resumeRepository.hasChildren(userId, id);
    if (hasChildren) {
      const children = await resumeRepository.findChildren(userId, id);
      return NextResponse.json(
        { error: 'Cannot delete a resume with tailored versions. Delete or archive them first.', code: 'HAS_CHILDREN', childCount: children.length },
        { status: 409 }
      );
    }

    const deleted = await resumeRepository.remove(userId, id);

    if (!deleted) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/resumes/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to delete resume' },
      { status: 500 }
    );
  }
}
