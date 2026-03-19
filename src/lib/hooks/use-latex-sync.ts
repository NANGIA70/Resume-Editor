'use client';

/**
 * useLatexSync - Detects structural changes to rawLatex resumes and
 * sends patch requests to Claude for updated LaTeX.
 *
 * Uses Zustand subscribe() to detect bullet count changes in the store,
 * then calls POST /api/resumes/[id]/patch-latex to get Claude-edited
 * rawLatex that preserves the original formatting.
 *
 * This hook does NOT block the UI -- the editor remains interactive
 * while Claude processes the patch in the background.
 *
 * Pattern: subscribe to store mutations (same as useAutoSave) rather
 * than requiring every form component to call patchLatex manually.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useResumeStore } from '@/lib/store/resume-store';
import type { ResumeDocument, ResumeSection } from '@/types/resume';

export type LatexSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

/** Describes a structural edit for the patch-latex endpoint */
interface LatexEdit {
  type: 'add' | 'remove';
  entryTitle: string;
  bulletText?: string;
  afterBulletText?: string;
}

/** Count total bullets per entry across all sections */
function buildBulletSnapshot(doc: ResumeDocument): Map<string, number> {
  const map = new Map<string, number>();
  for (const section of doc.sections) {
    for (const entry of section.entries) {
      map.set(entry.id, entry.bullets.length);
    }
  }
  return map;
}

/** Find the entry title by entry ID across all sections */
function findEntryTitle(sections: ResumeSection[], entryId: string): string {
  for (const section of sections) {
    const entry = section.entries.find((e) => e.id === entryId);
    if (entry) return entry.title || section.title || 'Untitled';
  }
  return 'Untitled';
}

/** Find entry by ID across all sections */
function findEntry(sections: ResumeSection[], entryId: string) {
  for (const section of sections) {
    const entry = section.entries.find((e) => e.id === entryId);
    if (entry) return entry;
  }
  return null;
}

export function useLatexSync(resumeId: string) {
  const [status, setStatus] = useState<LatexSyncStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Snapshot of bullet counts to detect structural changes
  const bulletSnapshot = useRef<Map<string, number>>(new Map());
  // Track whether the hook has received the initial document load
  const initialized = useRef(false);
  // Abort controller for in-flight requests
  const abortRef = useRef<AbortController | null>(null);
  // Timer for resetting status to idle
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Send a patch request to the API */
  const patchLatex = useCallback(
    async (edit: LatexEdit) => {
      const doc = useResumeStore.getState().document;
      const rawLatex = (doc as unknown as Record<string, unknown>).rawLatex;

      // Only patch if the document has rawLatex
      if (typeof rawLatex !== 'string') return;

      // Cancel any in-flight request
      if (abortRef.current) {
        abortRef.current.abort();
      }
      abortRef.current = new AbortController();

      // Clear status timer
      if (statusTimer.current) {
        clearTimeout(statusTimer.current);
        statusTimer.current = null;
      }

      setStatus('syncing');
      setError(null);

      try {
        const res = await fetch(`/api/resumes/${resumeId}/patch-latex`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawLatex, edit }),
          signal: abortRef.current.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error || `Patch failed (${res.status})`);
        }

        const result = await res.json();

        if (result.rawLatex) {
          // Update the rawLatex in the Zustand store
          useResumeStore.getState().updateRawLatex(result.rawLatex);
        }

        setStatus('synced');
        // Revert to idle after 3 seconds
        statusTimer.current = setTimeout(() => {
          setStatus('idle');
          statusTimer.current = null;
        }, 3000);
      } catch (err) {
        // Don't set error state for aborted requests
        if (err instanceof Error && err.name === 'AbortError') return;

        console.error('[latex-sync] Patch failed:', err);
        setError(err instanceof Error ? err.message : 'Patch failed');
        setStatus('error');
      }
    },
    [resumeId]
  );

  // Subscribe to store changes and detect structural edits
  useEffect(() => {
    const unsubscribe = useResumeStore.subscribe(
      (state, prevState) => {
        if (state.document === prevState.document) return;

        // Skip the initial setDocument call from the editor page
        if (!initialized.current) {
          initialized.current = true;
          bulletSnapshot.current = buildBulletSnapshot(state.document);
          return;
        }

        // Only care about rawLatex documents
        const rawLatex = (state.document as unknown as Record<string, unknown>).rawLatex;
        if (typeof rawLatex !== 'string') return;

        const prevSnapshot = bulletSnapshot.current;
        const newSnapshot = buildBulletSnapshot(state.document);

        // Detect bullet count changes
        for (const [entryId, newCount] of newSnapshot) {
          const prevCount = prevSnapshot.get(entryId) ?? 0;

          if (newCount > prevCount) {
            // Bullet added
            const entryTitle = findEntryTitle(state.document.sections, entryId);
            const entry = findEntry(state.document.sections, entryId);
            // The last visible bullet before the new one
            const visibleBullets = entry?.bullets.filter((b) => b.visible) ?? [];
            const afterBullet = visibleBullets.length > 1
              ? visibleBullets[visibleBullets.length - 2]
              : null;

            patchLatex({
              type: 'add',
              entryTitle,
              afterBulletText: afterBullet?.text || undefined,
            });
            break; // One patch at a time
          }

          if (newCount < prevCount) {
            // Bullet removed -- find which bullet was removed
            const prevEntry = findEntry(prevState.document.sections, entryId);
            const currEntry = findEntry(state.document.sections, entryId);
            const currBulletIds = new Set(currEntry?.bullets.map((b) => b.id) ?? []);
            const removedBullet = prevEntry?.bullets.find((b) => !currBulletIds.has(b.id));

            const entryTitle = findEntryTitle(state.document.sections, entryId);

            patchLatex({
              type: 'remove',
              entryTitle,
              bulletText: removedBullet?.text || '',
            });
            break; // One patch at a time
          }
        }

        // Also detect entry removal (all bullets gone because entry removed)
        for (const [entryId] of prevSnapshot) {
          if (!newSnapshot.has(entryId)) {
            // Entry was removed entirely -- the rawLatex needs patching
            // but this is handled by the compile fallback for now.
            // Could be extended in the future.
          }
        }

        // Update snapshot
        bulletSnapshot.current = newSnapshot;
      }
    );

    return () => {
      unsubscribe();
      if (abortRef.current) abortRef.current.abort();
      if (statusTimer.current) clearTimeout(statusTimer.current);
    };
  }, [patchLatex]);

  return { status, error, isSyncing: status === 'syncing', patchLatex };
}
