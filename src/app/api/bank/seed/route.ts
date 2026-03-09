/**
 * Experience Bank API - Bulk Seed
 *
 * POST /api/bank/seed - Bulk-create entries from parsed resume data
 */
import { NextResponse } from 'next/server';
import { bankRepository } from '@/lib/db/bank-repository';
import { createBankEntrySchema } from '@/lib/db/bank-schema';
import { z } from 'zod';

const seedRequestSchema = z
  .array(createBankEntrySchema)
  .min(1, 'At least one entry is required');

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = seedRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const entries = await bankRepository.bulkCreate(parsed.data);
    return NextResponse.json(entries, { status: 201 });
  } catch (error) {
    console.error('POST /api/bank/seed error:', error);
    return NextResponse.json(
      { error: 'Failed to seed entries' },
      { status: 500 }
    );
  }
}
