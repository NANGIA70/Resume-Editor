/**
 * Tailoring Zustand Store
 *
 * Manages all ephemeral state for the AI tailoring workflow:
 * - Current JD and its analysis
 * - Suggestions from Claude and per-suggestion accept/reject decisions
 * - Intensity level selection
 * - Loading/error states
 * - LaTeX diff toggle
 * - Deep analysis state (gap report, persona reviews, judge progress)
 *
 * This is a SEPARATE store from the resume store. It is NOT persisted
 * to localStorage -- tailoring state is ephemeral and resets on page reload.
 *
 * Integration with resume store:
 * - acceptSuggestion calls useResumeStore.getState().setDocument() to apply changes
 * - rejectSuggestion reverts via revertSuggestion if previously accepted
 */

import { create } from 'zustand';
import type { BulletSuggestion, SwapSuggestion, ReasoningTrace } from '@/types/tailoring';
import type {
  JobDescription,
  JDAnalysis,
  IntensityLevel,
  MatchScoreBreakdown,
} from '@/types/job-description';
import {
  applySuggestion,
  revertSuggestion,
} from '@/lib/ai/suggestion-applier';
import { useResumeStore } from '@/lib/store/resume-store';
import type {
  DeepAnalysisResult,
  PersonaReview,
  GapReport,
} from '@/lib/ai/deep-analysis-service';

// --- Types ---

/** Decision state for a single suggestion */
export type SuggestionDecision = 'accepted' | 'rejected' | 'pending';

/** Generate a unique key for a suggestion based on its target location */
function suggestionKey(s: BulletSuggestion): string {
  return `${s.sectionId}:${s.entryId}:${s.bulletId ?? 'new'}`;
}

/** Find a suggestion by its key */
function findSuggestionByKey(
  suggestions: BulletSuggestion[],
  key: string
): BulletSuggestion | undefined {
  return suggestions.find((s) => suggestionKey(s) === key);
}

/**
 * Deep analysis progress tracker for the 6-step pipeline.
 *
 * Steps 1-4: persona calls (parallel Sonnet)
 * Step 5: judge call (Opus) -- requires gapReview to be true first
 * Step 6: finalizing (suggestion processing)
 */
export interface DeepAnalysisProgress {
  recruiter: boolean;
  hiringManager: boolean;
  domainExpert: boolean;
  ats: boolean;
  gapReview: boolean;
  judge: boolean;
  finalizing: boolean;
}

export interface TailoringStoreState {
  // JD context
  currentJd: JobDescription | null;
  jdKeywords: string[];
  jdAnalysis: JDAnalysis | null;

  // Suggestions
  suggestions: BulletSuggestion[];
  swapSuggestions: SwapSuggestion[];
  matchScore: MatchScoreBreakdown | null;

  // Reasoning traces (from Opus judge, Deep Analysis only)
  reasoningTraces: ReasoningTrace[];

  // Decisions
  suggestionDecisions: Record<string, SuggestionDecision>;

  // Settings
  tailoringIntensity: IntensityLevel;

  // UI state
  isTailoring: boolean;
  tailoringError: string | null;
  showLatexDiff: boolean;

  // Original rawLatex captured before any suggestions are applied (for LaTeX diff)
  originalRawLatex: string | null;

  // Deep analysis state
  deepAnalysisEnabled: boolean;
  deepAnalysisResult: DeepAnalysisResult | null;
  isRunningDeepAnalysis: boolean;
  deepAnalysisProgress: DeepAnalysisProgress;

  // Gap report state (new pipeline)
  gapReport: GapReport | null;
  checkedGapIds: string[];
  personaReviews: PersonaReview[] | null;

  // Lineage: child resume created during clone-on-tailor
  childResumeId: string | null;
  childResumeName: string | null;
}

export interface TailoringStoreActions {
  // JD actions
  setCurrentJd: (jd: JobDescription) => void;
  setJdKeywords: (keywords: string[]) => void;
  setJdAnalysis: (analysis: JDAnalysis) => void;

  // Tailoring result
  setTailoringResult: (result: {
    suggestions: BulletSuggestion[];
    swapSuggestions: SwapSuggestion[];
    matchScore: MatchScoreBreakdown;
    warnings: string[];
    reasoningTraces?: ReasoningTrace[];
  }) => void;

  // Accept/reject
  acceptSuggestion: (key: string) => void;
  rejectSuggestion: (key: string) => void;
  acceptAllSuggestions: () => void;
  rejectAllSuggestions: () => void;

  // Settings
  setIntensity: (level: IntensityLevel) => void;

  // UI state
  setIsTailoring: (v: boolean) => void;
  setTailoringError: (err: string | null) => void;
  toggleLatexDiff: () => void;
  setOriginalRawLatex: (latex: string | null) => void;

