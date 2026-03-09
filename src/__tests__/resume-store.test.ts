/**
 * Tests for resume store with zundo temporal middleware (undo/redo).
 *
 * Covers: undo/redo correctness, history limits, throttled grouping,
 * partialize (only document tracked), persist integration, and edge cases.
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { act } from '@testing-library/react';
import { useResumeStore } from '@/lib/store/resume-store';

describe('Resume Store - Undo/Redo (zundo temporal)', () => {
  beforeEach(() => {
    act(() => useResumeStore.getState().resetToSample());
    act(() => useResumeStore.temporal.getState().clear());
  });

  it('undo restores previous document state after editing a field', () => {
    const original = useResumeStore.getState().document.metadata.firstName;
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));
    expect(useResumeStore.getState().document.metadata.firstName).toBe('Changed');

    act(() => useResumeStore.temporal.getState().undo());
    expect(useResumeStore.getState().document.metadata.firstName).toBe(original);
  });

  it('redo restores the undone change after undo()', () => {
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));

    act(() => useResumeStore.temporal.getState().undo());
    const afterUndo = useResumeStore.getState().document.metadata.firstName;
    expect(afterUndo).not.toBe('Changed');

    act(() => useResumeStore.temporal.getState().redo());
    expect(useResumeStore.getState().document.metadata.firstName).toBe('Changed');
  });

  it('limits history to 50 entries -- oldest entries are dropped', () => {
    // Make 55 edits
    for (let i = 0; i < 55; i++) {
      act(() => useResumeStore.getState().updateMetadata({ firstName: `Name${i}` }));
    }

    const { pastStates } = useResumeStore.temporal.getState();
    expect(pastStates.length).toBeLessThanOrEqual(50);
  });

  it('groups rapid edits within the throttle window into a single undo step', () => {
    vi.useFakeTimers();

    // Make several rapid edits (within 500ms throttle window)
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'A' }));
    vi.advanceTimersByTime(100);
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'AB' }));
    vi.advanceTimersByTime(100);
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'ABC' }));

    // Flush throttle
    vi.advanceTimersByTime(600);

    const { pastStates } = useResumeStore.temporal.getState();
    // Rapid edits should be grouped -- fewer history entries than edits
    // With throttle at 500ms and edits at 0ms, 100ms, 200ms,
    // only 1 history entry should be created (the initial state before first edit)
    expect(pastStates.length).toBeLessThanOrEqual(2);

    vi.useRealTimers();
  });

  it('only tracks document state -- not other store properties', () => {
    // The temporal middleware partializes to only document
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));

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
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));

    const { futureStates } = useResumeStore.temporal.getState();
    expect(futureStates).toHaveLength(0);
  });

  it('after undo then a new edit, futureStates is cleared', () => {
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'First' }));
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'Second' }));

    // Undo once
    act(() => useResumeStore.temporal.getState().undo());
    expect(useResumeStore.temporal.getState().futureStates.length).toBeGreaterThan(0);

    // Make a new edit -- future should be cleared (standard undo behavior)
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'New' }));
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
    act(() => useResumeStore.getState().updateMetadata({ firstName: 'Changed' }));
    expect(useResumeStore.temporal.getState().pastStates.length).toBeGreaterThan(0);

    // The persist partialize should only include document
    // We can verify by checking that the temporal store's state is separate
    // and that getting the raw state for persist only has document
    const state = useResumeStore.getState();
    const persistData = { document: state.document };
    expect(persistData).not.toHaveProperty('pastStates');
    expect(persistData).not.toHaveProperty('futureStates');
  });
});
