'use client';

/**
 * Zustand store for ResumeDocument state with localStorage persistence
 * and undo/redo support via zundo temporal middleware.
 *
 * Middleware order: persist(temporal(store))
 * - temporal wraps the base store to track history (undo/redo)
 * - persist wraps temporal to save current state to localStorage
 * - persist partialize ensures only document is saved, not temporal history
 *
 * Provides all CRUD operations for the resume document including
 * metadata, sections, entries, and bullets. Initializes with the
 * sample resume fixture for easy testing.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { temporal } from 'zundo';
import throttle from 'lodash.throttle';
import { nanoid } from 'nanoid';
import { arrayMove } from '@dnd-kit/sortable';
import type {
  ResumeDocument,
  ResumeMetadata,
  ResumeSection,
  ResumeSectionType,
  ResumeEntry,
} from '@/types/resume';
import { sampleResume } from '@/lib/resume/fixtures';

export interface ResumeStore {
  document: ResumeDocument;
  setDocument: (doc: ResumeDocument) => void;
  updateMetadata: (meta: Partial<ResumeMetadata>) => void;
  updateSection: (sectionId: string, updates: Partial<ResumeSection>) => void;
  addSection: (type: ResumeSectionType) => void;
  removeSection: (sectionId: string) => void;
  addEntry: (sectionId: string) => void;
  removeEntry: (sectionId: string, entryId: string) => void;
  updateEntry: (
    sectionId: string,
    entryId: string,
    updates: Partial<ResumeEntry>
  ) => void;
  addBullet: (sectionId: string, entryId: string) => void;
  removeBullet: (
    sectionId: string,
    entryId: string,
    bulletId: string
  ) => void;
  updateBullet: (
    sectionId: string,
    entryId: string,
    bulletId: string,
    text: string
  ) => void;
  reorderSections: (activeId: string, overId: string) => void;
  reorderEntries: (sectionId: string, activeId: string, overId: string) => void;
  reorderBullets: (sectionId: string, entryId: string, activeId: string, overId: string) => void;
  setTemplateId: (templateId: string) => void;
  resetToSample: () => void;

  // Onboarding state -- persisted to localStorage
  onboardingComplete: boolean;
  setOnboardingComplete: (complete: boolean) => void;

  // Review mode for parsed resume acceptance flow
  reviewMode: boolean;
  previousDocument: ResumeDocument | null;
  setReviewMode: (mode: boolean) => void;
  startReview: (parsedDoc: ResumeDocument) => void;
  acceptParse: () => void;
  discardParse: () => void;

  // Bank seed dialog -- ephemeral state (not persisted)
  showSeedDialog: boolean;
  setShowSeedDialog: (show: boolean) => void;
}

/** Default section titles for each type */
const sectionTitleDefaults: Record<ResumeSectionType, string> = {
  experience: 'Professional Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  awards: 'Awards',
  volunteer: 'Volunteer Experience',
  publications: 'Publications',
  custom: 'Custom Section',
};

function touchUpdatedAt(doc: ResumeDocument): ResumeDocument {
  return { ...doc, updatedAt: new Date().toISOString() };
}