  // Deep analysis
  setDeepAnalysisEnabled: (enabled: boolean) => void;
  setDeepAnalysisResult: (result: DeepAnalysisResult) => void;
  setIsRunningDeepAnalysis: (v: boolean) => void;
  setDeepAnalysisProgress: (step: keyof DeepAnalysisProgress, done: boolean) => void;

  // Gap report actions (new pipeline)
  setGapReport: (report: GapReport) => void;
  setCheckedGapIds: (ids: string[]) => void;
  toggleGapItem: (id: string) => void;
  setPersonaReviews: (reviews: PersonaReview[]) => void;

  // Lineage: clone-on-tailor
  cloneForTailoring: (parentResumeId: string, jdId: string, companyName: string, roleTitle: string, rootAncestorName: string) => Promise<{ childId: string; childName: string } | null>;
  cancelClone: () => Promise<void>;

  // Reset
  resetDeepAnalysisProgress: () => void;
  clearTailoring: () => void;
}

type TailoringStore = TailoringStoreState & TailoringStoreActions;

const initialDeepAnalysisProgress: DeepAnalysisProgress = {
  recruiter: false,
  hiringManager: false,
  domainExpert: false,
  ats: false,
  gapReview: false,
  judge: false,
  finalizing: false,
};

const initialState: TailoringStoreState = {
  currentJd: null,
  jdKeywords: [],
  jdAnalysis: null,
  suggestions: [],
  swapSuggestions: [],
  matchScore: null,
  reasoningTraces: [],
  suggestionDecisions: {},
  tailoringIntensity: 'keyword',
  isTailoring: false,
  tailoringError: null,
  showLatexDiff: false,
  originalRawLatex: null,
  deepAnalysisEnabled: false,
  deepAnalysisResult: null,
  isRunningDeepAnalysis: false,
  deepAnalysisProgress: { ...initialDeepAnalysisProgress },
  gapReport: null,
  checkedGapIds: [],
  personaReviews: null,
  childResumeId: null,
  childResumeName: null,
};

