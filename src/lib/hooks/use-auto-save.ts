'use client';

/**
 * useAutoSave - Debounced auto-save hook for the resume editor.
 *
 * Watches the Zustand resume store for document changes via subscribe(),
 * then debounces a PUT /api/resumes/[id] call after 2 seconds of inactivity.
 *
 * CRITICAL: Reads document from useResumeStore.getState() inside the debounce
 * callback to avoid stale closure issues (see 08-RESEARCH.md Pitfall 1).
 *
 * Also includes:
 * - beforeunload warning when a save is pending
 * - ATS score inclusion from analysis store when available
 * - Cleanup (debounce cancel + listener removal) on unmount
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import debounce from 'lodash.debounce';
import { useResumeStore } from '@/lib/store/resume-store';
import { useAnalysisStore } from '@/lib/store/analysis-store';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useAutoSave(resumeId: string) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const pendingSave = useRef(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track whether the hook has received the initial document load
  // so we don't auto-save the default/sample state on mount
  const initialized = useRef(false);

  // Stable debounced save function that reads fresh state from getState()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(async () => {
      // Read fresh state to avoid stale closure (Pitfall 1)
      const document = useResumeStore.getState().document;
      const atsResult = useAnalysisStore.getState().atsResult;

      pendingSave.current = true;
      setStatus('saving');

      // Clear any "saved" fade timer
      if (savedTimer.current) {
        clearTimeout(savedTimer.current);
        savedTimer.current = null;
      }

      try {
        const body: Record<string, unknown> = {
          documentJson: JSON.stringify(document),
        };

        // Include ATS score if available
        if (atsResult && typeof atsResult.score === 'number') {
          body.atsScore = atsResult.score;
        }

        const res = await fetch(`/api/resumes/${resumeId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          throw new Error(`Save failed (${res.status})`);
        }

        pendingSave.current = false;
        setStatus('saved');

        // Revert to idle after 3 seconds of no further changes
        savedTimer.current = setTimeout(() => {
          setStatus('idle');
          savedTimer.current = null;
        }, 3000);
      } catch {
        pendingSave.current = false;
        setStatus('error');
      }
    }, 2000),
    [resumeId]
  );

  // Subscribe to Zustand store changes (not React re-renders)
  useEffect(() => {
    const unsubscribe = useResumeStore.subscribe(
      (state, prevState) => {
        // Only save if document actually changed (reference equality)
        if (state.document !== prevState.document) {
          // Skip the initial setDocument call from the editor page fetch
          if (!initialized.current) {
            initialized.current = true;
            return;
          }
          debouncedSave();
        }
      }
    );

    return () => {
      unsubscribe();
      debouncedSave.cancel();
      if (savedTimer.current) {
        clearTimeout(savedTimer.current);
      }
    };
  }, [debouncedSave]);

  // beforeunload warning when save is pending
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (pendingSave.current) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // Flush: cancel debounce timer and immediately save current state.
  // Used by editor tabs to ensure data is saved before switching/closing tabs.
  const flush = useCallback(async () => {
    debouncedSave.cancel();
    // Only flush if there was an initialization (i.e., we've loaded a document)
    if (!initialized.current) return;
    debouncedSave.flush();
  }, [debouncedSave]);

  return { status, flush };
}
