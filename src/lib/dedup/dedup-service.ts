/**
 * Dedup detection service for experience bank entries.
 *
 * Uses fuzzball for fuzzy string matching to identify near-duplicate
 * entries that likely came from parsing multiple resumes.
 *
 * Two-level matching:
 * 1. Entry-level: title + organization + dates via token_set_ratio
 * 2. Bullet-level: individual bullet text via ratio (greedy best-match)
 *
 * Server-side only — fuzzball must not be imported on the client.
 */
import * as fuzz from 'fuzzball';
import type { ExperienceBankEntry, ExperienceBankBullet } from '@/types/experience-bank';
import type { DuplicatePair, BulletMatch } from './dedup-types';

/** Minimum entry-level similarity score to consider a pair as duplicates */
const ENTRY_THRESHOLD = 80;

/** Minimum bullet-level similarity score to include in bullet matches */
const BULLET_THRESHOLD = 70;

/**
 * Build a signature string from an entry's key identifying fields.
 * Concatenates title, organization, startDate, and endDate (skipping empty values).
 */
function buildEntrySignature(entry: ExperienceBankEntry): string {
  return [entry.title, entry.organization, entry.startDate, entry.endDate]
    .filter(Boolean)
    .join(' ');
}

/**
 * Detect near-duplicate entry pairs from a list of experience bank entries.
 *
 * Pre-groups entries by category (only compares job-to-job, project-to-project, etc.)
 * to avoid false positives across different entry types.
 *
 * @param entries - Array of experience bank entries to scan
 * @returns Array of duplicate pairs with entry and bullet similarity scores
 */
export function detectDuplicates(entries: ExperienceBankEntry[]): DuplicatePair[] {
  if (entries.length < 2) return [];

  // Group entries by category
  const groups = new Map<string, ExperienceBankEntry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.category) ?? [];
    list.push(entry);
    groups.set(entry.category, list);
  }

  const pairs: DuplicatePair[] = [];

  for (const group of groups.values()) {
    if (group.length < 2) continue;

    // Compare all pairs within the category group
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];

        const sigA = buildEntrySignature(a);
        const sigB = buildEntrySignature(b);

        const entryScore = fuzz.token_set_ratio(sigA, sigB);

        if (entryScore >= ENTRY_THRESHOLD) {
          const bulletMatches = matchBullets(a.bullets, b.bullets);
          pairs.push({ entryA: a, entryB: b, entryScore, bulletMatches });
        }
      }
    }
  }

  return pairs;
}

/**
 * Match bullets between two entries using greedy best-match.
 *
 * For each bullet in A, finds the best-scoring unmatched bullet in B.
 * Only includes matches that meet the BULLET_THRESHOLD.
 * Marks used B bullets to prevent double-matching.
 *
 * @param bulletsA - Bullets from entry A
 * @param bulletsB - Bullets from entry B
 * @returns Array of bullet matches with similarity scores
 */
export function matchBullets(
  bulletsA: ExperienceBankBullet[],
  bulletsB: ExperienceBankBullet[]
): BulletMatch[] {
  if (bulletsA.length === 0 || bulletsB.length === 0) return [];

  const usedB = new Set<number>();
  const matches: BulletMatch[] = [];

  for (const bulletA of bulletsA) {
    let bestScore = 0;
    let bestIdx = -1;

    for (let j = 0; j < bulletsB.length; j++) {
      if (usedB.has(j)) continue;
      const score = fuzz.ratio(bulletA.text, bulletsB[j].text);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = j;
      }
    }

    if (bestIdx >= 0 && bestScore >= BULLET_THRESHOLD) {
      usedB.add(bestIdx);
      matches.push({
        bulletA: { id: bulletA.id, text: bulletA.text },
        bulletB: { id: bulletsB[bestIdx].id, text: bulletsB[bestIdx].text },
        score: bestScore,
      });
    }
  }

  return matches;
}