export const useResumeStore = create<ResumeStore>()(
  persist(
    temporal(
      (set) => ({
        document: sampleResume,

        // Onboarding state
        onboardingComplete: false,
        setOnboardingComplete: (complete: boolean) => set({ onboardingComplete: complete }),

        // Review mode state
        reviewMode: false,
        previousDocument: null as ResumeDocument | null,

        // Bank seed dialog state (ephemeral)
        showSeedDialog: false,
        setShowSeedDialog: (show: boolean) => set({ showSeedDialog: show }),

        setDocument: (doc) => set({ document: doc }),

        updateMetadata: (meta) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              metadata: { ...state.document.metadata, ...meta },
            }),
          })),

        updateSection: (sectionId, updates) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId ? { ...sec, ...updates } : sec
              ),
            }),
          })),

        addSection: (type) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: [
                ...state.document.sections,
                {
                  id: `sec-${nanoid(8)}`,
                  type,
                  title: sectionTitleDefaults[type],
                  order: state.document.sections.length,
                  entries: [],
                  visible: true,
                },
              ],
            }),
          })),

        removeSection: (sectionId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.filter(
                (sec) => sec.id !== sectionId
              ),
            }),
          })),

        addEntry: (sectionId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      entries: [
                        ...sec.entries,
                        {
                          id: `entry-${nanoid(8)}`,
                          title: '',
                          bullets: [],
                          skills: [],
                          visible: true,
                        },
                      ],
                    }
                  : sec
              ),
            }),
          })),

        removeEntry: (sectionId, entryId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      entries: sec.entries.filter((e) => e.id !== entryId),
                    }
                  : sec
              ),
            }),
          })),

        updateEntry: (sectionId, entryId, updates) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      entries: sec.entries.map((e) =>
                        e.id === entryId ? { ...e, ...updates } : e
                      ),
                    }
                  : sec
              ),
            }),
          })),

        addBullet: (sectionId, entryId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      entries: sec.entries.map((e) =>
                        e.id === entryId
                          ? {
                              ...e,
                              bullets: [
                                ...e.bullets,
                                {
                                  id: `bullet-${nanoid(8)}`,
                                  text: '',
                                  visible: true,
                                },
                              ],
                            }
                          : e
                      ),
                    }
                  : sec
              ),
            }),
          })),

        removeBullet: (sectionId, entryId, bulletId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      entries: sec.entries.map((e) =>
                        e.id === entryId
                          ? {
                              ...e,
                              bullets: e.bullets.filter(
                                (b) => b.id !== bulletId
                              ),
                            }
                          : e
                      ),
                    }
                  : sec
              ),
            }),
          })),

        updateBullet: (sectionId, entryId, bulletId, text) =>
          set((state) => {
            // Find the old bullet text for rawLatex sync
            const oldText = state.document.sections
              .find((s) => s.id === sectionId)?.entries
              .find((e) => e.id === entryId)?.bullets
              .find((b) => b.id === bulletId)?.text;

            const updatedDoc = touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) =>
                sec.id === sectionId
                  ? {
                      ...sec,
                      entries: sec.entries.map((e) =>
                        e.id === entryId
                          ? {
                              ...e,
                              bullets: e.bullets.map((b) =>
                                b.id === bulletId ? { ...b, text } : b
                              ),
                            }
                          : e
                      ),
                    }
                  : sec
              ),
            });

            // Sync edit to rawLatex if present (so PDF preview reflects manual edits)
            const rawLatex = (updatedDoc as Record<string, unknown>).rawLatex;
            if (typeof rawLatex === 'string' && oldText && oldText !== text) {
              let latex = rawLatex;
              // Try exact match first
              if (latex.includes(oldText)) {
                latex = latex.replace(oldText, text);
              } else {
                // LaTeX wraps text in commands — try matching with flexible whitespace
                // Escape regex special chars in oldText, then allow flexible whitespace
                const escaped = oldText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const flexPattern = escaped.replace(/\s+/g, '\\s+');
                const regex = new RegExp(flexPattern);
                if (regex.test(latex)) {
                  latex = latex.replace(regex, text);
                }
              }
              if (latex !== rawLatex) {
                (updatedDoc as Record<string, unknown>).rawLatex = latex;
              }
            }

            return { document: updatedDoc };
          }),

        reorderSections: (activeId, overId) =>
          set((state) => {
            const sections = state.document.sections;
            const activeIndex = sections.findIndex((s) => s.id === activeId);
            const overIndex = sections.findIndex((s) => s.id === overId);
            if (activeIndex === -1 || overIndex === -1) return state;

            const reordered = arrayMove(sections, activeIndex, overIndex).map(
              (s, i) => ({ ...s, order: i })
            );
            return {
              document: touchUpdatedAt({ ...state.document, sections: reordered }),
            };
          }),

        reorderEntries: (sectionId, activeId, overId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) => {
                if (sec.id !== sectionId) return sec;
                const activeIndex = sec.entries.findIndex((e) => e.id === activeId);
                const overIndex = sec.entries.findIndex((e) => e.id === overId);
                if (activeIndex === -1 || overIndex === -1) return sec;
                return { ...sec, entries: arrayMove(sec.entries, activeIndex, overIndex) };
              }),
            }),
          })),

        reorderBullets: (sectionId, entryId, activeId, overId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              sections: state.document.sections.map((sec) => {
                if (sec.id !== sectionId) return sec;
                return {
                  ...sec,
                  entries: sec.entries.map((e) => {
                    if (e.id !== entryId) return e;
                    const activeIndex = e.bullets.findIndex((b) => b.id === activeId);
                    const overIndex = e.bullets.findIndex((b) => b.id === overId);
                    if (activeIndex === -1 || overIndex === -1) return e;
                    return { ...e, bullets: arrayMove(e.bullets, activeIndex, overIndex) };
                  }),
                };
              }),
            }),
          })),

        setTemplateId: (templateId) =>
          set((state) => ({
            document: touchUpdatedAt({
              ...state.document,
              templateId,
            }),
          })),

        setReviewMode: (mode) => set({ reviewMode: mode }),

        startReview: (parsedDoc) =>
          set((state) => ({
            previousDocument: state.document,
            document: parsedDoc,
            reviewMode: true,
          })),

        acceptParse: () =>
          set({ reviewMode: false, previousDocument: null, showSeedDialog: true }),

        discardParse: () =>
          set((state) => ({
            document: state.previousDocument ?? state.document,
            reviewMode: false,
            previousDocument: null,
          })),

        resetToSample: () =>
          set({ document: sampleResume, reviewMode: false, previousDocument: null }),
      }),
      {
        limit: 50,
        partialize: (state) => ({
          document: state.document,
        }),
        handleSet: (handleSet) =>
          throttle<typeof handleSet>(handleSet, 500),
      }
    ),
    {
      name: 'resume-forge-storage',
      partialize: (state) => ({ document: state.document, onboardingComplete: state.onboardingComplete }),
      // reviewMode and previousDocument are intentionally excluded from persistence
    }
  )
);
