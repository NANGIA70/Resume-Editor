'use client';

/**
 * MatchScoreBreakdown component
 *
 * Expandable panel showing per-category match scores with matched/missing
 * term details. Each category shows: score percentage, progress bar,
 * matched count, and individual term badges (green = found, orange/red = missing).
 */

import type { MatchScoreBreakdown as MatchScoreBreakdownType, MatchScoreCategory } from '@/types/job-description';
import { cn } from '@/lib/utils';

interface MatchScoreBreakdownProps {
  breakdown: MatchScoreBreakdownType;
  isOpen: boolean;
}

interface CategoryRowProps {
  label: string;
  category: MatchScoreCategory;
}

function CategoryRow({ label, category }: CategoryRowProps) {
  const foundTerms = category.details.filter((d) => d.found);
  const missingTerms = category.details.filter((d) => !d.found);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">
          {category.score}% <span className="text-muted-foreground/70">({category.matched}/{category.total})</span>
        </span>
      </div>
      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className={cn(
            'h-1.5 rounded-full transition-all',
            category.score > 70 ? 'bg-emerald-500' : category.score >= 40 ? 'bg-amber-500' : 'bg-red-500'
          )}
          style={{ width: `${Math.min(100, Math.max(0, category.score))}%` }}
        />
      </div>
      {/* Term badges */}
      {category.details.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {foundTerms.map((d) => (
            <span
              key={d.term}
              className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
            >
              {d.term}
            </span>
          ))}
          {missingTerms.map((d) => (
            <span
              key={d.term}
              className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-900/30 px-2 py-0.5 text-[10px] font-medium text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800"
              title="This term from the JD is not in your resume"
            >
              {d.term}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function MatchScoreBreakdown({ breakdown, isOpen }: MatchScoreBreakdownProps) {
  if (!isOpen) return null;

  return (
    <div
      className="absolute left-0 top-full z-50 mt-2 w-80 rounded-lg border border-border bg-card p-4 shadow-lg space-y-3"
      data-testid="match-score-breakdown"
    >
      <h4 className="text-sm font-semibold text-foreground">Score Breakdown</h4>
      <CategoryRow label="Hard Skills" category={breakdown.breakdown.hardSkills} />
      <CategoryRow label="Soft Skills" category={breakdown.breakdown.softSkills} />
      <CategoryRow label="Keywords" category={breakdown.breakdown.keywords} />
      <CategoryRow label="Structure" category={breakdown.breakdown.structure} />
    </div>
  );
}
