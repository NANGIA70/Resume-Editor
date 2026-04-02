'use client';

/**
 * TailoringToolbar component
 *
 * Horizontal toolbar shown at the top of the editor when tailoring is active.
 *
 * Two modes:
 * 1. Standard tailoring: Loading spinner -> Accept All / Reject All / Re-tailor
 * 2. Deep Analysis: 6-step stepper -> gap report UI -> judge loading -> suggestions
 *
 * When Deep Analysis is ON, the toolbar shows the stepper and gap report
 * inline before suggestions are ready.
 */

import { useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { FileText } from 'lucide-react';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { useResumeStore } from '@/lib/store/resume-store';
import { useAnalysisStore } from '@/lib/store/analysis-store';
import { MatchScoreBadge } from './match-score-badge';
import { ATSScoreBadge } from '@/components/analysis/ats-score-badge';
import { DeepAnalysisStepper } from '@/components/jd/deep-analysis-stepper';
import { DeepAnalysisInsights } from '@/components/jd/deep-analysis-insights';
import { GapReport } from '@/components/jd/gap-report';
import { CoverLetterDialog } from '@/components/jd/cover-letter-dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { JobDescription } from '@/types/job-description';
import type { CoverLetterResult } from '@/lib/ai/cover-letter-service';

const intensityLabels: Record<string, string> = {
  keyword: 'Keyword',
  minor: 'Minor',
  balanced: 'Balanced',
  restart: 'Restart',
};

export function TailoringToolbar() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const suggestions = useTailoringStore((s) => s.suggestions);
  const isTailoring = useTailoringStore((s) => s.isTailoring);
  const tailoringError = useTailoringStore((s) => s.tailoringError);
  const acceptAllSuggestions = useTailoringStore((s) => s.acceptAllSuggestions);
  const rejectAllSuggestions = useTailoringStore((s) => s.rejectAllSuggestions);
  const clearTailoring = useTailoringStore((s) => s.clearTailoring);
  const toggleLatexDiff = useTailoringStore((s) => s.toggleLatexDiff);
  const showLatexDiff = useTailoringStore((s) => s.showLatexDiff);
  const intensity = useTailoringStore((s) => s.tailoringIntensity);
  const currentJd = useTailoringStore((s) => s.currentJd);
  const childResumeId = useTailoringStore((s) => s.childResumeId);
  const document = useResumeStore((s) => s.document);
  const atsResult = useAnalysisStore((s) => s.atsResult);

  const [clDialogOpen, setClDialogOpen] = useState(false);

  // Deep Analysis state
  const deepAnalysisEnabled = useTailoringStore((s) => s.deepAnalysisEnabled);
  const isRunningDeepAnalysis = useTailoringStore((s) => s.isRunningDeepAnalysis);
  const deepAnalysisProgress = useTailoringStore((s) => s.deepAnalysisProgress);
  const gapReport = useTailoringStore((s) => s.gapReport);
  const personaReviews = useTailoringStore((s) => s.personaReviews);
  const reasoningTraces = useTailoringStore((s) => s.reasoningTraces);

  const hasRawLatex = typeof (document as unknown as Record<string, unknown>).rawLatex === 'string';

  // Handle gap report submission -- calls the judge endpoint
  const handleGapReportSubmit = useCallback(async (checkedGapIds: string[]) => {
    console.log('[judge] handleGapReportSubmit called with', checkedGapIds.length, 'gaps');
    const store = useTailoringStore.getState();
    store.setCheckedGapIds(checkedGapIds);
    store.setDeepAnalysisProgress('gapReview', true);
    store.setIsRunningDeepAnalysis(true);

    const resumeDoc = useResumeStore.getState().document;
    const currentJd = store.currentJd;
    const jdAnalysis = store.jdAnalysis;

    console.log('[judge] personaReviews:', store.personaReviews?.length ?? 'null');
    console.log('[judge] intensity:', store.tailoringIntensity);
    console.log('[judge] resumeDoc sections:', resumeDoc?.sections?.length ?? 'no doc');

    try {
      const payload = {
        resumeDocument: resumeDoc,
        jdContent: currentJd?.content ?? '',
        jdAnalysis: jdAnalysis ?? {},
        bankEntries: [],
        checkedGaps: checkedGapIds,
        personaReviews: store.personaReviews,
        intensity: store.tailoringIntensity,
      };
      console.log('[judge] payload size:', JSON.stringify(payload).length, 'bytes');
      console.log('[judge] sending POST /api/deep-analysis...');
      const res = await fetch('/api/deep-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Judge analysis failed (${res.status})`);
      }

      const result = await res.json();

      store.setDeepAnalysisProgress('judge', true);

      // Build default match score if missing
      const emptyCategory = { score: 0, matched: 0, total: 0, details: [] };
      const defaultMatchScore = {
        overall: 0,
        breakdown: {
          hardSkills: emptyCategory,
          softSkills: emptyCategory,
          keywords: emptyCategory,
          structure: emptyCategory,
        },
      };

      const tailoringResult = {
        suggestions: result.suggestions || [],
        swapSuggestions: result.swapSuggestions || [],
        matchScore: result.matchScore || defaultMatchScore,
        warnings: result.warnings || [],
        reasoningTraces: result.reasoningTraces || [],
      };

      store.setTailoringResult(tailoringResult);
      store.setDeepAnalysisProgress('finalizing', true);
      store.setIsRunningDeepAnalysis(false);
      store.setIsTailoring(false);
    } catch (err) {
      store.setTailoringError(
        err instanceof Error ? err.message : 'Judge analysis failed'
      );
      store.setIsRunningDeepAnalysis(false);
      store.setIsTailoring(false);
    }
  }, []);

  // --- Deep Analysis: Show stepper + gap report ---
  if (deepAnalysisEnabled && isRunningDeepAnalysis) {
    const allPersonasDone =
      deepAnalysisProgress.recruiter &&
      deepAnalysisProgress.hiringManager &&
      deepAnalysisProgress.domainExpert &&
      deepAnalysisProgress.ats;

    const isWaitingForGapReview = allPersonasDone && !deepAnalysisProgress.gapReview;

    return (
      <div className="border-b bg-muted/30 px-3 py-3 space-y-3">
        <DeepAnalysisStepper
          progress={deepAnalysisProgress}
          isWaitingForGapReview={isWaitingForGapReview}
        />

        {/* Gap Report: shown when personas are done but gap review hasn't been submitted */}
        {isWaitingForGapReview && gapReport && (
          <GapReport
            items={gapReport.items}
            currentScore={gapReport.currentScore}
            projectedScoreRange={gapReport.projectedScoreRange}
            onSubmit={handleGapReportSubmit}
            isSubmitting={false}
          />
        )}

        {/* Persona insights (collapsible, available after personas complete) */}
        {allPersonasDone && personaReviews && personaReviews.length > 0 && (
          <DeepAnalysisInsights personaReviews={personaReviews} />
        )}
      </div>
    );
  }

  // Show loading state when standard tailoring is in progress (non-deep-analysis)
  if (isTailoring && !deepAnalysisEnabled) {
    return (
      <div
        className="flex items-center gap-2 border-b bg-primary/10 px-3 py-1.5"
        data-testid="tailoring-toolbar-loading"
      >
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        <span className="text-xs font-medium text-primary">
          Tailoring in progress...
        </span>
        <span className="inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
          {intensityLabels[intensity] ?? intensity}
        </span>
      </div>
    );
  }

  // Show error state
  if (tailoringError) {
    return (
      <div
        className="flex items-center gap-2 border-b bg-red-50 dark:bg-red-900/20 px-3 py-1.5"
        data-testid="tailoring-toolbar-error"
      >
        <span className="text-xs font-medium text-red-700 dark:text-red-400">
          {deepAnalysisEnabled ? 'Deep Analysis' : 'Tailoring'} failed: {tailoringError}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/jd')}
          className="text-xs text-red-700"
        >
          Re-try
        </Button>
      </div>
    );
  }

  if (suggestions.length === 0) return null;

  return (
    <div className="border-b">
      {/* Action toolbar */}
      <div
        className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 flex-wrap"
        data-testid="tailoring-toolbar"
      >
        {atsResult && <ATSScoreBadge result={atsResult} />}
        <MatchScoreBadge />

        <Separator orientation="vertical" className="mx-1 h-5" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => acceptAllSuggestions()}
          aria-label="Accept All"
          className="text-xs"
        >
          Accept All
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => rejectAllSuggestions()}
          aria-label="Reject All"
          className="text-xs"
        >
          Reject All
        </Button>

        <Separator orientation="vertical" className="mx-1 h-5" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/jd')}
          aria-label="Re-tailor"
          className="text-xs"
        >
          Re-tailor
        </Button>

        {hasRawLatex && (
          <Button
            variant={showLatexDiff ? 'default' : 'ghost'}
            size="sm"
            onClick={() => toggleLatexDiff()}
            aria-label="LaTeX Diff"
            className="text-xs"
          >
            LaTeX Diff
          </Button>
        )}

        {/* Generate Cover Letter -- visible when JD context is available */}
        {currentJd && (
          <>
            <Separator orientation="vertical" className="mx-1 h-5" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setClDialogOpen(true)}
              aria-label="Generate Cover Letter"
              className="text-xs gap-1"
            >
              <FileText className="h-3.5 w-3.5" />
              Cover Letter
            </Button>
          </>
        )}

        <Separator orientation="vertical" className="mx-1 h-5" />

        <Button
          variant="ghost"
          size="sm"
          onClick={() => clearTailoring()}
          aria-label="Done Reviewing"
          className="text-xs text-muted-foreground hover:text-destructive"
        >
          Done Reviewing
        </Button>

        <div className="ml-auto">
          <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {intensityLabels[intensity] ?? intensity}
          </span>
        </div>
      </div>

      {/* Deep Analysis insights (persona reviews + reasoning traces) */}
      {deepAnalysisEnabled && personaReviews && personaReviews.length > 0 && (
        <div className="px-3 py-2">
          <DeepAnalysisInsights
            personaReviews={personaReviews}
            suggestions={suggestions}
            reasoningTraces={reasoningTraces.length > 0 ? reasoningTraces : undefined}
          />
        </div>
      )}

      {/* Cover Letter Dialog */}
      {currentJd && clDialogOpen && (
        <CoverLetterDialog
          open={clDialogOpen}
          onOpenChange={setClDialogOpen}
          jd={{
            id: currentJd.id,
            label: currentJd.label ?? '',
            content: currentJd.content,
            keywords: currentJd.keywords ?? null,
            analysis: currentJd.analysis ?? null,
            companyName: currentJd.companyName ?? null,
            roleTitle: currentJd.roleTitle ?? null,
            url: null,
            createdAt: currentJd.createdAt ?? '',
            updatedAt: currentJd.updatedAt ?? '',
            archived: false,
          }}
          onGenerated={() => {
            setClDialogOpen(false);
          }}
          preSelectedResumeId={childResumeId ?? params?.id ?? undefined}
        />
      )}
    </div>
  );
}
