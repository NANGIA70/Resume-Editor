/**
 * Analysis Zustand Store
 *
 * Manages ephemeral state for the real-time analysis system:
 * - ATS heuristic result (score + issues)
 * - Per-section quality scores
 * - Loading/error states for future server-side analysis
 *
 * This is a SEPARATE store from the resume store. It is NOT persisted
 * to localStorage -- analysis state is ephemeral and resets on page reload.
 *
 * Pattern follows useTailoringStore: create<T>() with no persist middleware.
 */

import { create } from 'zustand';
import type { ATSHeuristicResult, SectionScore } from '@/lib/analysis/analysis-types';

// --- Types ---

export interface AnalysisStoreState {
  /** ATS heuristic scoring result */
  atsResult: ATSHeuristicResult | null;
  /** Per-section quality scores */
  sectionScores: SectionScore[];
  /** Whether server-side analysis is in progress (future use) */
  isAnalyzing: boolean;
  /** Error from analysis computation */
  analysisError: string | null;
}

export interface AnalysisStoreActions {
  setAtsResult: (result: ATSHeuristicResult) => void;
  setSectionScores: (scores: SectionScore[]) => void;
  setIsAnalyzing: (v: boolean) => void;
  setAnalysisError: (err: string | null) => void;
  clearAnalysis: () => void;
}

type AnalysisStore = AnalysisStoreState & AnalysisStoreActions;

const initialState: AnalysisStoreState = {
  atsResult: null,
  sectionScores: [],
  isAnalyzing: false,
  analysisError: null,
};

export const useAnalysisStore = create<AnalysisStore>()((set) => ({
  ...initialState,

  setAtsResult: (result) => set({ atsResult: result }),

  setSectionScores: (scores) => set({ sectionScores: scores }),

  setIsAnalyzing: (v) => set({ isAnalyzing: v }),

  setAnalysisError: (err) => set({ analysisError: err }),

  clearAnalysis: () => set(initialState),
}));
