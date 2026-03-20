'use client';

/**
 * DeepAnalysisInsights - Collapsible panel showing persona findings after analysis.
 *
 * Displays each persona's review (findings, suggestions, score) and
 * the synthesis (summary, improvements, perfect versions).
 * Uses the Collapsible component for expandable sections.
 */

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import type { DeepAnalysisResult } from '@/lib/ai/deep-analysis-service';

export interface DeepAnalysisInsightsProps {
  /** The full deep analysis result */
  result: DeepAnalysisResult;
}

/** Color-coded score badge */
function ScoreBadge({ score }: { score: number }) {
  const colorClass =
    score >= 80
      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      : score >= 60
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';

  return (
    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', colorClass)}>
      {score}/100
    </span>
  );
}

export function DeepAnalysisInsights({ result }: DeepAnalysisInsightsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div
        className="rounded-lg border border-border bg-card"
        data-testid="deep-analysis-insights"
      >
        <CollapsibleTrigger
          render={(props) => (
            <button
              {...props}
              type="button"
              className="flex w-full items-center justify-between p-4 text-left hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-sm font-medium text-foreground">
                  Analysis Insights
                </span>
                <span className="text-xs text-muted-foreground">
                  ({result.reviews.length} persona{result.reviews.length !== 1 ? 's' : ''})
                </span>
              </div>
            </button>
          )}
        />

        <CollapsibleContent>
          <div className="space-y-4 border-t border-border p-4">
            {/* Persona Reviews */}
            {result.reviews.map((review) => (
              <div
                key={review.persona}
                className="space-y-2 rounded-md border border-border/60 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">
                    {review.persona}
                  </span>
                  <ScoreBadge score={review.score} />
                </div>

                {/* Summary (present on all persona review types) */}
                {review.summary && (
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    {review.summary}
                  </p>
                )}

                {/* Recruiter: pass decision */}
                {review.persona === 'Recruiter' && (
                  <div className="text-xs text-foreground/80">
                    <span className={review.passDecision.pass ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                      {review.passDecision.pass ? 'PASS' : 'FAIL'}
                    </span>
                    {' — '}{review.passDecision.reasoning}
                  </div>
                )}

                {/* Hiring Manager: red flags */}
                {review.persona === 'Hiring Manager' && review.redFlags.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Red Flags</p>
                    <ul className="space-y-0.5">
                      {review.redFlags.map((flag: string, i: number) => (
                        <li key={i} className="text-xs text-foreground/80 pl-3 relative before:content-[''] before:absolute before:left-0 before:top-1.5 before:h-1 before:w-1 before:rounded-full before:bg-red-400/60">
                          {flag}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Domain Expert: domain gaps */}
                {review.persona === 'Domain Expert' && review.domainGaps.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Domain Gaps</p>
                    <ul className="space-y-0.5">
                      {review.domainGaps.map((gap: string, i: number) => (
                        <li key={i} className="text-xs text-foreground/80 pl-3 relative before:content-[''] before:absolute before:left-0 before:top-1.5 before:h-1 before:w-1 before:rounded-full before:bg-amber-400/60">
                          {gap}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* ATS: missing critical keywords */}
                {review.persona === 'ATS' && review.missingCriticalKeywords.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Missing Critical Keywords</p>
                    <ul className="space-y-0.5">
                      {review.missingCriticalKeywords.map((kw: string, i: number) => (
                        <li key={i} className="text-xs text-foreground/80 pl-3 relative before:content-[''] before:absolute before:left-0 before:top-1.5 before:h-1 before:w-1 before:rounded-full before:bg-primary/40">
                          {kw}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}

            {/* Synthesis Section */}
            <div className="space-y-3 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Synthesis
              </p>

              {/* Summary */}
              <p className="text-xs text-foreground/90 leading-relaxed">
                {result.synthesis.summary}
              </p>

              {/* Prioritized Improvements */}
              {result.synthesis.prioritizedImprovements.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Prioritized Improvements
                  </p>
                  <ol className="list-decimal list-inside space-y-0.5">
                    {result.synthesis.prioritizedImprovements.map((imp, i) => (
                      <li
                        key={i}
                        className="text-xs text-foreground/80"
                      >
                        {imp}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Perfect Versions */}
              {result.synthesis.perfectVersions.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Perfect Version Rewrites
                  </p>
                  <div className="space-y-2">
                    {result.synthesis.perfectVersions.map((pv, i) => (
                      <div
                        key={i}
                        className="space-y-1 rounded-md bg-muted/30 p-2"
                      >
                        <div className="flex items-start gap-2">
                          <span className="shrink-0 mt-0.5 text-[10px] font-medium uppercase text-red-600 dark:text-red-400">
                            Before
                          </span>
                          <p className="text-xs text-foreground/70 line-through">
                            {pv.originalBullet}
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="shrink-0 mt-0.5 text-[10px] font-medium uppercase text-green-600 dark:text-green-400">
                            After
                          </span>
                          <p className="text-xs text-foreground font-medium">
                            {pv.perfectVersion}
                          </p>
                        </div>
                        <p className="text-[10px] text-muted-foreground italic pl-10">
                          {pv.rationale}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
