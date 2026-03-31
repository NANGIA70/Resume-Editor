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
 * Includes title, organization, dates, AND first 3 bullet texts for content differentiation.
 * Entries with the same title but different content will produce different signatures.
 */
function buildEntrySignature(entry: ExperienceBankEntry): string {
  const header = [entry.title, entry.organization, entry.startDate, entry.endDate]
    .filter(Boolean)
    .join(' ');
  // Include first 3 bullets to differentiate entries with identical headers but different content
  const bulletSample = entry.bullets
    .slice(0, 3)
    .map((b) => b.text)
    .join(' ');
  return bulletSample ? `${header} ${bulletSample}` : header;
}

/**
 * Count how many identifying header fields an entry has (title, org, dates).
 * Entries with sparse headers are harder to match confidently.
 */
function countHeaderFields(entry: ExperienceBankEntry): number {
  return [entry.title, entry.organization, entry.startDate, entry.endDate]
    .filter(Boolean).length;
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
/**
 * Check if two entries are EXACTLY identical (title, org, dates, all bullets).
 * Used for silent auto-dedup without user review.
 */
function isExactMatch(a: ExperienceBankEntry, b: ExperienceBankEntry): boolean {
  if (a.title !== b.title) return false;
  if (a.organization !== b.organization) return false;
  if (a.startDate !== b.startDate) return false;
  if (a.endDate !== b.endDate) return false;
  if (a.bullets.length !== b.bullets.length) return false;
  const textsA = a.bullets.map((bl) => bl.text).sort();
  const textsB = b.bullets.map((bl) => bl.text).sort();
  return textsA.every((t, i) => t === textsB[i]);
}

export interface DedupResult {
  /** Near-duplicate pairs requiring user review */
  pairs: DuplicatePair[];
  /** IDs of entries that were exact duplicates and auto-removed */
  autoRemovedIds: string[];
}

/**
 * Detect near-duplicate entry pairs from a list of experience bank entries.
 *
 * Two passes:
 * 1. Exact matches: silently collected for auto-removal (keep entry with earlier createdAt)
 * 2. Fuzzy matches: pairs flagged for user review
 *
 * Pre-groups entries by category (only compares job-to-job, project-to-project, etc.)
 * to avoid false positives across different entry types.
 */
export function detectDuplicates(entries: ExperienceBankEntry[]): DedupResult {
  if (entries.length < 2) return { pairs: [], autoRemovedIds: [] };

  // Group entries by category
  const groups = new Map<string, ExperienceBankEntry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.category) ?? [];
    list.push(entry);
    groups.set(entry.category, list);
  }

  const pairs: DuplicatePair[] = [];
  const autoRemovedIds: string[] = [];
  const alreadyPaired = new Set<string>();

  for (const group of groups.values()) {
    if (group.length < 2) continue;

    // Pass 1: exact matches — auto-dedup
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (alreadyPaired.has(a.id) || alreadyPaired.has(b.id)) continue;

        if (isExactMatch(a, b)) {
          // Keep the one created earlier, remove the other
          const removeId = (a.createdAt ?? '') <= (b.createdAt ?? '') ? b.id : a.id;
          autoRemovedIds.push(removeId);
          alreadyPaired.add(a.id);
          alreadyPaired.add(b.id);
        }
      }
    }

    // Pass 2: fuzzy matches (skip already-paired exact matches)
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (alreadyPaired.has(a.id) || alreadyPaired.has(b.id)) continue;

        // Require that at least one entry has 2+ header fields for a confident match.
        // Two entries with only a title (e.g., both "Software Engineer" with no org/dates)
        // don't have enough context to flag as duplicates.
        if (countHeaderFields(a) < 2 && countHeaderFields(b) < 2) continue;

        const sigA = buildEntrySignature(a);
        const sigB = buildEntrySignature(b);

        const entryScore = fuzz.token_set_ratio(sigA, sigB);

        if (entryScore >= ENTRY_THRESHOLD) {
          const bulletMatches = matchBullets(a.bullets, b.bullets);
          pairs.push({ entryA: a, entryB: b, entryScore, bulletMatches });
          alreadyPaired.add(a.id);
          alreadyPaired.add(b.id);
        }
      }
    }
  }

  return { pairs, autoRemovedIds };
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
