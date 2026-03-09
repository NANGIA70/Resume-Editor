/**
 * Tests for useDebouncedCompile hook.
 *
 * Covers debounce timing, rapid edits, abort controller,
 * blob URL management, error handling, and cleanup on unmount.
 */

import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ResumeDocument } from '@/types/resume';

// Minimal mock document for testing
const mockDocument: ResumeDocument = {
  id: 'test-resume',
  metadata: {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
  },
  sections: [],
  templateId: 'classic',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Mock URL.createObjectURL and URL.revokeObjectURL
const mockCreateObjectURL = vi.fn(() => 'blob:test-url');
const mockRevokeObjectURL = vi.fn();
vi.stubGlobal('URL', {
  ...globalThis.URL,
  createObjectURL: mockCreateObjectURL,
  revokeObjectURL: mockRevokeObjectURL,
});

// Import AFTER mocks are in place
import { useDebouncedCompile } from '@/hooks/use-debounced-compile';

/** Helper to flush all pending microtasks (promises) */
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
    vi.advanceTimersByTime(0);
  });
}

describe('useDebouncedCompile', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockFetch.mockReset();
    mockCreateObjectURL.mockReset();
    mockCreateObjectURL.mockReturnValue('blob:test-url');
    mockRevokeObjectURL.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Helper: create a successful PDF response */
  function successResponse() {
    return Promise.resolve({
      ok: true,
      blob: () => Promise.resolve(new Blob(['%PDF'], { type: 'application/pdf' })),
    });
  }

  /** Helper: create an error response */
  function errorResponse(message: string) {
    return Promise.resolve({
      ok: false,
      json: () => Promise.resolve({ error: message }),
    });
  }

  it('does NOT trigger compilation before the 800ms debounce period expires', () => {
    renderHook(() => useDebouncedCompile(mockDocument));

    // Advance 799ms -- not enough
    act(() => {
      vi.advanceTimersByTime(799);
    });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('triggers compilation after the 800ms debounce period expires', async () => {
    mockFetch.mockImplementation(successResponse);

    renderHook(() => useDebouncedCompile(mockDocument));

    // Advance past debounce and flush microtasks
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/compile',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document: mockDocument }),
      })
    );
  });

  it('coalesces rapid edits into a single compilation request', async () => {
    mockFetch.mockImplementation(successResponse);

    const { rerender } = renderHook(
      ({ doc }) => useDebouncedCompile(doc),
      { initialProps: { doc: mockDocument } }
    );

    // Simulate rapid edits: 3 changes within 800ms
    act(() => { vi.advanceTimersByTime(200); });
    rerender({ doc: { ...mockDocument, updatedAt: '2026-01-01T00:00:01Z' } });
    act(() => { vi.advanceTimersByTime(200); });
    rerender({ doc: { ...mockDocument, updatedAt: '2026-01-01T00:00:02Z' } });

    // Wait for debounce to fire from last edit
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
    });

    // Only ONE fetch call, not three
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('aborts in-flight requests when a new edit arrives during compilation', async () => {
    // Track abort calls via the signal
    const abortedSignals: AbortSignal[] = [];

    // First fetch captures the signal and hangs
    mockFetch.mockImplementation((_url: string, init: RequestInit) => {
      if (init?.signal) {
        abortedSignals.push(init.signal);
      }
      return new Promise(() => {}); // hangs forever
    });

    const { rerender } = renderHook(
      ({ doc }) => useDebouncedCompile(doc),
      { initialProps: { doc: mockDocument } }
    );

    // Trigger first compilation
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const firstSignal = abortedSignals[0];
    expect(firstSignal.aborted).toBe(false);

    // New edit arrives -- should abort the in-flight request
    rerender({ doc: { ...mockDocument, updatedAt: '2026-01-01T00:00:01Z' } });
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
    });

    // The first request's signal should now be aborted
    expect(firstSignal.aborted).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('creates a blob URL on success and revokes the previous one', async () => {
    mockCreateObjectURL
      .mockReturnValueOnce('blob:first-url')
      .mockReturnValueOnce('blob:second-url');

    mockFetch.mockImplementation(successResponse);

    const { result, rerender } = renderHook(
      ({ doc }) => useDebouncedCompile(doc),
      { initialProps: { doc: mockDocument } }
    );

    // First compilation
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
      await flushMicrotasks();
      await flushMicrotasks();
    });

    expect(result.current.pdfUrl).toBe('blob:first-url');
    expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);

    // Second compilation (new edit)
    rerender({ doc: { ...mockDocument, updatedAt: '2026-01-01T00:00:01Z' } });
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
      await flushMicrotasks();
      await flushMicrotasks();
    });

    expect(result.current.pdfUrl).toBe('blob:second-url');
    expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:first-url');
  });

  it('sets error state on non-abort fetch error', async () => {
    mockFetch.mockImplementation(() => errorResponse('LaTeX compilation failed'));

    const { result } = renderHook(() => useDebouncedCompile(mockDocument));

    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
      await flushMicrotasks();
      await flushMicrotasks();
    });

    expect(result.current.error).toBe('LaTeX compilation failed');
    expect(result.current.pdfUrl).toBeNull();
  });

  it('silently ignores AbortError without setting error state', async () => {
    mockFetch.mockImplementation(() => {
      const err = new DOMException('The operation was aborted', 'AbortError');
      return Promise.reject(err);
    });

    const { result } = renderHook(() => useDebouncedCompile(mockDocument));

    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
      await flushMicrotasks();
    });

    expect(result.current.error).toBeNull();
  });

  it('cancels debounced timer and aborts in-flight requests on unmount', async () => {
    mockFetch.mockImplementation(() => new Promise(() => {}));

    const { unmount } = renderHook(() => useDebouncedCompile(mockDocument));

    // Start compilation
    await act(async () => {
      vi.advanceTimersByTime(800);
      await flushMicrotasks();
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Unmount should clean up
    unmount();

    // Verify no additional fetch calls happen after unmount
    act(() => {
      vi.advanceTimersByTime(1600);
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
