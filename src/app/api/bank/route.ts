/**
 * Experience Bank API - List and Create
 *
 * GET  /api/bank - List entries (supports ?category and ?archived filters)
 * POST /api/bank - Create a new entry
 *
 * All handlers require authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { bankRepository } from '@/lib/db/bank-repository';
import { createBankEntrySchema } from '@/lib/db/bank-schema';

export async function GET(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const { searchParams } = new URL(request.url);
    const filters: { category?: string; archived?: boolean } = {};

    const category = searchParams.get('category');
    if (category) {
      filters.category = category;
    }

    const archived = searchParams.get('archived');
    if (archived === 'true') {
      filters.archived = true;
    }

    const entries = await bankRepository.findAll(userId, filters);
    return NextResponse.json(entries);
  } catch (error) {
    console.error('GET /api/bank error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch entries' },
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
    const parsed = createBankEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const entry = await bankRepository.create(userId, parsed.data);
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('POST /api/bank error:', error);
    return NextResponse.json(
      { error: 'Failed to create entry' },
      { status: 500 }
    );
  }
}
