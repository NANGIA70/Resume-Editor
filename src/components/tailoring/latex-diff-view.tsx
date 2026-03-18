'use client';

/**
 * LatexDiffView component
 *
 * Side-by-side or unified view of original vs modified LaTeX.
 * Uses computeLatexDiff for line-level diff highlighting.
 * Read-only: changes come from accepting suggestions in the visual diff.
 */

import { useMemo } from 'react';
import { computeLatexDiff } from '@/lib/ai/diff-engine';
import { cn } from '@/lib/utils';

interface LatexDiffViewProps {
  originalLatex: string;
  modifiedLatex: string;
}

export function LatexDiffView({ originalLatex, modifiedLatex }: LatexDiffViewProps) {
  const diff = useMemo(
    () => computeLatexDiff(originalLatex, modifiedLatex),
    [originalLatex, modifiedLatex]
  );

  let lineNumber = 0;

  return (
    <div
      className="rounded-lg border border-border bg-zinc-950 text-xs font-mono overflow-auto max-h-96"
      data-testid="latex-diff-view"
    >
      <div className="p-3">
        {diff.map((line, i) => {
          lineNumber++;
          return (
            <div
              key={i}
              className={cn(
                'flex',
                line.type === 'removed' && 'bg-red-900/30',
                line.type === 'added' && 'bg-emerald-900/30'
              )}
              data-diff-type={line.type}
            >
              <span
                className="w-8 shrink-0 select-none text-right pr-2 text-muted-foreground"
                data-testid="line-number"
              >
                {lineNumber}
              </span>
              <span className="px-1 shrink-0 select-none text-muted-foreground">
                {line.type === 'removed' ? '-' : line.type === 'added' ? '+' : ' '}
              </span>
              <span
                className={cn(
                  'whitespace-pre-wrap break-all',
                  line.type === 'removed' && 'text-red-300',
                  line.type === 'added' && 'text-emerald-300',
                  line.type === 'unchanged' && 'text-zinc-300'
                )}
              >
                {line.text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
