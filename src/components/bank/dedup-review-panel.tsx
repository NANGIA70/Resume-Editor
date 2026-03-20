'use client';

/**
 * Side-by-side duplicate review panel.
 *
 * Displays a detected duplicate pair with:
 * - Entry-level field selection (title, org, dates) via Keep Left / Keep Right
 * - Per-bullet merge controls via DedupBulletRow
 * - Unmatched bullet handling (keep all / left-only / right-only)
 * - AI-powered bullet merging via /api/bank/merge-bullet
 * - Merge preview before confirming
 *
 * On Confirm Merge, POSTs to /api/bank/merge and resolves the pair from the dedup store.
 */

import { useState, useCallback, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  Check,
  ArrowLeftRight,
  X,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DedupBulletRow } from './dedup-bullet-row';
import { useDedupStore } from '@/lib/store/dedup-store';
import type { DuplicatePair, MergeDecision, MergeRequest } from '@/lib/dedup/dedup-types';
import type { ExperienceBankBullet } from '@/types/experience-bank';

interface DedupReviewPanelProps {
  pair: DuplicatePair;
  pairIndex: number;
  onResolved: () => void;
}

export function DedupReviewPanel({
  pair,
  pairIndex,
  onResolved,
}: DedupReviewPanelProps) {
  const [keepFieldsFrom, setKeepFieldsFrom] = useState<'A' | 'B'>('A');
  const [bulletDecisions, setBulletDecisions] = useState<MergeDecision[]>(
    () => pair.bulletMatches.map(() => 'keep-left')
  );
  const [mergedTexts, setMergedTexts] = useState<Record<number, string>>({});
  const [mergingBulletIndex, setMergingBulletIndex] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [unmatchedKeep, setUnmatchedKeep] = useState<'all' | 'left-only' | 'right-only'>('all');
  const [collapsed, setCollapsed] = useState(false);
  const [isAIMergingAll, setIsAIMergingAll] = useState(false);

  // Compute unmatched bullets
  const matchedAIds = useMemo(
    () => new Set(pair.bulletMatches.map((m) => m.bulletA.id)),
    [pair.bulletMatches]
  );
  const matchedBIds = useMemo(
    () => new Set(pair.bulletMatches.map((m) => m.bulletB.id)),
    [pair.bulletMatches]
  );
  const unmatchedA = useMemo(
    () => pair.entryA.bullets.filter((b) => !matchedAIds.has(b.id)),
    [pair.entryA.bullets, matchedAIds]
  );
  const unmatchedB = useMemo(
    () => pair.entryB.bullets.filter((b) => !matchedBIds.has(b.id)),
    [pair.entryB.bullets, matchedBIds]
  );

  const handleBulletDecisionChange = useCallback(
    (index: number, decision: MergeDecision) => {
      setBulletDecisions((prev) => {
        const next = [...prev];
        next[index] = decision;
        return next;
      });
    },
    []
  );

  const handleRequestMerge = useCallback(
    async (index: number) => {
      const match = pair.bulletMatches[index];
      if (!match) return;

      setMergingBulletIndex(index);
      try {
        const res = await fetch('/api/bank/merge-bullet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bulletA: match.bulletA.text,
            bulletB: match.bulletB.text,
          }),
        });

        if (!res.ok) {
          throw new Error('Failed to merge bullet');
        }

        const data = await res.json();
        setMergedTexts((prev) => ({ ...prev, [index]: data.mergedText }));
      } catch {
        // Fall back to concatenation on error
        setMergedTexts((prev) => ({
          ...prev,
          [index]: `${match.bulletA.text} | ${match.bulletB.text}`,
        }));
      } finally {
        setMergingBulletIndex(null);
      }
    },
    [pair.bulletMatches]
  );

  const handleMergedTextEdit = useCallback(
    (index: number, text: string) => {
      setMergedTexts((prev) => ({ ...prev, [index]: text }));
    },
    []
  );

  // Build the preview of what the merged entry will look like
  const previewEntry = useMemo(() => {
    const primary = keepFieldsFrom === 'A' ? pair.entryA : pair.entryB;
    const bullets: { text: string; source: string }[] = [];

    // Matched bullets
    for (let i = 0; i < pair.bulletMatches.length; i++) {
      const match = pair.bulletMatches[i];
      const decision = bulletDecisions[i] ?? 'keep-left';

      switch (decision) {
        case 'keep-left':
          bullets.push({ text: match.bulletA.text, source: 'A' });
          break;
        case 'keep-right':
          bullets.push({ text: match.bulletB.text, source: 'B' });
          break;
        case 'keep-both':
          bullets.push({ text: match.bulletA.text, source: 'A' });
          bullets.push({ text: match.bulletB.text, source: 'B' });
          break;
        case 'merge':
          bullets.push({
            text: mergedTexts[i] ?? match.bulletA.text,
            source: 'merged',
          });
          break;
      }
    }

    // Unmatched bullets
    if (unmatchedKeep === 'all' || unmatchedKeep === 'left-only') {
      for (const b of unmatchedA) {
        bullets.push({ text: b.text, source: 'A' });
      }
    }
    if (unmatchedKeep === 'all' || unmatchedKeep === 'right-only') {
      for (const b of unmatchedB) {
        bullets.push({ text: b.text, source: 'B' });
      }
    }

    return {
      title: primary.title,
      organization: primary.organization,
      startDate: primary.startDate,
      endDate: primary.endDate,
      location: primary.location,
      bullets,
      skills: [...new Set([...pair.entryA.skills, ...pair.entryB.skills])],
    };
  }, [
    keepFieldsFrom,
    pair,
    bulletDecisions,
    mergedTexts,
    unmatchedKeep,
    unmatchedA,
    unmatchedB,
  ]);

  // AI Merge All: send all bullets from both entries to Claude, get consolidated set
  const handleAIMergeAll = useCallback(async () => {
    setIsAIMergingAll(true);
    setMergeError(null);
    try {
      // AI-merge each matched pair
      for (let i = 0; i < pair.bulletMatches.length; i++) {
        const match = pair.bulletMatches[i];
        const res = await fetch('/api/bank/merge-bullet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bulletA: match.bulletA.text, bulletB: match.bulletB.text }),
        });
        if (res.ok) {
          const data = await res.json();
          setBulletDecisions((prev) => {
            const next = [...prev];
            next[i] = 'merge';
            return next;
          });
          setMergedTexts((prev) => ({ ...prev, [i]: data.merged }));
        }
      }
      // Keep all unmatched bullets
      setUnmatchedKeep('all');
    } catch {
      setMergeError('AI merge failed. Try individual bullet merges.');
    } finally {
      setIsAIMergingAll(false);
    }
  }, [pair.bulletMatches]);

  const handleConfirmMerge = useCallback(async () => {
    setIsMerging(true);
    setMergeError(null);

    try {
      const bulletActions = pair.bulletMatches.map((_, i) => ({
        bulletMatchIndex: i,
        decision: bulletDecisions[i] ?? 'keep-left',
        mergedText:
          bulletDecisions[i] === 'merge' ? mergedTexts[i] : undefined,
      }));

      const body: MergeRequest = {
        entryAId: pair.entryA.id,
        entryBId: pair.entryB.id,
        keepFieldsFrom,
        bulletActions,
        unmatchedKeep,
      };

      const res = await fetch('/api/bank/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Merge failed' }));
        throw new Error(data.error ?? 'Merge failed');
      }

      // Resolve the pair in the store
      useDedupStore.getState().resolvePair(pairIndex);
      onResolved();
    } catch (err) {
      setMergeError(
        err instanceof Error ? err.message : 'Failed to merge entries'
      );
    } finally {
      setIsMerging(false);
    }
  }, [
    pair,
    pairIndex,
    keepFieldsFrom,
    bulletDecisions,
    mergedTexts,
    unmatchedKeep,
    onResolved,
  ]);

  const primary = keepFieldsFrom === 'A' ? pair.entryA : pair.entryB;

  return (
    <div
      className="rounded-xl border border-border bg-card shadow-sm"
      data-testid="dedup-review-panel"
    >
      {/* Header */}
      <div className="flex items-center">
        <button
          type="button"
          className="flex flex-1 items-center justify-between px-4 py-3 text-left"
          onClick={() => setCollapsed(!collapsed)}
        >
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-foreground">
              Duplicate Pair
            </h3>
            <Badge
              variant="secondary"
              className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
            >
              {pair.entryScore}% match
            </Badge>
          </div>
          {collapsed ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        {/* Dismiss — keep both entries as separate, not duplicates */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            // Persist dismissal in localStorage so pair won't be flagged again
            const key = [pair.entryA.id, pair.entryB.id].sort().join(':');
            const dismissed = JSON.parse(localStorage.getItem('dedup-dismissed') ?? '[]');
            if (!dismissed.includes(key)) {
              dismissed.push(key);
              localStorage.setItem('dedup-dismissed', JSON.stringify(dismissed));
            }
            // Remove the pair from the dedup store so it disappears from the UI
            useDedupStore.getState().resolvePair(pairIndex);
            onResolved();
          }}
          className="mr-3 flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          title="Not a duplicate — keep both entries separate"
        >
          <X className="h-3 w-3" />
          Keep Both
        </button>
      </div>

      {!collapsed && (
        <div className="border-t border-border px-4 pb-4 space-y-4">
          {/* Entry-level fields: side-by-side */}
          <div className="pt-3">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Entry Fields
            </h4>
            <div className="grid grid-cols-2 gap-3">
              {/* Entry A */}
              <button
                type="button"
                className={`rounded-lg border p-3 text-left transition-colors ${
                  keepFieldsFrom === 'A'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                    : 'border-border bg-background hover:bg-muted/50'
                }`}
                onClick={() => setKeepFieldsFrom('A')}
                data-testid="keep-fields-a"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium text-muted-foreground uppercase">
                    Entry A
                  </span>
                  {keepFieldsFrom === 'A' && (
                    <Badge variant="default" className="text-[9px] h-4 px-1.5">
                      Selected
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-medium text-foreground truncate">
                  {pair.entryA.title}
                </p>
                {pair.entryA.organization && (
                  <p className="text-xs text-muted-foreground truncate">
                    {pair.entryA.organization}
                  </p>
                )}
                {(pair.entryA.startDate || pair.entryA.endDate) && (
                  <p className="text-xs text-muted-foreground/70 mt-0.5">
                    {pair.entryA.startDate ?? ''} - {pair.entryA.endDate ?? 'Present'}
                  </p>
                )}
              </button>

              {/* Entry B */}
              <button
                type="button"
                className={`rounded-lg border p-3 text-left transition-colors ${
                  keepFieldsFrom === 'B'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                    : 'border-border bg-background hover:bg-muted/50'
                }`}
                onClick={() => setKeepFieldsFrom('B')}
                data-testid="keep-fields-b"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium text-muted-foreground uppercase">
                    Entry B
                  </span>
                  {keepFieldsFrom === 'B' && (
                    <Badge variant="default" className="text-[9px] h-4 px-1.5">
                      Selected
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-medium text-foreground truncate">
                  {pair.entryB.title}
                </p>
                {pair.entryB.organization && (
                  <p className="text-xs text-muted-foreground truncate">
                    {pair.entryB.organization}
                  </p>
                )}
                {(pair.entryB.startDate || pair.entryB.endDate) && (
                  <p className="text-xs text-muted-foreground/70 mt-0.5">
                    {pair.entryB.startDate ?? ''} - {pair.entryB.endDate ?? 'Present'}
                  </p>
                )}
              </button>
            </div>
          </div>

          {/* Bullet matches */}
          {pair.bulletMatches.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                Matched Bullets ({pair.bulletMatches.length})
              </h4>
              <div className="space-y-2">
                {pair.bulletMatches.map((match, index) => (
                  <DedupBulletRow
                    key={`${match.bulletA.id}-${match.bulletB.id}`}
                    bulletMatch={match}
                    decision={bulletDecisions[index] ?? 'keep-left'}
                    mergedText={mergedTexts[index] ?? null}
                    onDecisionChange={(d) =>
                      handleBulletDecisionChange(index, d)
                    }
                    onRequestMerge={() => handleRequestMerge(index)}
                    onMergedTextEdit={(text) =>
                      handleMergedTextEdit(index, text)
                    }
                    isMerging={mergingBulletIndex === index}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Unmatched bullets */}
          {(unmatchedA.length > 0 || unmatchedB.length > 0) && (
            <div>
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                Unmatched Bullets
              </h4>

              {unmatchedA.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-medium text-muted-foreground mb-1">
                    From Entry A ({unmatchedA.length}):
                  </p>
                  <ul className="list-disc list-inside space-y-0.5">
                    {unmatchedA.map((b) => (
                      <li key={b.id} className="text-xs text-muted-foreground">
                        {b.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {unmatchedB.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-medium text-muted-foreground mb-1">
                    From Entry B ({unmatchedB.length}):
                  </p>
                  <ul className="list-disc list-inside space-y-0.5">
                    {unmatchedB.map((b) => (
                      <li key={b.id} className="text-xs text-muted-foreground">
                        {b.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Keep toggle */}
              <div className="flex items-center gap-1.5 mt-1">
                {(
                  [
                    { value: 'all' as const, label: 'Keep All' },
                    { value: 'left-only' as const, label: 'Left Only' },
                    { value: 'right-only' as const, label: 'Right Only' },
                  ]
                ).map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    className={`h-6 rounded-md px-2 text-xs font-medium transition-colors ${
                      unmatchedKeep === value
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-background text-foreground hover:bg-muted'
                    }`}
                    onClick={(e) => { e.stopPropagation(); setUnmatchedKeep(value); }}
                    data-testid={`unmatched-${value}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action bar */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              onClick={handleAIMergeAll}
              disabled={isAIMergingAll}
              data-testid="ai-merge-all-btn"
            >
              {isAIMergingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isAIMergingAll ? 'AI Consolidating...' : 'AI Merge All'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              data-testid="preview-merge-btn"
            >
              <Eye className="h-3.5 w-3.5" />
              {showPreview ? 'Hide Preview' : 'Preview Merge'}
            </Button>
            <Button
              size="sm"
              onClick={handleConfirmMerge}
              disabled={isMerging}
              data-testid="confirm-merge-btn"
            >
              {isMerging ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              {isMerging ? 'Merging...' : 'Confirm Merge'}
            </Button>
          </div>

          {mergeError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
              {mergeError}
            </div>
          )}

          {/* Merge preview */}
          {showPreview && (
            <div
              className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2"
              data-testid="merge-preview"
            >
              <h4 className="text-xs font-medium text-primary uppercase tracking-wide">
                Merge Preview
              </h4>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {previewEntry.title}
                </p>
                {previewEntry.organization && (
                  <p className="text-xs text-muted-foreground">
                    {previewEntry.organization}
                  </p>
                )}
                {(previewEntry.startDate || previewEntry.endDate) && (
                  <p className="text-xs text-muted-foreground/70">
                    {previewEntry.startDate ?? ''} -{' '}
                    {previewEntry.endDate ?? 'Present'}
                  </p>
                )}
              </div>

              {previewEntry.bullets.length > 0 && (
                <ul className="list-disc list-inside space-y-1 mt-2">
                  {previewEntry.bullets.map((b, i) => (
                    <li key={i} className="text-xs text-foreground">
                      {b.text}
                      {b.source !== 'A' && b.source !== 'B' && (
                        <Badge
                          variant="secondary"
                          className="ml-1 text-[9px] h-3.5 px-1"
                        >
                          AI merged
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {previewEntry.skills.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {previewEntry.skills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="secondary"
                      className="text-[10px] h-4 px-1.5"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
