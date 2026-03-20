/**
 * Dedup Scan API - POST /api/bank/dedup
 *
 * Scans all non-archived experience bank entries for duplicates:
 * 1. Exact matches (same title, org, dates, bullets) are auto-removed silently
 * 2. Near-duplicates (fuzzy match >= 80%) are returned for user review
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
    const { pairs, autoRemovedIds } = detectDuplicates(entries);

    // Auto-remove exact duplicates silently
    if (autoRemovedIds.length > 0) {
      for (const id of autoRemovedIds) {
        await bankRepository.archive(userId, id);
      }
      console.log(`[dedup] Auto-removed ${autoRemovedIds.length} exact duplicates for user ${userId}`);
    }

    console.log(`[dedup] Found ${pairs.length} near-duplicate pairs for user ${userId}`);

    return NextResponse.json({
      pairs,
      count: pairs.length,
      autoRemoved: autoRemovedIds.length,
    });
  } catch (err) {
    console.error('POST /api/bank/dedup error:', err);
    return NextResponse.json(
      { error: 'Failed to scan for duplicates' },
      { status: 500 }
    );
  }
}