export const useTailoringStore = create<TailoringStore>()((set, get) => ({
  ...initialState,

  // --- JD Actions ---

  setCurrentJd: (jd) =>
    set({
      currentJd: jd,
      suggestions: [],
      swapSuggestions: [],
      suggestionDecisions: {},
      matchScore: null,
      tailoringError: null,
    }),

  setJdKeywords: (keywords) => set({ jdKeywords: keywords }),

  setJdAnalysis: (analysis) => set({ jdAnalysis: analysis }),

  // --- Tailoring Result ---

  setTailoringResult: (result) => {
    const decisions: Record<string, SuggestionDecision> = {};
    for (const suggestion of result.suggestions) {
      decisions[suggestionKey(suggestion)] = 'pending';
    }

    set({
      suggestions: result.suggestions,
      swapSuggestions: result.swapSuggestions,
      matchScore: result.matchScore,
      reasoningTraces: result.reasoningTraces ?? [],
      suggestionDecisions: decisions,
      tailoringError: null,
    });
  },

  // --- Accept/Reject ---

  acceptSuggestion: (key) => {
    const { suggestions, suggestionDecisions } = get();
    const suggestion = findSuggestionByKey(suggestions, key);
    if (!suggestion) return;

    // Apply to resume document
    try {
      const resumeStore = useResumeStore.getState();
      const updatedDoc = applySuggestion(resumeStore.document, suggestion);
      resumeStore.setDocument(updatedDoc);
    } catch (error) {
      console.error('Failed to apply suggestion:', error);
    }

    set({
      suggestionDecisions: {
        ...suggestionDecisions,
        [key]: 'accepted',
      },
    });
  },

  rejectSuggestion: (key) => {
    const { suggestions, suggestionDecisions } = get();
    const suggestion = findSuggestionByKey(suggestions, key);
    if (!suggestion) return;

    // If previously accepted, revert the change
    if (suggestionDecisions[key] === 'accepted') {
      try {
        const resumeStore = useResumeStore.getState();
        const revertedDoc = revertSuggestion(resumeStore.document, suggestion);
        resumeStore.setDocument(revertedDoc);
      } catch (error) {
        console.error('Failed to revert suggestion:', error);
      }
    }

    set({
      suggestionDecisions: {
        ...suggestionDecisions,
        [key]: 'rejected',
      },
    });
  },

  acceptAllSuggestions: () => {
    const { suggestions, suggestionDecisions } = get();
    const resumeStore = useResumeStore.getState();
    let currentDoc = resumeStore.document;

    const newDecisions = { ...suggestionDecisions };

    for (const suggestion of suggestions) {
      const key = suggestionKey(suggestion);
      if (newDecisions[key] !== 'pending') continue;

      try {
        currentDoc = applySuggestion(currentDoc, suggestion);
        newDecisions[key] = 'accepted';
      } catch (error) {
        console.error('Failed to apply suggestion during accept all:', error);
      }
    }

    resumeStore.setDocument(currentDoc);
    set({ suggestionDecisions: newDecisions });
  },

  rejectAllSuggestions: () => {
    const { suggestions, suggestionDecisions } = get();
    const resumeStore = useResumeStore.getState();
    let currentDoc = resumeStore.document;

    const newDecisions = { ...suggestionDecisions };

    for (const suggestion of suggestions) {
      const key = suggestionKey(suggestion);
      if (newDecisions[key] === 'rejected') continue;

      // If previously accepted, revert
      if (newDecisions[key] === 'accepted') {
        try {
          currentDoc = revertSuggestion(currentDoc, suggestion);
        } catch (error) {
          console.error('Failed to revert suggestion during reject all:', error);
        }
      }

      newDecisions[key] = 'rejected';
    }

    resumeStore.setDocument(currentDoc);
    set({ suggestionDecisions: newDecisions });
  },

  // --- Settings ---

  setIntensity: (level) =>
    set({
      tailoringIntensity: level,
      suggestions: [],
      swapSuggestions: [],
      suggestionDecisions: {},
      matchScore: null,
    }),

  // --- UI State ---

  setIsTailoring: (v) => set({ isTailoring: v }),

  setTailoringError: (err) => set({ tailoringError: err }),

  toggleLatexDiff: () => set((state) => ({ showLatexDiff: !state.showLatexDiff })),

  setOriginalRawLatex: (latex) => set({ originalRawLatex: latex }),

  // --- Deep Analysis ---

  setDeepAnalysisEnabled: (enabled) => set({ deepAnalysisEnabled: enabled }),

  setDeepAnalysisResult: (result) => set({ deepAnalysisResult: result }),

  setIsRunningDeepAnalysis: (v) => set({ isRunningDeepAnalysis: v }),

  setDeepAnalysisProgress: (step, done) =>
    set((state) => ({
      deepAnalysisProgress: {
        ...state.deepAnalysisProgress,
        [step]: done,
      },
    })),

  // --- Gap Report ---

  setGapReport: (report) =>
    set({
      gapReport: report,
      checkedGapIds: report.items.filter((i) => i.checked).map((i) => i.id),
    }),

  setCheckedGapIds: (ids) => set({ checkedGapIds: ids }),

  toggleGapItem: (id) =>
    set((state) => {
      const isChecked = state.checkedGapIds.includes(id);
      return {
        checkedGapIds: isChecked
          ? state.checkedGapIds.filter((gid) => gid !== id)
          : [...state.checkedGapIds, id],
      };
    }),

  setPersonaReviews: (reviews) => set({ personaReviews: reviews }),

  // --- Lineage: clone-on-tailor ---

  cloneForTailoring: async (parentResumeId, jdId, companyName, roleTitle, rootAncestorName) => {
    const suffix = [companyName, roleTitle].filter(Boolean).join(' ');
    const childName = suffix
      ? `${rootAncestorName} -- ${suffix}`
      : `${rootAncestorName} -- Tailored ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

    try {
      const res = await fetch(`/api/resumes/${parentResumeId}/clone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jdId, childName }),
      });

      if (!res.ok) {
        console.error('[tailoring-store] Clone failed:', res.status);
        return null;
      }

      const child = await res.json();
      set({ childResumeId: child.id, childResumeName: childName });
      return { childId: child.id, childName };
    } catch (error) {
      console.error('[tailoring-store] Clone error:', error);
      return null;
    }
  },

  cancelClone: async () => {
    const { childResumeId, suggestions } = get();
    // Only delete if child exists and no suggestions were applied
    if (!childResumeId) return;

    const hasAcceptedSuggestions = suggestions.length > 0;
    if (hasAcceptedSuggestions) {
      // Child has content, don't delete
      set({ childResumeId: null, childResumeName: null });
      return;
    }

    try {
      await fetch(`/api/resumes/${childResumeId}`, { method: 'DELETE' });
    } catch (error) {
      console.error('[tailoring-store] Cancel clone error:', error);
    }
    set({ childResumeId: null, childResumeName: null });
  },

  // --- Reset ---

  resetDeepAnalysisProgress: () => set({
    deepAnalysisProgress: { ...initialDeepAnalysisProgress },
    gapReport: null,
    checkedGapIds: [],
    personaReviews: null,
  }),
  clearTailoring: () => {
    const { childResumeId, suggestions } = get();
    // If child exists but no suggestions were generated, delete the empty child
    if (childResumeId && suggestions.length === 0) {
      fetch(`/api/resumes/${childResumeId}`, { method: 'DELETE' }).catch(() => {});
    }
    set(initialState);
  },
}));
