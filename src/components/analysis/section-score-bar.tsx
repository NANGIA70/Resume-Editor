'use client';

/**
 * SectionScoreBar component
 *
 * Displays a section name with animated score out of 100 and a colored
 * progress bar. Color coding: emerald > 70, amber 40-70, red < 40.
 * Progress bar width animates via CSS transition.
 * Uses AnimatedCounter from 05-03 for the score number.
 */

import { AnimatedCounter } from './animated-counter';
import { cn } from '@/lib/utils';

interface SectionScoreBarProps {
  /** Section display name */
  label: string;
  /** Current score (0-100) */
  score: number;
  /** Maximum score (default 100) */
  maxScore?: number;
}

/** Get bar fill color class based on score thresholds */
function getBarColor(score: number): string {
  if (score > 70) return 'bg-emerald-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

export function SectionScoreBar({
  label,
  score,
  maxScore = 100,
}: SectionScoreBarProps) {
  const widthPercent = Math.min(100, score);

  return (
    <div data-testid="section-score-bar" className="w-full">
      {/* Top row: label on left, score on right */}
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-sm font-semibold text-foreground">
          <AnimatedCounter value={score} />
          <span className="text-muted-foreground font-normal">/{maxScore}</span>
        </span>
      </div>

      {/* Bottom row: progress bar */}
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div
          data-testid="score-bar-fill"
          className={cn('h-full rounded-full', getBarColor(score))}
          style={{
            width: `${widthPercent}%`,
            transition: 'width 400ms ease-out',
          }}
        />
      </div>
    </div>
  );
}
