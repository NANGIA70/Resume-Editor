'use client';

/**
 * BulletDiff component
 *
 * Renders a single bullet comparison row with two columns (left/right) and
 * word-level highlighting. Shows cherry-pick arrows on hover.
 *
 * Color scheme per plan spec:
 * - Modified: amber background, green=added words, red=removed words
 * - Added: green background on right, empty left
 * - Removed: red background on left, empty right
 * - Unchanged: muted text, no highlight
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
    // Left side shows removed text highlighted, right side shows added text highlighted
    if (side === 'left') {
      if (change.type === 'removed') {
        return (
          <span
            key={i}
            className="rounded-sm bg-red-100 px-0.5 text-red-800 dark:bg-red-900/30 dark:text-red-300"
          >
            {change.text}
          </span>
        );
      }
      if (change.type === 'added') return null; // Don't show added text on left
      return <span key={i}>{change.text}</span>;
    }

    // Right side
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
    if (change.type === 'removed') return null; // Don't show removed text on right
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

  // Row background based on status
  const rowClasses = {
    modified:
      'bg-amber-50 dark:bg-amber-900/20 border-l-2 border-amber-400',
    added: 'bg-green-50/50 dark:bg-green-900/10',
    removed: 'bg-red-50/50 dark:bg-red-900/10',
    unchanged: '',
  };

  return (
    <div
      className={`group relative grid grid-cols-[1fr_auto_1fr] items-start gap-0 ${rowClasses[status]}`}
    >
      {/* Left bullet */}
      <div
        className={`px-3 py-2 text-sm leading-relaxed ${
          status === 'removed'
            ? 'bg-red-100/50 dark:bg-red-900/20'
            : status === 'added'
              ? 'text-muted-foreground/40'
              : status === 'unchanged'
                ? 'text-muted-foreground'
                : ''
        }`}
      >
        {status === 'modified' ? (
          <span>{renderWordChanges(changes, 'left')}</span>
        ) : status === 'added' ? (
          <span className="italic text-muted-foreground/40">--</span>
        ) : (
          <span>{leftBullet}</span>
        )}
      </div>

      {/* Cherry-pick buttons in center */}
      <div className="flex flex-col items-center justify-center gap-1 px-1 py-2">
        {showCherryPick && status !== 'unchanged' && (
          <>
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
          </>
        )}
      </div>

      {/* Right bullet */}
      <div
        className={`px-3 py-2 text-sm leading-relaxed ${
          status === 'added'
            ? 'bg-green-100/50 dark:bg-green-900/20'
            : status === 'removed'
              ? 'text-muted-foreground/40'
              : status === 'unchanged'
                ? 'text-muted-foreground'
                : ''
        }`}
      >
        {status === 'modified' ? (
          <span>{renderWordChanges(changes, 'right')}</span>
        ) : status === 'removed' ? (
          <span className="italic text-muted-foreground/40">--</span>
        ) : (
          <span>{rightBullet}</span>
        )}
      </div>
    </div>
  );
}
