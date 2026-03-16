'use client';

/**
 * useAnalysis hook
 *
 * Reactive analysis hook that recomputes ATS and section scores
 * on every document or JD analysis change. All computation is
 * synchronous and client-side (< 16ms per frame).
 *
 * Subscribes to:
 * - useResumeStore -> document
 * - useTailoringStore -> jdAnalysis
 *
 * Updates:
 * - useAnalysisStore -> atsResult, sectionScores
 *
 * Returns the current analysis state for UI consumption.
 *
 * NOTE: Server-side debounced analysis is deferred -- client-side
 * scoring is sufficient for v1.
 */

import { useEffect } from 'react';
import { useResumeStore } from '@/lib/store/resume-store';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { useAnalysisStore } from '@/lib/store/analysis-store';
import { computeATSHeuristic } from '@/lib/analysis/ats-heuristic';
import { scoreSections } from '@/lib/analysis/section-scorer';
import type { ResumeDocument } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';

export function useAnalysis() {
  const document = useResumeStore((s) => s.document);
  const jdAnalysis = useTailoringStore((s) => s.jdAnalysis);
  const atsResult = useAnalysisStore((s) => s.atsResult);
  const sectionScores = useAnalysisStore((s) => s.sectionScores);
  const isAnalyzing = useAnalysisStore((s) => s.isAnalyzing);
  const analysisError = useAnalysisStore((s) => s.analysisError);
  const setAtsResult = useAnalysisStore((s) => s.setAtsResult);
  const setSectionScores = useAnalysisStore((s) => s.setSectionScores);

  useEffect(() => {
    try {
      // Synchronous client-side scoring -- all computation < 16ms
      console.log('[useAnalysis] Recomputing scores, sections:', (document as ResumeDocument).sections?.length);
      const ats = computeATSHeuristic(
        document as ResumeDocument,
        jdAnalysis as JDAnalysis | null | undefined
      );
      const scores = scoreSections(
        document as ResumeDocument,
        jdAnalysis as JDAnalysis | null | undefined
      );

      setAtsResult(ats);
      setSectionScores(scores);
    } catch (err) {
      console.error('[useAnalysis] Scoring error:', err);
    }
  }, [document, jdAnalysis, setAtsResult, setSectionScores]);

  return {
    atsResult,
    sectionScores,
    isAnalyzing,
    analysisError,
  };
}
