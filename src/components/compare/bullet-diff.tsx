'use client';

/**
 * BulletDiff component
 *
 * Renders a single bullet comparison row in a 3-column grid:
 * left bullet | cherry-pick arrows | right bullet
 *
 * Color scheme:
 * - Modified: amber left border, word-level green/red highlights
 * - Added: green tint on right, placeholder on left
 * - Removed: red tint on left, placeholder on right
 * - Unchanged: muted text, no decoration
 */

import type { BulletComparison } from '@/types/lineage';
import type { WordChange } from '@/lib/ai/diff-engine';
import { CherryPickButton } from './cherry-pick-button';

interface BulletDiffProps {
  comparison: BulletComparison;
  index: number;
  onCherryPick: (direction: 'left-to-right' | 'right-to-left') => void;
  showCherryPick: boolean;
  isCherryPicking: boolean;
}

function renderWordChanges(changes: WordChange[], side: 'left' | 'right') {
  return changes.map((change, i) => {
    if (side === 'left') {
      if (change.type === 'removed') {
        return (
          <span
            key={i}
            className="rounded-sm bg-red-100 px-0.5 text-red-800 line-through decoration-red-300 dark:bg-red-900/30 dark:text-red-300 dark:decoration-red-600"
          >
            {change.text}
          </span>
        );
      }
      if (change.type === 'added') return null;
      return <span key={i}>{change.text}</span>;
    }

    if (change.type === 'added') {
      return (
        <span
          key={i}
          className="rounded-sm bg-green-100 px-0.5 text-green-800 dark:bg-green-900/30 dark:text-green-300"
        >
          {change.text}
        </span>
      );
    }
    if (change.type === 'removed') return null;
    return <span key={i}>{change.text}</span>;
  });
}

export function BulletDiff({
  comparison,
  index,
  onCherryPick,
  showCherryPick,
  isCherryPicking,
}: BulletDiffProps) {
  const { status, leftBullet, rightBullet, changes } = comparison;

  return (
    <div
      className={`group grid grid-cols-[1fr_2rem_1fr] border-b border-border/30 transition-colors hover:bg-muted/20 ${
        status === 'modified'
          ? 'border-l-2 border-l-amber-400 dark:border-l-amber-500'
          : status === 'added'
            ? 'border-l-2 border-l-green-400 dark:border-l-green-500'
            : status === 'removed'
              ? 'border-l-2 border-l-red-400 dark:border-l-red-500'
              : ''
      }`}
    >
      {/* Left bullet */}
      <div
        className={`px-4 py-2.5 text-sm leading-relaxed ${
          status === 'removed'
            ? 'bg-red-50/50 dark:bg-red-900/10'
            : status === 'added'
              ? ''
              : status === 'unchanged'
                ? 'text-muted-foreground'
                : ''
        }`}
      >
        {status === 'modified' ? (
          <span>{renderWordChanges(changes, 'left')}</span>
        ) : status === 'added' ? (
          <span className="text-xs italic text-muted-foreground/40">&mdash;</span>
        ) : (
          <span>{leftBullet}</span>
        )}
      </div>

      {/* Cherry-pick center column */}
      <div className="flex flex-col items-center justify-center gap-0.5 border-x border-border/20 px-0.5 py-2">
        {showCherryPick && status !== 'unchanged' && (
          <div className="opacity-0 transition-opacity group-hover:opacity-100">
            {leftBullet && (
              <CherryPickButton
                direction="left-to-right"
                onClick={() => onCherryPick('left-to-right')}
                loading={isCherryPicking}
              />
            )}
            {rightBullet && (
              <CherryPickButton
                direction="right-to-left"
                onClick={() => onCherryPick('right-to-left')}
                loading={isCherryPicking}
              />
            )}
          </div>
        )}
      </div>

      {/* Right bullet */}
      <div
        className={`px-4 py-2.5 text-sm leading-relaxed ${
          status === 'added'
            ? 'bg-green-50/50 dark:bg-green-900/10'
            : status === 'removed'
              ? ''
              : status === 'unchanged'
                ? 'text-muted-foreground'
                : ''
        }`}
      >
        {status === 'modified' ? (
          <span>{renderWordChanges(changes, 'right')}</span>
        ) : status === 'removed' ? (
          <span className="text-xs italic text-muted-foreground/40">&mdash;</span>
        ) : (
          <span>{rightBullet}</span>
        )}
      </div>
    </div>
  );
}
