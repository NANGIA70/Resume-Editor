'use client';

/**
 * GapReport - Interactive gap analysis checklist.
 *
 * Shown after personas complete but BEFORE the judge runs.
 * Users review JD requirements, uncheck gaps they cannot/don't want
 * to address (anti-hallucination), then submit for judge analysis.
 *
 * Features:
 * - Gap items grouped by category (keyword, skill, experience, qualification)
 * - Coverage badges (covered=green, weak=amber, missing=red)
 * - Dynamic score projection that updates on checkbox toggle
 * - "Run Judge Analysis" button submits checked gap IDs
 */

import { useState, useMemo } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { GapReportItem } from '@/lib/ai/deep-analysis-service';

export interface GapReportProps {
  items: GapReportItem[];
  currentScore: number;
  projectedScoreRange: { min: number; max: number };
  onSubmit: (checkedGapIds: string[]) => void;
  isSubmitting: boolean;
}

/** Category display names and order */
const CATEGORY_ORDER: Array<{ key: GapReportItem['category']; label: string }> = [
  { key: 'keyword', label: 'Keywords' },
  { key: 'skill', label: 'Skills' },
  { key: 'experience', label: 'Experience' },
  { key: 'qualification', label: 'Qualifications' },
];

/** Coverage status badge */
function CoverageBadge({ status }: { status: GapReportItem['coverageStatus'] }) {
  const config = {
    covered: {
      label: 'Covered',
      className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    },
    weak: {
      label: 'Weak',
      className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    },
    missing: {
      label: 'Missing',
      className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    },
  };

  const { label, className } = config[status];

  return (
    <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-medium', className)}>
      {label}
    </span>
  );
}

export function GapReport({
  items: initialItems,
  currentScore,
  projectedScoreRange: initialProjection,
  onSubmit,
  isSubmitting,
}: GapReportProps) {
  // Local checked state -- initialized from item defaults
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const item of initialItems) {
      map[item.id] = item.checked;
    }
    return map;
  });

  // Toggle a gap item
  const toggleItem = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Get checked gap IDs
  const checkedGapIds = useMemo(
    () => initialItems.filter((item) => checkedMap[item.id]).map((item) => item.id),
    [initialItems, checkedMap]
  );

  // Dynamically recalculate projected score range
  const projectedRange = useMemo(() => {
    const totalItems = initialItems.length;
    if (totalItems === 0) return initialProjection;

    const checkedCount = checkedGapIds.length;
    const potentialGain = 100 - currentScore;
    const addressableRatio = checkedCount / totalItems;
    const min = Math.round(currentScore + potentialGain * addressableRatio * 0.6);
    const max = Math.round(currentScore + potentialGain * addressableRatio * 0.95);

    return {
      min: Math.min(min, 100),
      max: Math.min(max, 100),
    };
  }, [initialItems, checkedGapIds, currentScore, initialProjection]);

  // Group items by category
  const groupedItems = useMemo(() => {
    const groups: Record<string, GapReportItem[]> = {};
    for (const item of initialItems) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, [initialItems]);

  return (
    <div
      className="space-y-4 rounded-lg border border-border bg-card p-4"
      data-testid="gap-report"
    >
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Gap Analysis Report
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Uncheck gaps you cannot address -- this prevents hallucinated suggestions
        </p>
      </div>

      {/* Score Projection */}
      <div className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2">
        <div className="space-y-0.5">
          <p className="text-xs text-muted-foreground">
            Current estimated match
          </p>
          <p className="text-lg font-bold text-foreground">
            {currentScore}%
          </p>
        </div>
        <div className="text-right space-y-0.5">
          <p className="text-xs text-muted-foreground">
            Projected after addressing gaps
          </p>
          <p className="text-lg font-bold text-foreground">
            {projectedRange.min}-{projectedRange.max}%
          </p>
          <p className="text-[10px] text-muted-foreground">
            Realistic match for your background
          </p>
        </div>
      </div>

      {/* Gap Categories */}
      <div className="space-y-3">
        {CATEGORY_ORDER.map(({ key, label }) => {
          const categoryItems = groupedItems[key];
          if (!categoryItems || categoryItems.length === 0) return null;

          return (
            <div key={key}>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {label} ({categoryItems.length})
              </p>
              <div className="space-y-1">
                {categoryItems.map((item) => (
                  <label
                    key={item.id}
                    className={cn(
                      'flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/40',
                      !checkedMap[item.id] && 'opacity-50'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checkedMap[item.id] ?? false}
                      onChange={() => toggleItem(item.id)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-border accent-primary"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-foreground truncate">
                          {item.jdRequirement}
                        </span>
                        <CoverageBadge status={item.coverageStatus} />
                      </div>
                      {item.currentEvidence && (
                        <p className="mt-0.5 text-[10px] text-muted-foreground truncate">
                          Found: {item.currentEvidence}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Submit Button */}
      <button
        type="button"
        onClick={() => onSubmit(checkedGapIds)}
        disabled={isSubmitting || checkedGapIds.length === 0}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors',
          'bg-brand text-brand-foreground hover:opacity-90',
          'disabled:cursor-not-allowed disabled:opacity-50'
        )}
        data-testid="run-judge-btn"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Judge analyzing...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Run Judge Analysis ({checkedGapIds.length} gap{checkedGapIds.length !== 1 ? 's' : ''})
          </>
        )}
      </button>
    </div>
  );
}
