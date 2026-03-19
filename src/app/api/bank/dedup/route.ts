/**
 * Dedup Scan API - POST /api/bank/dedup
 *
 * Scans all non-archived experience bank entries for near-duplicates
 * using fuzzy string matching. Returns duplicate pairs with similarity scores.
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { bankRepository } from '@/lib/db/bank-repository';
import { detectDuplicates } from '@/lib/dedup/dedup-service';

export async function POST() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const entries = await bankRepository.findAll(userId);
    const pairs = detectDuplicates(entries);

    console.log(`[dedup] Found ${pairs.length} duplicate pairs for user ${userId}`);

    return NextResponse.json({ pairs, count: pairs.length });
  } catch (err) {
    console.error('POST /api/bank/dedup error:', err);
    return NextResponse.json(
      { error: 'Failed to scan for duplicates' },
      { status: 500 }
    );
  }
}
