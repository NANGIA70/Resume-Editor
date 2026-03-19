/**
 * Tests for Zustand resume store configuration.
 *
 * Verifies that the resume store no longer uses persist middleware
 * (persistence moved to DB via useAutoSave hook in plan 08-03)
 * and that the temporal (undo/redo) middleware is still functional.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';

describe('Zustand resume store (no persist, temporal only)', () => {
  beforeEach(() => {
    // Clear any cached modules to get fresh store state
    vi.resetModules();
  });

  it('store does NOT have persist API (localStorage removed)', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    // Zustand persist stores expose a .persist property
    // Our store should NOT have it since persist middleware was removed
    expect((useResumeStore as Record<string, unknown>).persist).toBeUndefined();
  });

  it('store still has temporal (undo/redo) support', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    // Temporal middleware adds temporal property to the store
    expect(useResumeStore.temporal).toBeDefined();
    expect(useResumeStore.temporal.getState).toBeDefined();
  });

  it('store initializes with sampleResume document', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    const { sampleResume } = await import('@/lib/resume/fixtures');
    const doc = useResumeStore.getState().document;
    expect(doc).toEqual(sampleResume);
  });

  it('setDocument replaces the document in-memory', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    const newDoc = {
      ...useResumeStore.getState().document,
      metadata: {
        ...useResumeStore.getState().document.metadata,
        firstName: 'Test',
        lastName: 'User',
      },
    };

    act(() => {
      useResumeStore.getState().setDocument(newDoc);
    });

    expect(useResumeStore.getState().document.metadata.firstName).toBe('Test');
    expect(useResumeStore.getState().document.metadata.lastName).toBe('User');
  });
});
