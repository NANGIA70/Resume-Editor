/**
 * Diff Engine
 *
 * Provides word-level and line-level diffing for comparing original
 * and suggested resume text. Uses the 'diff' (jsdiff) library for
 * accurate change detection.
 *
 * - computeBulletDiff: Word-level diffing for bullet point text
 * - computeLatexDiff: Line-level diffing for raw LaTeX content
 */

import { diffWords, diffLines } from 'diff';
import type {
  ResumeDocument,
  ResumeSection,
  ResumeEntry,
  ResumeBullet,
} from '@/types/resume';
import type { BulletComparison } from '@/types/lineage';

/**
 * A single word-level change in a bullet diff.
 */
export interface WordChange {
  /** The text content of this change segment */
  text: string;
  /** Whether this segment was added, removed, or unchanged */
  type: 'added' | 'removed' | 'unchanged';
}

/**
 * A single line-level change in a LaTeX diff.
 */
export interface LineDiff {
  /** The text content of this change segment */
  text: string;
  /** Whether this segment was added, removed, or unchanged */
  type: 'added' | 'removed' | 'unchanged';
}

/**
 * Compute word-level diff between original and suggested bullet text.
 *
 * Uses jsdiff's diffWords for granular word-level change detection,
 * producing an array of WordChange entries suitable for inline
 * red/green highlighting in the UI.
 *
 * @param original - The original bullet text
 * @param suggested - The suggested replacement text
 * @returns Array of word-level changes
 */
export function computeBulletDiff(
  original: string,
  suggested: string
): WordChange[] {
  const changes = diffWords(original, suggested);

  return changes.map((change) => ({
    text: change.value,
    type: change.added
      ? 'added'
      : change.removed
        ? 'removed'
        : 'unchanged',
  }));
}

/**
 * Compute line-level diff between original and modified LaTeX content.
 *
 * Uses jsdiff's diffLines for line-level change detection, suitable
 * for the power-user LaTeX diff toggle that shows structural changes
 * in the raw LaTeX source.
 *
 * @param originalLatex - The original LaTeX source
 * @param modifiedLatex - The modified LaTeX source
 * @returns Array of line-level changes
 */
/**
 * Classify a set of word-level changes into a single status.
 *
 * - All unchanged segments only → 'unchanged'
 * - Only added segments (no removed/unchanged) → 'added'
 * - Only removed segments (no added/unchanged) → 'removed'
 * - Any mix of added/removed (with or without unchanged) → 'modified'
 */
export function classifyBulletChange(
  changes: WordChange[]
): 'added' | 'removed' | 'modified' | 'unchanged' {
  if (changes.length === 0) return 'unchanged';

  const hasAdded = changes.some((c) => c.type === 'added');
  const hasRemoved = changes.some((c) => c.type === 'removed');
  const hasUnchanged = changes.some((c) => c.type === 'unchanged');

  if (hasAdded && hasRemoved) return 'modified';
  if (hasAdded && hasUnchanged) return 'modified';
  if (hasRemoved && hasUnchanged) return 'modified';
  if (hasAdded) return 'added';
  if (hasRemoved) return 'removed';
  return 'unchanged';
}

// ---------------------------------------------------------------------------
// Resume Document Diffing
// ---------------------------------------------------------------------------

/**
 * Build a key for matching entries across documents.
 * Uses title + organization (lowercased) for fuzzy-tolerant matching.
 */
function entryKey(entry: ResumeEntry): string {
  return `${(entry.title || '').toLowerCase()}::${(entry.organization || '').toLowerCase()}`;
}

/**
 * Match bullets between two entries by ID first, then by text similarity.
 */
