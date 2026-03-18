/**
 * Experience Bank API - Single Entry Operations
 *
 * GET    /api/bank/[id] - Get a single entry
 * PUT    /api/bank/[id] - Update a single entry
 * DELETE /api/bank/[id] - Soft-delete (archive) a single entry
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { bankRepository } from '@/lib/db/bank-repository';
import { updateBankEntrySchema } from '@/lib/db/bank-schema';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { id } = await context.params;
    const entry = await bankRepository.findById(userId, id);

    if (!entry) {
      return NextResponse.json(
        { error: 'Entry not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(entry);
  } catch (error) {
    console.error('GET /api/bank/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch entry' },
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
    const parsed = updateBankEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await bankRepository.update(userId, id, parsed.data);

    if (!updated) {
      return NextResponse.json(
        { error: 'Entry not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PUT /api/bank/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update entry' },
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
    const archived = await bankRepository.archive(userId, id);

    if (!archived) {
      return NextResponse.json(
        { error: 'Entry not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(archived);
  } catch (error) {
    console.error('DELETE /api/bank/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to archive entry' },
      { status: 500 }
    );
  }
}
