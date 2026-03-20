'use client';

/**
 * Per-bullet merge row for the dedup review panel.
 *
 * Shows a matched pair of bullets side-by-side with similarity score,
 * and provides Keep Left / Keep Right / Keep Both / AI Merge controls.
 * When AI Merge is selected and text is available, an editable textarea appears.
 */

import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { BulletMatch, MergeDecision } from '@/lib/dedup/dedup-types';

interface DedupBulletRowProps {
  bulletMatch: BulletMatch;
  decision: MergeDecision;
  mergedText: string | null;
  onDecisionChange: (decision: MergeDecision) => void;
  onRequestMerge: () => void;
  onMergedTextEdit: (text: string) => void;
  isMerging: boolean;
}

const DECISIONS: { value: MergeDecision; label: string }[] = [
  { value: 'keep-left', label: 'Keep Left' },
  { value: 'keep-right', label: 'Keep Right' },
  { value: 'keep-both', label: 'Keep Both' },
  { value: 'merge', label: 'AI Merge' },
];

export function DedupBulletRow({
  bulletMatch,
  decision,
  mergedText,
  onDecisionChange,
  onRequestMerge,
  onMergedTextEdit,
  isMerging,
}: DedupBulletRowProps) {
  return (
    <div
      className="rounded-lg border border-border bg-card/50 p-3 space-y-2"
      data-testid="dedup-bullet-row"
    >
      {/* Side-by-side bullet texts */}
      <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-start">
        {/* Left bullet */}
        <div
          className={`rounded-md border p-2 text-sm ${
            decision === 'keep-left' || decision === 'keep-both'
              ? 'border-primary/40 bg-primary/5'
              : 'border-border bg-background'
          }`}
          data-testid="bullet-left"
        >
          {bulletMatch.bulletA.text}
        </div>

        {/* Similarity score */}
        <div className="flex items-center justify-center pt-1">
          <Badge
            variant="secondary"
            className="text-[10px] tabular-nums whitespace-nowrap"
          >
            {bulletMatch.score}%
          </Badge>
        </div>

        {/* Right bullet */}
        <div
          className={`rounded-md border p-2 text-sm ${
            decision === 'keep-right' || decision === 'keep-both'
              ? 'border-primary/40 bg-primary/5'
              : 'border-border bg-background'
          }`}
          data-testid="bullet-right"
        >
          {bulletMatch.bulletB.text}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {DECISIONS.map(({ value, label }) => {
          const isActive = decision === value;
          const isMergeBtn = value === 'merge';

          return (
            <Button
              key={value}
              size="xs"
              variant={isActive ? 'default' : 'outline'}
              onClick={() => {
                onDecisionChange(value);
                if (isMergeBtn && !mergedText) {
                  onRequestMerge();
                }
              }}
              disabled={isMergeBtn && isMerging}
              data-testid={`decision-${value}`}
            >
              {isMergeBtn && isMerging && (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}
              {isMergeBtn && !isMerging && (
                <Sparkles className="h-3 w-3" />
              )}
              {label}
            </Button>
          );
        })}
      </div>

      {/* Editable merged text */}
      {decision === 'merge' && mergedText != null && (
        <div className="space-y-1" data-testid="merged-text-container">
          <label className="text-xs font-medium text-muted-foreground">
            AI-merged result (editable):
          </label>
          <textarea
            className="w-full rounded-md border border-primary/30 bg-primary/5 p-2 text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            value={mergedText}
            onChange={(e) => onMergedTextEdit(e.target.value)}
            rows={2}
            data-testid="merged-text-input"
          />
        </div>
      )}
    </div>
  );
}
