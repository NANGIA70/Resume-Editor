/**
 * Merge API - POST /api/bank/merge
 *
 * Merges two duplicate experience bank entries into a single canonical entry.
 * Archives both source entries after creating the merged result.
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { bankRepository } from '@/lib/db/bank-repository';
import type { ExperienceBankEntry, ExperienceBankBullet } from '@/types/experience-bank';
import type { BulletMatch } from '@/lib/dedup/dedup-types';
import { matchBullets } from '@/lib/dedup/dedup-service';

/* ---------- Request validation ---------- */

const mergeDecisionSchema = z.enum(['keep-left', 'keep-right', 'keep-both', 'merge']);

const bulletMergeActionSchema = z.object({
  bulletMatchIndex: z.number().int().min(0),
  decision: mergeDecisionSchema,
  mergedText: z.string().optional(),
});

const mergeRequestSchema = z.object({
  entryAId: z.string().min(1),
  entryBId: z.string().min(1),
  keepFieldsFrom: z.enum(['A', 'B']),
  bulletActions: z.array(bulletMergeActionSchema),
  unmatchedKeep: z.enum(['all', 'left-only', 'right-only']),
});

/* ---------- Handler ---------- */

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    const parsed = mergeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { entryAId, entryBId, keepFieldsFrom, bulletActions, unmatchedKeep } = parsed.data;

    // Fetch both entries
    const [entryA, entryB] = await Promise.all([
      bankRepository.findById(userId, entryAId),
      bankRepository.findById(userId, entryBId),
    ]);

    if (!entryA || !entryB) {
      return NextResponse.json(
        { error: 'One or both entries not found' },
        { status: 404 }
      );
    }

    // Determine primary entry for metadata fields
    const primary = keepFieldsFrom === 'A' ? entryA : entryB;

    // Re-run bullet matching to get the pairing
    const bulletMatches = matchBullets(entryA.bullets, entryB.bullets);

    // Build merged bullets from actions
    const mergedBullets: ExperienceBankBullet[] = [];
    const usedAIds = new Set<string>();
    const usedBIds = new Set<string>();

    for (const action of bulletActions) {
      if (action.bulletMatchIndex >= bulletMatches.length) continue;

      const match = bulletMatches[action.bulletMatchIndex];
      usedAIds.add(match.bulletA.id);
      usedBIds.add(match.bulletB.id);

      switch (action.decision) {
        case 'keep-left':
          mergedBullets.push(findBullet(entryA.bullets, match.bulletA.id));
          break;
        case 'keep-right':
          mergedBullets.push(findBullet(entryB.bullets, match.bulletB.id));
          break;
        case 'keep-both':
          mergedBullets.push(findBullet(entryA.bullets, match.bulletA.id));
          mergedBullets.push(findBullet(entryB.bullets, match.bulletB.id));
          break;
        case 'merge':
          if (action.mergedText) {
            const baseBullet = findBullet(
              keepFieldsFrom === 'A' ? entryA.bullets : entryB.bullets,
              keepFieldsFrom === 'A' ? match.bulletA.id : match.bulletB.id
            );
            mergedBullets.push({
              ...baseBullet,
              text: action.mergedText,
            });
          }
          break;
      }
    }

    // Append unmatched bullets based on unmatchedKeep setting
    const unmatchedA = entryA.bullets.filter((b) => !usedAIds.has(b.id));
    const unmatchedB = entryB.bullets.filter((b) => !usedBIds.has(b.id));

    if (unmatchedKeep === 'all') {
      mergedBullets.push(...unmatchedA, ...unmatchedB);
    } else if (unmatchedKeep === 'left-only') {
      mergedBullets.push(...unmatchedA);
    } else if (unmatchedKeep === 'right-only') {
      mergedBullets.push(...unmatchedB);
    }

    // Merge skills (union, deduplicated)
    const mergedSkills = [...new Set([...entryA.skills, ...entryB.skills])];

    // Create the canonical merged entry
    const canonicalEntry = await bankRepository.create(userId, {
      category: primary.category,
      title: primary.title,
      organization: primary.organization,
      location: primary.location,
      startDate: primary.startDate,
      endDate: primary.endDate,
      url: primary.url,
      description: primary.description,
      bullets: mergedBullets,
      skills: mergedSkills,
      relevanceContext: primary.relevanceContext,
      sourceResumeId: primary.sourceResumeId,
      archived: false,
    });

    // Archive both source entries
    await Promise.all([
      bankRepository.archive(userId, entryAId),
      bankRepository.archive(userId, entryBId),
    ]);

    return NextResponse.json(canonicalEntry, { status: 201 });
  } catch (err) {
    console.error('POST /api/bank/merge error:', err);
    return NextResponse.json(
      { error: 'Failed to merge entries' },
      { status: 500 }
    );
  }
}

/** Find a bullet by ID in an array, returns the bullet or a placeholder */
function findBullet(bullets: ExperienceBankBullet[], id: string): ExperienceBankBullet {
  return bullets.find((b) => b.id === id) ?? { id, text: '', skills: [] };
}
