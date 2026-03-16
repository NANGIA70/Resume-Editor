/**
 * Client-side ATS heuristic scoring engine.
 *
 * Runs entirely on the ResumeDocument data model without API calls.
 * Produces a 0-100 score with categorized issues at three severity levels.
 *
 * Score formula: starts at 100, deductions per issue:
 *   critical: -15, warning: -5, info: -1
 * Floor at 0.
 */

import type { ResumeDocument } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';
import type { ATSHeuristicResult } from './analysis-types';

/**
 * Compute the ATS heuristic score for a resume.
 *
 * @param resume - The resume document to analyze
 * @param jdAnalysis - Optional JD analysis for JD-aware checks
 * @returns ATSHeuristicResult with score and categorized issues
 */
export function computeATSHeuristic(
  _resume: ResumeDocument,
  _jdAnalysis?: JDAnalysis | null
): ATSHeuristicResult {
  // Stub: will be implemented in GREEN phase
  return {
    score: 100,
    issues: [],
    sectionIssues: {},
  };
}
