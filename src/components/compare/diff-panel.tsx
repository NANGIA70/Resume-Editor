'use client';

/**
 * DiffPanel component
 *
 * Unified side-by-side diff view with:
 * - Column headers showing resume name + ATS badge
 * - Section/entry grouping with sticky headers
 * - BulletDiff rows handle left|center|right columns
 * - Summary stats bar at top
 *
 * Premium design: semantic tokens, ring borders, Instrument Serif headers.
 */

import { useCallback, useEffect, useMemo } from 'react';
import { Loader2, Undo2 } from 'lucide-react';
import type { BulletComparison } from '@/types/lineage';
import type { UndoEntry } from '@/lib/store/comparison-store';
import { BulletDiff } from './bullet-diff';

interface DiffPanelProps {
  diffs: BulletComparison[];
  leftName: string;
  rightName: string;
  leftAtsScore: number | null;
  rightAtsScore: number | null;
  onCherryPick: (
    direction: 'left-to-right' | 'right-to-left',
    bulletIndex: number
  ) => void;
  cherryPickingIndex: number | null;
  undoStack: UndoEntry[];
  undoing: boolean;
  onUndo: () => void;
}

function AtsChip({ score }: { score: number | null }) {
  if (score === null) return null;
  const color =
    score >= 80
      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
      : score >= 60
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${color}`}>
      {score}%
    </span>
  );
}

interface GroupedDiff {
  sectionTitle: string;
  entries: {
    entryTitle: string;
    comparisons: { comparison: BulletComparison; globalIndex: number }[];
  }[];
}

function groupDiffs(diffs: BulletComparison[]): GroupedDiff[] {
  const sectionMap = new Map<string, Map<string, { comparison: BulletComparison; globalIndex: number }[]>>();

  diffs.forEach((diff, idx) => {
    if (!sectionMap.has(diff.sectionTitle)) {
      sectionMap.set(diff.sectionTitle, new Map());
    }
    const entryMap = sectionMap.get(diff.sectionTitle)!;
    if (!entryMap.has(diff.entryTitle)) {
      entryMap.set(diff.entryTitle, []);
    }
    entryMap.get(diff.entryTitle)!.push({ comparison: diff, globalIndex: idx });
  });

  const groups: GroupedDiff[] = [];
  for (const [sectionTitle, entryMap] of sectionMap) {
    const entries: GroupedDiff['entries'] = [];
    for (const [entryTitle, comparisons] of entryMap) {
      entries.push({ entryTitle, comparisons });
    }
    groups.push({ sectionTitle, entries });
  }
  return groups;
}

export function DiffPanel({
  diffs,
  leftName,
  rightName,
  leftAtsScore,
  rightAtsScore,
  onCherryPick,
  cherryPickingIndex,
  undoStack,
  undoing,
  onUndo,
}: DiffPanelProps) {
  const stats = useMemo(() => {
    const modified = diffs.filter((d) => d.status === 'modified').length;
    const added = diffs.filter((d) => d.status === 'added').length;
    const removed = diffs.filter((d) => d.status === 'removed').length;
    const unchanged = diffs.filter((d) => d.status === 'unchanged').length;
    return { modified, added, removed, unchanged };
  }, [diffs]);

  const grouped = useMemo(() => groupDiffs(diffs), [diffs]);

  const hasChanges = stats.modified > 0 || stats.added > 0 || stats.removed > 0;

  // Ctrl/Cmd+Z keyboard shortcut for undo
  const handleUndo = useCallback(() => {
    if (undoStack.length > 0 && !undoing) {
      onUndo();
    }
  }, [undoStack.length, undoing, onUndo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  return (
    <div className="flex h-full flex-col rounded-xl bg-card ring-1 ring-foreground/10">
      {/* Summary stats bar */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          Changes:
        </span>
        {stats.modified > 0 && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
            {stats.modified} modified
          </span>
        )}
        {stats.added > 0 && (
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
            {stats.added} added
          </span>
        )}
        {stats.removed > 0 && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
            {stats.removed} removed
          </span>
        )}
        {!hasChanges && (
          <span className="text-xs text-muted-foreground">
            {stats.unchanged} bullet{stats.unchanged !== 1 ? 's' : ''}, no differences
          </span>
        )}

        {/* Undo button -- visible when undo stack is non-empty */}
        {undoStack.length > 0 && (
          <button
            type="button"
            onClick={onUndo}
            disabled={undoing}
            className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            {undoing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Undo2 className="h-3.5 w-3.5" />
            )}
            Undo{undoStack.length > 1 ? ` (${undoStack.length})` : ''}
          </button>
        )}
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[1fr_2rem_1fr] border-b border-border">
        <div className="flex items-center gap-2 px-4 py-2.5">
          <span className="truncate font-serif text-sm font-medium text-foreground">
            {leftName}
          </span>
          <AtsChip score={leftAtsScore} />
        </div>
        <div /> {/* Cherry-pick column spacer */}
        <div className="flex items-center gap-2 border-l border-border px-4 py-2.5">
          <span className="truncate font-serif text-sm font-medium text-foreground">
            {rightName}
          </span>
          <AtsChip score={rightAtsScore} />
        </div>
      </div>

      {/* Diff content */}
      <div className="flex-1 overflow-y-auto">
        {grouped.map((group) => (
          <div key={group.sectionTitle}>
            {/* Section header */}
            <div className="sticky top-0 z-10 border-b border-border bg-muted/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-sm">
              {group.sectionTitle}
            </div>

            {group.entries.map((entry) => (
              <div key={`${group.sectionTitle}-${entry.entryTitle}`}>
                {/* Entry header */}
                <div className="border-b border-border/50 bg-muted/30 px-4 py-1 text-xs font-medium text-foreground/70">
                  {entry.entryTitle}
                </div>

                {/* Bullet rows */}
                {entry.comparisons.map(({ comparison, globalIndex }) => (
                  <BulletDiff
                    key={globalIndex}
                    comparison={comparison}
                    index={globalIndex}
                    onCherryPick={(direction) =>
                      onCherryPick(direction, globalIndex)
                    }
                    showCherryPick={true}
                    isCherryPicking={cherryPickingIndex === globalIndex}
                  />
                ))}
              </div>
            ))}
          </div>
        ))}

        {diffs.length === 0 && (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            No bullets to compare.
          </div>
        )}

        {!hasChanges && diffs.length > 0 && (
          <div className="flex items-center justify-center border-t border-border py-8">
            <p className="text-sm text-muted-foreground">
              These resumes are identical. Tailor one to see differences.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
