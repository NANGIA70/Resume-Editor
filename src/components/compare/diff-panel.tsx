'use client';

/**
 * DiffPanel component
 *
 * Two-panel layout using react-resizable-panels for side-by-side resume
 * comparison. Groups BulletComparison[] by section > entry, renders sticky
 * section headers, and synchronizes scroll proportionally between panels.
 *
 * Summary stats bar at top shows count of modified/added/removed bullets.
 */

import { useRef, useCallback, useMemo } from 'react';
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/resizable';
import type { BulletComparison } from '@/types/lineage';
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
}

function AtsScoreBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const color =
    score >= 80
      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      : score >= 60
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>
      ATS {score}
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
}: DiffPanelProps) {
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const isSyncing = useRef(false);

  const handleLeftScroll = useCallback(() => {
    if (isSyncing.current) return;
    isSyncing.current = true;
    const left = leftScrollRef.current;
    const right = rightScrollRef.current;
    if (left && right) {
      const ratio = left.scrollTop / (left.scrollHeight - left.clientHeight || 1);
      right.scrollTop = ratio * (right.scrollHeight - right.clientHeight);
    }
    requestAnimationFrame(() => {
      isSyncing.current = false;
    });
  }, []);

  const handleRightScroll = useCallback(() => {
    if (isSyncing.current) return;
    isSyncing.current = true;
    const left = leftScrollRef.current;
    const right = rightScrollRef.current;
    if (left && right) {
      const ratio = right.scrollTop / (right.scrollHeight - right.clientHeight || 1);
      left.scrollTop = ratio * (left.scrollHeight - left.clientHeight);
    }
    requestAnimationFrame(() => {
      isSyncing.current = false;
    });
  }, []);

  const stats = useMemo(() => {
    const modified = diffs.filter((d) => d.status === 'modified').length;
    const added = diffs.filter((d) => d.status === 'added').length;
    const removed = diffs.filter((d) => d.status === 'removed').length;
    const unchanged = diffs.filter((d) => d.status === 'unchanged').length;
    return { modified, added, removed, unchanged };
  }, [diffs]);

  const grouped = useMemo(() => groupDiffs(diffs), [diffs]);

  // Render the diff content (shared between both panels -- single unified view)
  const renderContent = () => (
    <>
      {grouped.map((group) => (
        <div key={group.sectionTitle}>
          {/* Sticky section header */}
          <div className="sticky top-0 z-10 border-b border-border bg-muted/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-sm">
            {group.sectionTitle}
          </div>

          {group.entries.map((entry) => (
            <div key={`${group.sectionTitle}-${entry.entryTitle}`}>
              {/* Entry sub-header */}
              <div className="border-b border-border/50 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground/80">
                {entry.entryTitle}
              </div>

              {/* Bullets */}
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
          No differences found between these resumes.
        </div>
      )}
    </>
  );

  return (
    <div className="flex h-full flex-col">
      {/* Summary stats bar */}
      <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-2">
        <span className="text-xs font-medium text-muted-foreground">
          Changes:
        </span>
        {stats.modified > 0 && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
            {stats.modified} modified
          </span>
        )}
        {stats.added > 0 && (
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-300">
            {stats.added} added
          </span>
        )}
        {stats.removed > 0 && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-300">
            {stats.removed} removed
          </span>
        )}
        {stats.modified === 0 && stats.added === 0 && stats.removed === 0 && (
          <span className="text-xs text-muted-foreground">
            {stats.unchanged} unchanged
          </span>
        )}
      </div>

      {/* Panel headers */}
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2">
              <span className="text-sm font-medium text-foreground truncate">
                {leftName}
              </span>
              <AtsScoreBadge score={leftAtsScore} />
            </div>
            <div
              ref={leftScrollRef}
              onScroll={handleLeftScroll}
              className="flex-1 overflow-y-auto"
            >
              {renderContent()}
            </div>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-2 border-b border-border px-4 py-2">
              <span className="text-sm font-medium text-foreground truncate">
                {rightName}
              </span>
              <AtsScoreBadge score={rightAtsScore} />
            </div>
            <div
              ref={rightScrollRef}
              onScroll={handleRightScroll}
              className="flex-1 overflow-y-auto"
            >
              {renderContent()}
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
