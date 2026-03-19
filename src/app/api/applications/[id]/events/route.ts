/**
 * Applications API - Timeline Events
 *
 * GET  /api/applications/[id]/events - Get all timeline events for an application
 * POST /api/applications/[id]/events - Create a custom timeline event (interview round / note)
 * PUT  /api/applications/[id]/events - Update a timeline event's occurredAt date
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { applicationRepository } from '@/lib/db/application-repository';
import { updateEventDateSchema, createEventSchema } from '@/lib/db/application-schema';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const events = await applicationRepository.getEvents(userId, id);
    return NextResponse.json(events);
  } catch (error) {
    console.error('GET /api/applications/[id]/events error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch timeline events' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const created = await applicationRepository.createEvent(
      userId,
      id,
      parsed.data
    );

    if (!created) {
      return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error('POST /api/applications/[id]/events error:', error);
    return NextResponse.json(
      { error: 'Failed to create event' },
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
    const parsed = updateEventDateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await applicationRepository.updateEventDate(
      userId,
      id,
      parsed.data.eventId,
      parsed.data.occurredAt
    );

    if (!updated) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/applications/[id]/events error:', error);
    return NextResponse.json(
      { error: 'Failed to update event date' },
      { status: 500 }
    );
  }
}
