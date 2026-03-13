'use client';

/**
 * Custom hook for debounced PDF compilation.
 *
 * Subscribes to document changes and triggers compilation via /api/compile
 * after an 800ms debounce period. Manages AbortController for in-flight
 * request cancellation and blob URLs for memory-safe PDF rendering.
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import debounce from 'lodash.debounce';
import type { ResumeDocument } from '@/types/resume';

export interface UseDebouncedCompileResult {
  /** Blob URL for the compiled PDF, or null if not yet compiled */
  pdfUrl: string | null;
  /** Whether a compilation request is currently in-flight */
  isCompiling: boolean;
  /** Error message from the last failed compilation, or null */
  error: string | null;
  /** Manually trigger a compilation for a given document */
  compile: (doc: ResumeDocument) => void;
}

export function useDebouncedCompile(
  document: ResumeDocument,
  debounceMs: number = 800
): UseDebouncedCompileResult {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const prevUrlRef = useRef<string | null>(null);

  const doCompile = useCallback(async (doc: ResumeDocument) => {
    // Abort any in-flight request
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      setIsCompiling(true);
      setError(null);
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document: doc }),
        signal: abortRef.current.signal,
      });

      if (res.ok) {
        const blob = await res.blob();
        const newUrl = URL.createObjectURL(blob);
        // Revoke previous blob URL to prevent memory leak
        if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
        prevUrlRef.current = newUrl;
        setPdfUrl(newUrl);
      } else {
        const data = await res.json().catch(() => ({ error: 'Compilation failed' }));
        setError(data.error || 'Compilation failed');
      }
    } catch (err) {
      // Silently ignore abort errors
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Compilation failed');
    } finally {
      setIsCompiling(false);
    }
  }, []);

  const debouncedCompile = useMemo(
    () => debounce(doCompile, debounceMs),
    [doCompile, debounceMs]
  );

  // Trigger debounced compilation when document changes
  // Use updatedAt as additional change signal since deep object comparison isn't reliable
  useEffect(() => {
    debouncedCompile(document);
    return () => debouncedCompile.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document, document.updatedAt, debouncedCompile]);

  // Cleanup on unmount: cancel timers, abort requests, revoke URLs
  useEffect(() => {
    return () => {
      debouncedCompile.cancel();
      abortRef.current?.abort();
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, [debouncedCompile]);

  return { pdfUrl, isCompiling, error, compile: doCompile };
}
