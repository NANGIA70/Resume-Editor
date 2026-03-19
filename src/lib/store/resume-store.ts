'use client';

/**
 * Zustand store for ResumeDocument state with undo/redo support
 * via zundo temporal middleware.
 *
 * The store is an in-memory working copy. Persistence is handled
 * by the useAutoSave hook which debounces PUT requests to the
 * /api/resumes/[id] endpoint.
 *
 * Provides all CRUD operations for the resume document including
 * metadata, sections, entries, and bullets. Initializes with the
 * sample resume fixture as a default (overwritten on editor mount).
 */

import { create } from 'zustand';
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
  updateRawLatex: (rawLatex: string) => void;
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
  // IMPORTANT: spread preserves rawLatex — never strip it
  return { ...doc, updatedAt: new Date().toISOString() };
}

export const useResumeStore = create<ResumeStore>()(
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
          set((state) => {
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
            });

            // Patch rawLatex: insert new bullet after the last bullet of this entry
            const rawLatex = (updatedDoc as unknown as Record<string, unknown>).rawLatex;
            if (typeof rawLatex === 'string') {
              const entry = state.document.sections
                .find((s) => s.id === sectionId)?.entries
                .find((e) => e.id === entryId);
              const lastBullet = entry?.bullets.filter((b) => b.visible).slice(-1)[0];
              if (lastBullet?.text) {
                const escapedText = lastBullet.text.slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                // Match both \item and \resumeItem{...} formats
                const regex = new RegExp(`([^\\n]*(?:\\\\item|\\\\resumeItem\\{)[^\\n]*${escapedText}[^\\n]*)`, 'm');
                const match = regex.exec(rawLatex as string);
                if (match) {
                  const insertPos = (match.index ?? 0) + match[0].length;
                  // Detect which format is used and insert matching format
                  const usesResumeItem = /\\resumeItem\{/.test(rawLatex as string);
                  const newItem = usesResumeItem ? '\n    \\resumeItem{ }' : '\n  \\item ';
                  const patched = (rawLatex as string).slice(0, insertPos) + newItem + (rawLatex as string).slice(insertPos);
                  (updatedDoc as unknown as Record<string, string>).rawLatex = patched;
                }
              }
            }

            return { document: updatedDoc };
          }),

        removeBullet: (sectionId, entryId, bulletId) =>
          set((state) => {
            // Find the bullet text before removing (for rawLatex patching)
            const bulletText = state.document.sections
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
                              bullets: e.bullets.filter(
                                (b) => b.id !== bulletId
                              ),
                            }
                          : e
                      ),
                    }
                  : sec
              ),
            });

            // Patch rawLatex: remove the bullet line containing this bullet's text
            const rawLatex = (updatedDoc as unknown as Record<string, unknown>).rawLatex;
            if (typeof rawLatex === 'string' && bulletText) {
              const escapedText = bulletText.slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              // Match both \item and \resumeItem{...} formats
              const regex = new RegExp(`[ \t]*(?:\\\\item|\\\\resumeItem\\{)[^\\n]*${escapedText}[^\\n]*\\n?`, 'm');
              const patched = (rawLatex as string).replace(regex, '');
              if (patched !== rawLatex) {
                (updatedDoc as unknown as Record<string, string>).rawLatex = patched;
              }
            }

            return { document: updatedDoc };
          }),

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
            const rawLatex = (updatedDoc as unknown as Record<string, unknown>).rawLatex;
            if (typeof rawLatex === 'string' && oldText && oldText !== text) {
              let latex = rawLatex;
              let replaced = false;

              // Strategy 1: exact substring match
              if (latex.includes(oldText)) {
                latex = latex.replace(oldText, text);
                replaced = true;
              }

              // Strategy 2: the text might have LaTeX escapes (e.g., \% instead of %)
              if (!replaced) {
                // Try with common LaTeX escape differences
                const latexEscaped = oldText
                  .replace(/%/g, '\\%')
                  .replace(/&/g, '\\&')
                  .replace(/_/g, '\\_')
                  .replace(/#/g, '\\#')
                  .replace(/\$/g, '\\$');
                if (latexEscaped !== oldText && latex.includes(latexEscaped)) {
                  const newTextEscaped = text
                    .replace(/%/g, '\\%')
                    .replace(/&/g, '\\&')
                    .replace(/_/g, '\\_')
                    .replace(/#/g, '\\#')
                    .replace(/\$/g, '\\$');
                  latex = latex.replace(latexEscaped, newTextEscaped);
                  replaced = true;
                }
              }

              // Strategy 3: flexible whitespace + first N words match
              // Find the first 6 words of oldText and locate them in LaTeX
              if (!replaced) {
                const firstWords = oldText.split(/\s+/).slice(0, 6).join(' ');
                if (firstWords.length >= 15) {
                  // Escape for regex
                  const escaped = firstWords.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  const pattern = escaped.replace(/\s+/g, '[\\s~]+');
                  const regex = new RegExp(pattern);
                  const match = regex.exec(latex);
                  if (match) {
                    // Found the start — now find the end of this line/item
                    const startPos = match.index;
                    // Look for the end: next \resumeItem, \end{, newline+\, or }
                    const afterMatch = latex.slice(startPos);
                    // Find where this bullet ends in the LaTeX
                    const endPatterns = [/\n\s*\\resumeItem/, /\n\s*\\end\{/, /\}\s*\n/];
                    let endPos = afterMatch.length;
                    for (const ep of endPatterns) {
                      const em = ep.exec(afterMatch);
                      if (em && em.index > 0 && em.index < endPos) {
                        endPos = em.index;
                      }
                    }
                    const oldLatexText = afterMatch.slice(0, endPos);
                    // Replace, preserving any leading \resumeItem{ or \item prefix
                    const prefixMatch = oldLatexText.match(/^(\\resumeItem\{|\\item\s*)/);
                    const prefix = prefixMatch ? prefixMatch[1] : '';
                    const suffix = prefix === '\\resumeItem{' ? '}' : '';
                    const newLatexText = prefix + text + suffix;
                    latex = latex.slice(0, startPos) + newLatexText + latex.slice(startPos + endPos);
                    replaced = true;
                  }
                }
              }

              if (replaced) {
                (updatedDoc as unknown as Record<string, unknown>).rawLatex = latex;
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

        updateRawLatex: (rawLatex) =>
          set((state) => {
            const updatedDoc = touchUpdatedAt({ ...state.document });
            (updatedDoc as unknown as Record<string, unknown>).rawLatex = rawLatex;
            return { document: updatedDoc };
          }),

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
    )
);
