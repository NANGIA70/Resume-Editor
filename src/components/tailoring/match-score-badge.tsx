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
  if (score > 70) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (score >= 40) return 'bg-amber-100 text-amber-800 border-amber-300';
  return 'bg-red-100 text-red-800 border-red-300';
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
        className="inline-flex items-center rounded-full border border-gray-300 bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500"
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
