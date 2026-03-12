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
