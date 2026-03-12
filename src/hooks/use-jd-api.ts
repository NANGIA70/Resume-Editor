'use client';

/**
 * React hooks for JD (Job Description) CRUD API calls.
 *
 * Provides useCreateJd, useLoadJds, useDeleteJd, and useAnalyzeJd
 * with loading/error state management and AbortController cleanup.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import type { JobDescription } from '@/types/job-description';

// ─── useCreateJd ──────────────────────────────────────────────

export interface UseCreateJdResult {
  createJd: (data: {
    label: string;
    content: string;
    companyName?: string;
    roleTitle?: string;
    url?: string;
  }) => Promise<JobDescription | null>;
  isCreating: boolean;
  error: string | null;
}

export function useCreateJd(): UseCreateJdResult {
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const createJd = useCallback(
    async (data: {
      label: string;
      content: string;
      companyName?: string;
      roleTitle?: string;
      url?: string;
    }): Promise<JobDescription | null> => {
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setIsCreating(true);
      setError(null);

      try {
        const res = await fetch('/api/jd', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          signal: abortRef.current.signal,
        });

        const json = await res.json();

        if (!res.ok) {
          setError(json.error || 'Failed to create job description');
          return null;
        }

        return json as JobDescription;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return null;
        const msg = err instanceof Error ? err.message : 'Failed to create job description';
        setError(msg);
        return null;
      } finally {
        setIsCreating(false);
      }
    },
    []
  );

  return { createJd, isCreating, error };
}

// ─── useLoadJds ───────────────────────────────────────────────

export interface UseLoadJdsResult {
  jds: JobDescription[];
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useLoadJds(): UseLoadJdsResult {
  const [jds, setJds] = useState<JobDescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    fetch('/api/jd', { signal: abortRef.current.signal })
      .then(async (res) => {
        if (!res.ok) {
          const json = await res.json().catch(() => ({ error: 'Failed to load JDs' }));
          setError(json.error || 'Failed to load JDs');
          return;
        }
        const data = await res.json();
        setJds(data as JobDescription[]);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load JDs');
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      abortRef.current?.abort();
    };
  }, [refreshKey]);

  return { jds, isLoading, error, refresh };
}

// ─── useDeleteJd ──────────────────────────────────────────────

export interface UseDeleteJdResult {
  deleteJd: (id: string) => Promise<boolean>;
  isDeleting: boolean;
  error: string | null;
}

export function useDeleteJd(): UseDeleteJdResult {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const deleteJd = useCallback(async (id: string): Promise<boolean> => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setIsDeleting(true);
    setError(null);

    try {
      const res = await fetch(`/api/jd/${id}`, {
        method: 'DELETE',
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({ error: 'Failed to delete' }));
        setError(json.error || 'Failed to delete');
        return false;
      }

      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return false;
      setError(err instanceof Error ? err.message : 'Failed to delete');
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, []);

  return { deleteJd, isDeleting, error };
}

// ─── useAnalyzeJd ─────────────────────────────────────────────

export interface UseAnalyzeJdResult {
  analyzeJd: (id: string) => Promise<JobDescription | null>;
  isAnalyzing: boolean;
  error: string | null;
}

export function useAnalyzeJd(): UseAnalyzeJdResult {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const analyzeJd = useCallback(async (id: string): Promise<JobDescription | null> => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setIsAnalyzing(true);
    setError(null);

    try {
      const res = await fetch(`/api/jd/${id}/analyze`, {
        method: 'POST',
        signal: abortRef.current.signal,
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Analysis failed');
        return null;
      }

      return json as JobDescription;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      setError(err instanceof Error ? err.message : 'Analysis failed');
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  return { analyzeJd, isAnalyzing, error };
}
