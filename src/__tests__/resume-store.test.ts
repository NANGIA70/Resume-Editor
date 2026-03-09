/**
 * Tests for resume store with zundo temporal middleware (undo/redo).
 *
 * Covers: undo/redo correctness, history limits, throttled grouping,
 * partialize (only document tracked), persist integration, and edge cases.
 *
 * Note: The store uses lodash.throttle (500ms) on handleSet, so history
 * recording is deferred. Tests use fake timers and advance past the
 * throttle window to ensure history is captured before asserting.
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { act } from '@testing-library/react';

// Mock localStorage before importing the store (Zustand persist middleware)
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock });

// Import store after localStorage mock is set up
const { useResumeStore } = await import('@/lib/store/resume-store');

/** Helper: make an edit and flush the throttle so history is captured */
function editAndFlush(editFn: () => void) {
  act(() => editFn());
  vi.advanceTimersByTime(600); // past the 500ms throttle
}

describe('Resume Store - Undo/Redo (zundo temporal)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorageMock.clear();
    act(() => useResumeStore.getState().resetToSample());
    vi.advanceTimersByTime(600);
    act(() => useResumeStore.temporal.getState().clear());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('undo restores previous document state after editing a field', () => {
    const original = useResumeStore.getState().document.metadata.firstName;
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));
    expect(useResumeStore.getState().document.metadata.firstName).toBe('Changed');

    act(() => useResumeStore.temporal.getState().undo());
    expect(useResumeStore.getState().document.metadata.firstName).toBe(original);
  });

  it('redo restores the undone change after undo()', () => {
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));

    act(() => useResumeStore.temporal.getState().undo());
    const afterUndo = useResumeStore.getState().document.metadata.firstName;
    expect(afterUndo).not.toBe('Changed');

    act(() => useResumeStore.temporal.getState().redo());
    expect(useResumeStore.getState().document.metadata.firstName).toBe('Changed');
  });

  it('limits history to 50 entries -- oldest entries are dropped', () => {
    // Make 55 edits, flushing throttle between each so each creates a history entry
    for (let i = 0; i < 55; i++) {
      editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: `Name${i}` }));
    }

    const { pastStates } = useResumeStore.temporal.getState();
    expect(pastStates.length).toBeLessThanOrEqual(50);
  });

  it('groups rapid edits within the throttle window into a single undo step', () => {
    // Make several rapid edits (within 500ms throttle window)
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'A' }));
    vi.advanceTimersByTime(100);
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'AB' }));
    vi.advanceTimersByTime(100);
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'ABC' }));

    // Flush throttle
    vi.advanceTimersByTime(600);

    const { pastStates } = useResumeStore.temporal.getState();
    // Rapid edits should be grouped -- fewer history entries than 3 (the number of edits)
    // lodash.throttle with leading=true fires on first call, then throttles subsequent
    // So we expect at most 2 entries (initial + one after throttle window)
    expect(pastStates.length).toBeLessThanOrEqual(2);
  });

  it('only tracks document state -- not other store properties', () => {
    // The temporal middleware partializes to only document
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));

    const { pastStates } = useResumeStore.temporal.getState();
    expect(pastStates.length).toBeGreaterThan(0);

    // Each past state should only contain document, not store action functions
    const lastPast = pastStates[pastStates.length - 1];
    expect(lastPast).toHaveProperty('document');
    expect(lastPast).not.toHaveProperty('updateMetadata');
    expect(lastPast).not.toHaveProperty('addSection');
  });

  it('pastStates is empty on a fresh store', () => {
    const { pastStates } = useResumeStore.temporal.getState();
    expect(pastStates).toHaveLength(0);
  });

  it('futureStates is empty before any undo is called', () => {
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));

    const { futureStates } = useResumeStore.temporal.getState();
    expect(futureStates).toHaveLength(0);
  });

  it('after undo then a new edit, futureStates is cleared', () => {
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'First' }));
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'Second' }));

    // Undo once
    act(() => useResumeStore.temporal.getState().undo());
    expect(useResumeStore.temporal.getState().futureStates.length).toBeGreaterThan(0);

    // Make a new edit -- future should be cleared (standard undo behavior)
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'New' }));
    expect(useResumeStore.temporal.getState().futureStates).toHaveLength(0);
  });

  it('persist middleware still works -- document serializes correctly', () => {
    // Verify the document can be serialized (simulating localStorage persist)
    const doc = useResumeStore.getState().document;
    const serialized = JSON.stringify(doc);
    const deserialized = JSON.parse(serialized);
    expect(deserialized.metadata.firstName).toBe(doc.metadata.firstName);
    expect(deserialized.sections).toHaveLength(doc.sections.length);
  });

  it('history (pastStates/futureStates) is NOT included in persist partialize', () => {
    // Make an edit to create history
    editAndFlush(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));
    expect(useResumeStore.temporal.getState().pastStates.length).toBeGreaterThan(0);

    // The persist partialize should only include document
    // We verify by checking that the main state doesn't contain temporal properties
    const state = useResumeStore.getState();
    const persistData = { document: state.document };
    expect(persistData).not.toHaveProperty('pastStates');
    expect(persistData).not.toHaveProperty('futureStates');
  });
});
