'use client';

/**
 * Resume Comparison Page
 *
 * Side-by-side diff view at /compare?left={id1}&right={id2}.
 * Loads both resumes via comparison store, computes bullet-level diffs,
 * and provides cherry-pick capability between resumes.
 */

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, GitCompareArrows } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { DiffPanel } from '@/components/compare/diff-panel';
import { useComparisonStore } from '@/lib/store/comparison-store';

export default function ComparePage() {
  const searchParams = useSearchParams();
  const leftId = searchParams.get('left');
  const rightId = searchParams.get('right');

  const {
    diffs,
    leftName,
    rightName,
    leftAtsScore,
    rightAtsScore,
    loading,
    error,
    cherryPickingIndex,
    undoStack,
    undoing,
    loadComparison,
    cherryPick,
    undoCherryPick,
    clear,
  } = useComparisonStore();

  useEffect(() => {
    if (leftId && rightId) {
      loadComparison(leftId, rightId);
    }
    return () => clear();
  }, [leftId, rightId, loadComparison, clear]);

  // Missing params
  if (!leftId || !rightId) {
    return (
      <div className="flex h-full flex-1 items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <CardContent className="pb-8 pt-8">
            <GitCompareArrows className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <h2 className="mt-4 font-serif text-xl font-normal text-foreground">
              Select two resumes to compare
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Use the &quot;Compare with...&quot; option from the lineage tree or
              resume card menu.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href="/lineage"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                Lineage Tree
              </Link>
              <Link
                href="/resumes"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-sm hover:bg-accent"
              >
                Resumes
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Loading
  if (loading) {
    return (
      <div className="flex h-full flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-border px-6 py-3">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="flex flex-1 gap-0">
          <Skeleton className="flex-1" />
          <Skeleton className="flex-1" />
        </div>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="flex h-full flex-1 items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <CardContent className="pb-8 pt-8">
            <p className="text-sm text-destructive">
              Failed to load comparison: {error}
            </p>
            <Link
              href="/lineage"
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              Back to Lineage
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-3">
        <Link
          href="/lineage"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Lineage
        </Link>
        <span className="text-muted-foreground/50">/</span>
        <h1 className="flex items-center gap-2 font-serif text-lg font-normal text-foreground">
          <GitCompareArrows className="h-4 w-4 text-muted-foreground" />
          <span className="truncate max-w-48">{leftName}</span>
          <span className="text-muted-foreground">vs</span>
          <span className="truncate max-w-48">{rightName}</span>
        </h1>
      </div>

      {/* Diff panels */}
      <div className="flex-1 overflow-hidden">
        <DiffPanel
          diffs={diffs}
          leftName={leftName ?? 'Left Resume'}
          rightName={rightName ?? 'Right Resume'}
          leftAtsScore={leftAtsScore}
          rightAtsScore={rightAtsScore}
          onCherryPick={cherryPick}
          cherryPickingIndex={cherryPickingIndex}
          undoStack={undoStack}
          undoing={undoing}
          onUndo={undoCherryPick}
        />
      </div>
    </div>
  );
}
