/**
 * Tailoring Zustand Store
 *
 * Manages all ephemeral state for the AI tailoring workflow:
 * - Current JD and its analysis
 * - Suggestions from Claude and per-suggestion accept/reject decisions
 * - Intensity level selection
 * - Loading/error states
 * - LaTeX diff toggle
 *
 * This is a SEPARATE store from the resume store. It is NOT persisted
 * to localStorage -- tailoring state is ephemeral and resets on page reload.
 *
 * Integration with resume store:
 * - acceptSuggestion calls useResumeStore.getState().setDocument() to apply changes
 * - rejectSuggestion reverts via revertSuggestion if previously accepted
 */

import { create } from 'zustand';
import type { BulletSuggestion, SwapSuggestion } from '@/types/tailoring';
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

export interface TailoringStoreState {
  // JD context
  currentJd: JobDescription | null;
  jdKeywords: string[];
  jdAnalysis: JDAnalysis | null;

  // Suggestions
  suggestions: BulletSuggestion[];
  swapSuggestions: SwapSuggestion[];
  matchScore: MatchScoreBreakdown | null;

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

  // Reset
  clearTailoring: () => void;
}

type TailoringStore = TailoringStoreState & TailoringStoreActions;

const initialState: TailoringStoreState = {
  currentJd: null,
  jdKeywords: [],
  jdAnalysis: null,
  suggestions: [],
  swapSuggestions: [],
  matchScore: null,
  suggestionDecisions: {},
  tailoringIntensity: 'keyword',
  isTailoring: false,
  tailoringError: null,
  showLatexDiff: false,
  originalRawLatex: null,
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

  // --- Reset ---

  clearTailoring: () => set(initialState),
}));
