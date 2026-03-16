'use client';

/**
 * ATSScoreBadge component
 *
 * Displays ATS score as a colored badge with animated counter.
 * Color coding matches MatchScoreBadge: emerald > 70, amber 40-70, red < 40.
 * Clickable to toggle a detail panel (via onClick prop).
 */

import { AnimatedCounter } from './animated-counter';
import { cn } from '@/lib/utils';
import type { ATSHeuristicResult } from '@/lib/analysis/analysis-types';

interface ATSScoreBadgeProps {
  /** ATS heuristic result containing score and issues */
  result: ATSHeuristicResult;
  /** Callback when badge is clicked (e.g., to toggle detail panel) */
  onClick?: () => void;
}

function getScoreColor(score: number): string {
  if (score > 70) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (score >= 40) return 'bg-amber-100 text-amber-800 border-amber-300';
  return 'bg-red-100 text-red-800 border-red-300';
}

export function ATSScoreBadge({ result, onClick }: ATSScoreBadgeProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors cursor-pointer',
        getScoreColor(result.score)
      )}
      data-testid="ats-score-badge"
      onClick={onClick}
      aria-label={`ATS score: ${result.score}%`}
    >
      <span>ATS</span>
      <AnimatedCounter value={result.score} />
      <span>%</span>
    </button>
  );
}
