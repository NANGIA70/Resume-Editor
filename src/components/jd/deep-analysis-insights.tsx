'use client';

/**
 * DeepAnalysisInsights - Panel showing persona findings, confidence badges,
 * and per-suggestion reasoning traces after analysis.
 *
 * Two modes:
 * 1. Legacy mode (DeepAnalysisResult): Shows persona reviews + synthesis
 * 2. Judge mode (suggestions with reasoningTraces): Shows confidence badges,
 *    per-suggestion reasoning, and collapsible persona review details
 *
 * Uses the Collapsible component for expandable sections.
 */

import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import type { DeepAnalysisResult, PersonaReview } from '@/lib/ai/deep-analysis-service';
import type { BulletSuggestion, ReasoningTrace } from '@/types/tailoring';

export interface DeepAnalysisInsightsProps {
  /** The full deep analysis result (legacy) */
  result?: DeepAnalysisResult;
  /** Persona reviews from the new pipeline */
  personaReviews?: PersonaReview[];
  /** Suggestions with confidence levels */
  suggestions?: BulletSuggestion[];
  /** Reasoning traces from the judge */
  reasoningTraces?: ReasoningTrace[];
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

/** Confidence badge for suggestions */
function ConfidenceBadge({ confidence }: { confidence: 'high' | 'medium' | 'low' }) {
  const config = {
    high: {
      label: 'High confidence',
      className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    },
    medium: {
      label: 'Review carefully',
      className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    },
    low: {
      label: 'Low confidence',
      className: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800/30 dark:text-zinc-400',
    },
  };

  const { label, className } = config[confidence];

  return (
    <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-medium', className)}>
      {label}
    </span>
  );
}

/** Expandable reasoning trace for a suggestion */
function ReasoningTraceView({ trace }: { trace: ReasoningTrace }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
      >
        <Eye className="h-3 w-3" />
        {expanded ? 'Hide reasoning' : 'Show reasoning'}
      </button>
      {expanded && (
        <div className="mt-1.5 space-y-1 rounded-md bg-muted/20 p-2 text-[10px]">
          {trace.personaSources.length > 0 && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Persona sources:</span>{' '}
              {trace.personaSources.join(', ')}
            </p>
          )}
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Judge reasoning:</span>{' '}
            {trace.judgeReasoning}
          </p>
          {trace.rulesApplied.length > 0 && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Rules applied:</span>{' '}
              {trace.rulesApplied.join(', ')}
            </p>
          )}
          {trace.voiceAlignment && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Voice alignment:</span>{' '}
              {trace.voiceAlignment}
            </p>
          )}
          {trace.confidenceReason && (
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Confidence:</span>{' '}
              {trace.confidenceReason}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Persona review card (collapsible) */
function PersonaReviewCard({ review }: { review: PersonaReview }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="rounded-md border border-border/60">
        <CollapsibleTrigger
          render={(props) => (
            <button
              {...props}
              type="button"
              className="flex w-full items-center justify-between p-2.5 text-left hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                {isOpen ? (
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                )}
                <span className="text-xs font-medium text-foreground">
                  {review.persona}
                </span>
              </div>
              <ScoreBadge score={review.score} />
            </button>
          )}
        />

        <CollapsibleContent>
          <div className="space-y-2 border-t border-border/40 p-2.5">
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
                {' -- '}{review.passDecision.reasoning}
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
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export function DeepAnalysisInsights({
  result,
  personaReviews,
  suggestions,
  reasoningTraces,
}: DeepAnalysisInsightsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showLowConfidence, setShowLowConfidence] = useState(false);

  // Use persona reviews from either new pipeline or legacy result
  const reviews = personaReviews ?? result?.reviews ?? [];

  // Separate suggestions by confidence
  const { highMedium, low } = useMemo(() => {
    if (!suggestions) return { highMedium: [], low: [] };
    return {
      highMedium: suggestions.filter(
        (s) => s.confidence === 'high' || s.confidence === 'medium'
      ),
      low: suggestions.filter((s) => s.confidence === 'low'),
    };
  }, [suggestions]);

  // Build trace lookup by bulletId
  const traceMap = useMemo(() => {
    if (!reasoningTraces) return new Map<string | null, ReasoningTrace>();
    const map = new Map<string | null, ReasoningTrace>();
    for (const trace of reasoningTraces) {
      map.set(trace.bulletId, trace);
    }
    return map;
  }, [reasoningTraces]);

  const hasJudgeData = suggestions && suggestions.length > 0;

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
                  ({reviews.length} persona{reviews.length !== 1 ? 's' : ''})
                </span>
              </div>
            </button>
          )}
        />

        <CollapsibleContent>
          <div className="space-y-4 border-t border-border p-4">
            {/* Judge Suggestion Summary (new pipeline) */}
            {hasJudgeData && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Judge Suggestions
                </p>

                {/* High/Medium confidence suggestions with reasoning */}
                {highMedium.map((suggestion, i) => {
                  if (suggestion.action === 'keep') return null;
                  const trace = traceMap.get(suggestion.bulletId);

                  return (
                    <div
                      key={`${suggestion.sectionId}-${suggestion.entryId}-${suggestion.bulletId}-${i}`}
                      className="rounded-md bg-muted/20 p-2 space-y-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <ConfidenceBadge confidence={suggestion.confidence} />
                        <span className="text-[10px] text-muted-foreground uppercase">
                          {suggestion.action}
                        </span>
                      </div>
                      {suggestion.originalText && (
                        <p className="text-xs text-foreground/60 line-through">
                          {suggestion.originalText}
                        </p>
                      )}
                      {suggestion.suggestedText && (
                        <p className="text-xs text-foreground font-medium">
                          {suggestion.suggestedText}
                        </p>
                      )}
                      {suggestion.keywordsIncorporated && suggestion.keywordsIncorporated.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {suggestion.keywordsIncorporated.map((kw) => (
                            <span
                              key={kw}
                              className="rounded bg-primary/10 px-1 py-0.5 text-[10px] text-primary"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      )}
                      {trace && <ReasoningTraceView trace={trace} />}
                    </div>
                  );
                })}

                {/* Low confidence section (hidden by default) */}
                {low.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowLowConfidence(!showLowConfidence)}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showLowConfidence
                        ? 'Hide low-confidence suggestions'
                        : `Show ${low.length} more suggestion${low.length !== 1 ? 's' : ''}`}
                    </button>
                    {showLowConfidence &&
                      low.map((suggestion, i) => {
                        if (suggestion.action === 'keep') return null;
                        const trace = traceMap.get(suggestion.bulletId);

                        return (
                          <div
                            key={`low-${suggestion.sectionId}-${suggestion.entryId}-${suggestion.bulletId}-${i}`}
                            className="mt-1 rounded-md bg-muted/10 p-2 space-y-1 opacity-70"
                          >
                            <div className="flex items-center gap-1.5">
                              <ConfidenceBadge confidence="low" />
                              <span className="text-[10px] text-muted-foreground uppercase">
                                {suggestion.action}
                              </span>
                            </div>
                            {suggestion.originalText && (
                              <p className="text-xs text-foreground/60 line-through">
                                {suggestion.originalText}
                              </p>
                            )}
                            {suggestion.suggestedText && (
                              <p className="text-xs text-foreground">
                                {suggestion.suggestedText}
                              </p>
                            )}
                            {trace && <ReasoningTraceView trace={trace} />}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {/* Persona Reviews (collapsible cards) */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Persona Reviews
              </p>
              {reviews.map((review) => (
                <PersonaReviewCard key={review.persona} review={review} />
              ))}
            </div>

            {/* Legacy Synthesis Section (if present) */}
            {result?.synthesis && (
              <div className="space-y-3 border-t border-border pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Synthesis
                </p>

                <p className="text-xs text-foreground/90 leading-relaxed">
                  {result.synthesis.summary}
                </p>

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
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
