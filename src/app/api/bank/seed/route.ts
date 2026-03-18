/**
 * Experience Bank API - Bulk Seed
 *
 * POST /api/bank/seed - Bulk-create entries from parsed resume data
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { bankRepository } from '@/lib/db/bank-repository';
import { createBankEntrySchema } from '@/lib/db/bank-schema';
import { z } from 'zod';

const seedRequestSchema = z
  .array(createBankEntrySchema)
  .min(1, 'At least one entry is required');

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    console.log('[seed] Received', Array.isArray(body) ? body.length : 0, 'entries');

    const parsed = seedRequestSchema.safeParse(body);

    if (!parsed.success) {
      console.error('[seed] Validation failed:', JSON.stringify(parsed.error.issues, null, 2));
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    console.log('[seed] Validation passed, bulk creating...');
    const entries = await bankRepository.bulkCreate(userId, parsed.data);
    console.log('[seed] Created', entries.length, 'entries');
    return NextResponse.json(entries, { status: 201 });
  } catch (error) {
    console.error('[seed] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to seed entries', details: message },
      { status: 500 }
    );
  }
}