function matchBullets(
  leftBullets: ResumeBullet[],
  rightBullets: ResumeBullet[],
  sectionTitle: string,
  entryTitle: string
): BulletComparison[] {
  const results: BulletComparison[] = [];
  const usedRight = new Set<number>();

  // First pass: match by bullet ID
  for (const lb of leftBullets) {
    const rIdx = rightBullets.findIndex(
      (rb, i) => !usedRight.has(i) && rb.id === lb.id
    );
    if (rIdx !== -1) {
      usedRight.add(rIdx);
      const rb = rightBullets[rIdx];
      const changes = computeBulletDiff(lb.text, rb.text);
      results.push({
        sectionTitle,
        entryTitle,
        leftBullet: lb.text,
        rightBullet: rb.text,
        changes,
        status: classifyBulletChange(changes),
      });
    }
  }

  // Second pass: match remaining by text similarity
  const unmatchedLeft = leftBullets.filter(
    (lb) =>
      !results.some(
        (r) => r.leftBullet === lb.text && r.sectionTitle === sectionTitle
      )
  );
  const unmatchedRight = rightBullets.filter((_, i) => !usedRight.has(i));

  // Try to pair remaining bullets by best text match
  const usedUnmatchedRight = new Set<number>();
  for (const lb of unmatchedLeft) {
    let bestIdx = -1;
    let bestScore = 0;

    for (let i = 0; i < unmatchedRight.length; i++) {
      if (usedUnmatchedRight.has(i)) continue;
      const rb = unmatchedRight[i];
      // Simple similarity: ratio of unchanged chars
      const changes = computeBulletDiff(lb.text, rb.text);
      const unchangedLen = changes
        .filter((c) => c.type === 'unchanged')
        .reduce((sum, c) => sum + c.text.length, 0);
      const totalLen = Math.max(lb.text.length, rb.text.length);
      const score = totalLen > 0 ? unchangedLen / totalLen : 0;
      if (score > bestScore && score > 0.3) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1) {
      usedUnmatchedRight.add(bestIdx);
      const rb = unmatchedRight[bestIdx];
      const changes = computeBulletDiff(lb.text, rb.text);
      results.push({
        sectionTitle,
        entryTitle,
        leftBullet: lb.text,
        rightBullet: rb.text,
        changes,
        status: classifyBulletChange(changes),
      });
    } else {
      // Removed bullet (only in left)
      results.push({
        sectionTitle,
        entryTitle,
        leftBullet: lb.text,
        rightBullet: null,
        changes: computeBulletDiff(lb.text, ''),
        status: 'removed',
      });
    }
  }

  // Any remaining unmatched right bullets are added
  for (let i = 0; i < unmatchedRight.length; i++) {
    if (usedUnmatchedRight.has(i)) continue;
    const rb = unmatchedRight[i];
    results.push({
      sectionTitle,
      entryTitle,
      leftBullet: null,
      rightBullet: rb.text,
      changes: computeBulletDiff('', rb.text),
      status: 'added',
    });
  }

  return results;
}

/**
 * Diff two ResumeDocuments at the section/entry/bullet level.
 *
 * Matches sections by type, entries by title+organization, bullets by ID
 * then text similarity. Returns BulletComparison[] sorted by status:
 * modified first, then added, then removed, then unchanged.
 */
export function diffResumeDocuments(
  left: ResumeDocument,
  right: ResumeDocument
): BulletComparison[] {
  const results: BulletComparison[] = [];

  // Group sections by type for matching
  const leftSections = new Map<string, ResumeSection[]>();
  for (const s of left.sections) {
    const key = s.type;
    if (!leftSections.has(key)) leftSections.set(key, []);
    leftSections.get(key)!.push(s);
  }

  const rightSections = new Map<string, ResumeSection[]>();
  for (const s of right.sections) {
    const key = s.type;
    if (!rightSections.has(key)) rightSections.set(key, []);
    rightSections.get(key)!.push(s);
  }

  // All section types from both docs
  const allTypes = new Set([...leftSections.keys(), ...rightSections.keys()]);

  for (const sType of allTypes) {
    const lSections = leftSections.get(sType) || [];
    const rSections = rightSections.get(sType) || [];

    // Collect all entries from each side keyed by title+org
    const leftEntries = new Map<string, { entry: ResumeEntry; section: ResumeSection }>();
    for (const s of lSections) {
      for (const e of s.entries) {
        leftEntries.set(entryKey(e), { entry: e, section: s });
      }
    }

    const rightEntries = new Map<string, { entry: ResumeEntry; section: ResumeSection }>();
    for (const s of rSections) {
      for (const e of s.entries) {
        rightEntries.set(entryKey(e), { entry: e, section: s });
      }
    }

    const allEntryKeys = new Set([...leftEntries.keys(), ...rightEntries.keys()]);

    for (const ek of allEntryKeys) {
      const le = leftEntries.get(ek);
      const re = rightEntries.get(ek);

      const sectionTitle = le?.section.title || re?.section.title || '';
      const eTitle = le?.entry.title || re?.entry.title || '';

      if (le && re) {
        // Both have this entry — diff bullets
        results.push(
          ...matchBullets(le.entry.bullets, re.entry.bullets, sectionTitle, eTitle)
        );
      } else if (le) {
        // Entry only in left — all bullets removed
        for (const b of le.entry.bullets) {
          results.push({
            sectionTitle,
            entryTitle: eTitle,
            leftBullet: b.text,
            rightBullet: null,
            changes: computeBulletDiff(b.text, ''),
            status: 'removed',
          });
        }
      } else if (re) {
        // Entry only in right — all bullets added
        for (const b of re.entry.bullets) {
          results.push({
            sectionTitle,
            entryTitle: eTitle,
            leftBullet: null,
            rightBullet: b.text,
            changes: computeBulletDiff('', b.text),
            status: 'added',
          });
        }
      }
    }
  }

  // Sort: modified first, then added, then removed, then unchanged
  const statusOrder: Record<string, number> = {
    modified: 0,
    added: 1,
    removed: 2,
    unchanged: 3,
  };

  results.sort((a, b) => (statusOrder[a.status] ?? 4) - (statusOrder[b.status] ?? 4));

  return results;
}

export function computeLatexDiff(
  originalLatex: string,
  modifiedLatex: string
): LineDiff[] {
  const changes = diffLines(originalLatex, modifiedLatex);

  return changes.map((change) => ({
    text: change.value,
    type: change.added
      ? 'added'
      : change.removed
        ? 'removed'
        : 'unchanged',
  }));
}
