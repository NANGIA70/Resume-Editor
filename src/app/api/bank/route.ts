/**
 * Experience Bank API - List and Create
 *
 * GET  /api/bank - List entries (supports ?category and ?archived filters)
 * POST /api/bank - Create a new entry
 */
import { NextResponse } from 'next/server';
import { bankRepository } from '@/lib/db/bank-repository';
import { createBankEntrySchema } from '@/lib/db/bank-schema';

export async function GET(request: Request) {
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

    const entries = await bankRepository.findAll(filters);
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
  try {
    const body = await request.json();
    const parsed = createBankEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const entry = await bankRepository.create(parsed.data);
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('POST /api/bank error:', error);
    return NextResponse.json(
      { error: 'Failed to create entry' },
      { status: 500 }
    );
  }
}
