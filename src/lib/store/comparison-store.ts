'use client';

/**
 * Zustand store for resume comparison state.
 *
 * Manages left/right document loading, diff computation, and cherry-pick
 * operations for the /compare page.
 *
 * Ephemeral (not persisted) -- resets on page reload.
 */

import { create } from 'zustand';
import type { ResumeDocument } from '@/types/resume';
import type { BulletComparison } from '@/types/lineage';
import { diffResumeDocuments } from '@/lib/ai/diff-engine';

export interface UndoEntry {
  targetId: string;
  previousDoc: ResumeDocument;
  direction: 'left-to-right' | 'right-to-left';
  bulletIndex: number;
}

export interface ComparisonStore {
  leftId: string | null;
  rightId: string | null;
  leftDoc: ResumeDocument | null;
  rightDoc: ResumeDocument | null;
  leftName: string | null;
  rightName: string | null;
  leftAtsScore: number | null;
  rightAtsScore: number | null;
  diffs: BulletComparison[];
  loading: boolean;
  error: string | null;
  cherryPickingIndex: number | null;
  undoStack: UndoEntry[];
  undoing: boolean;

  // Actions
  loadComparison: (leftId: string, rightId: string) => Promise<void>;
  cherryPick: (
    direction: 'left-to-right' | 'right-to-left',
    bulletIndex: number
  ) => Promise<void>;
  undoCherryPick: () => Promise<void>;
  clear: () => void;
}

async function fetchResume(id: string) {
  const res = await fetch(`/api/resumes/${id}`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: 'Fetch failed' }));
    throw new Error(data.error ?? `Failed to load resume ${id}`);
  }
  return res.json();
}

export const useComparisonStore = create<ComparisonStore>((set, get) => ({
  leftId: null,
  rightId: null,
  leftDoc: null,
  rightDoc: null,
  leftName: null,
  rightName: null,
  leftAtsScore: null,
  rightAtsScore: null,
  diffs: [],
  loading: false,
  error: null,
  cherryPickingIndex: null,
  undoStack: [],
  undoing: false,

  loadComparison: async (leftId: string, rightId: string) => {
    set({ loading: true, error: null, leftId, rightId });

    try {
      const [leftRow, rightRow] = await Promise.all([
        fetchResume(leftId),
        fetchResume(rightId),
      ]);

      const leftDoc: ResumeDocument =
        typeof leftRow.documentJson === 'string'
          ? JSON.parse(leftRow.documentJson)
          : leftRow.documentJson;

      const rightDoc: ResumeDocument =
        typeof rightRow.documentJson === 'string'
          ? JSON.parse(rightRow.documentJson)
          : rightRow.documentJson;

      const diffs = diffResumeDocuments(leftDoc, rightDoc);

      set({
        leftDoc,
        rightDoc,
        leftName: leftRow.name ?? 'Left Resume',
        rightName: rightRow.name ?? 'Right Resume',
        leftAtsScore: leftRow.atsScore ?? null,
        rightAtsScore: rightRow.atsScore ?? null,
        diffs,
        loading: false,
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Comparison failed',
      });
    }
  },

  cherryPick: async (direction, bulletIndex) => {
    const { diffs, leftId, rightId, leftDoc, rightDoc, undoStack } = get();
    const comparison = diffs[bulletIndex];
    if (!comparison || !leftDoc || !rightDoc || !leftId || !rightId) return;

    set({ cherryPickingIndex: bulletIndex });

    try {
      // Snapshot the target document before modification for undo
      const targetDocForSnapshot =
        direction === 'left-to-right' ? rightDoc : leftDoc;
      const snapshot: ResumeDocument = {
        ...targetDocForSnapshot,
        sections: JSON.parse(JSON.stringify(targetDocForSnapshot.sections)),
      };
      const targetId =
        direction === 'left-to-right' ? rightId : leftId;
      const newStack = [
        ...undoStack,
        { targetId, previousDoc: snapshot, direction, bulletIndex },
      ];
      // Cap at 10 entries
      if (newStack.length > 10) newStack.shift();
      set({ undoStack: newStack });
      const sourceText =
        direction === 'left-to-right'
          ? comparison.leftBullet
          : comparison.rightBullet;
      const targetDoc =
        direction === 'left-to-right' ? { ...rightDoc } : { ...leftDoc };

      if (!sourceText) return;

      // Find and update the target bullet in the document
      const updatedSections = targetDoc.sections.map((section) => ({
        ...section,
        entries: section.entries.map((entry) => ({
          ...entry,
          bullets: entry.bullets.map((bullet) => {
            // Match by section title + entry title + bullet text
            const targetBullet =
              direction === 'left-to-right'
                ? comparison.rightBullet
                : comparison.leftBullet;
            if (
              section.title === comparison.sectionTitle &&
              entry.title === comparison.entryTitle &&
              bullet.text === targetBullet
            ) {
              return { ...bullet, text: sourceText };
            }
            // Handle case where target is null (added/removed) -- add new bullet
            return bullet;
          }),
        })),
      }));

      const updatedDoc = { ...targetDoc, sections: updatedSections };

      // Save via API
      await fetch(`/api/resumes/${targetId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentJson: JSON.stringify(updatedDoc),
        }),
      });

      // Recompute diffs
      const newLeftDoc = direction === 'right-to-left' ? updatedDoc : leftDoc;
      const newRightDoc = direction === 'left-to-right' ? updatedDoc : rightDoc;
      const newDiffs = diffResumeDocuments(newLeftDoc, newRightDoc);

      set({
        leftDoc: newLeftDoc,
        rightDoc: newRightDoc,
        diffs: newDiffs,
        cherryPickingIndex: null,
      });
    } catch {
      set({ cherryPickingIndex: null });
    }
  },

  undoCherryPick: async () => {
    const { undoStack, leftId, rightId, leftDoc, rightDoc } = get();
    if (undoStack.length === 0 || !leftDoc || !rightDoc) return;

    const newStack = [...undoStack];
    const entry = newStack.pop()!;
    set({ undoStack: newStack, undoing: true });

    try {
      // Restore previous document via API
      await fetch(`/api/resumes/${entry.targetId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentJson: JSON.stringify(entry.previousDoc),
        }),
      });

      // Update local state with restored document
      const isLeftTarget = entry.targetId === leftId;
      const newLeftDoc = isLeftTarget ? entry.previousDoc : leftDoc;
      const newRightDoc = isLeftTarget ? rightDoc : entry.previousDoc;
      const newDiffs = diffResumeDocuments(newLeftDoc, newRightDoc);

      set({
        leftDoc: newLeftDoc,
        rightDoc: newRightDoc,
        diffs: newDiffs,
        undoing: false,
      });
    } catch {
      // Restore the entry on failure so user can retry
      set({ undoStack: [...get().undoStack, entry], undoing: false });
    }
  },

  clear: () => {
    set({
      leftId: null,
      rightId: null,
      leftDoc: null,
      rightDoc: null,
      leftName: null,
      rightName: null,
      leftAtsScore: null,
      rightAtsScore: null,
      diffs: [],
      loading: false,
      error: null,
      cherryPickingIndex: null,
      undoStack: [],
      undoing: false,
    });
  },
}));
