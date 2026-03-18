'use client';

/**
 * MatchScoreBadge component
 *
 * Displays the overall match score as a colored percentage badge.
 * Color coding: red < 40, yellow 40-70, green > 70.
 * Clickable to expand/collapse the breakdown panel.
 * Shows "No JD loaded" placeholder when no JD analysis is available.
 */

import { useState, useMemo } from 'react';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { useResumeStore } from '@/lib/store/resume-store';
import { computeMatchScore } from '@/lib/ai/match-score';
import { MatchScoreBreakdown } from './match-score-breakdown';
import { AnimatedCounter } from '@/components/analysis/animated-counter';
import { cn } from '@/lib/utils';

function getScoreColor(score: number): string {
  if (score > 70) return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800';
  if (score >= 40) return 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400 border-amber-300 dark:border-amber-800';
  return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 border-red-300 dark:border-red-800';
}

export function MatchScoreBadge() {
  const [isOpen, setIsOpen] = useState(false);
  const jdAnalysis = useTailoringStore((s) => s.jdAnalysis);
  const storeMatchScore = useTailoringStore((s) => s.matchScore);
  const document = useResumeStore((s) => s.document);

  const breakdown = useMemo(() => {
    if (storeMatchScore) return storeMatchScore;
    if (!jdAnalysis) return null;
    return computeMatchScore(document, jdAnalysis);
  }, [storeMatchScore, jdAnalysis, document]);

  if (!jdAnalysis) {
    return (
      <span
        className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
        data-testid="match-score-badge"
      >
        No JD loaded
      </span>
    );
  }

  const score = breakdown?.overall ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        className={cn(
          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors cursor-pointer',
          getScoreColor(score)
        )}
        data-testid="match-score-badge"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        <AnimatedCounter value={score} />% match
      </button>
      {isOpen && breakdown && (
        <MatchScoreBreakdown breakdown={breakdown} isOpen={isOpen} />
      )}
    </div>
  );
}
