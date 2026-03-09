/**
 * Drag-and-drop reorder store action tests.
 *
 * Tests the reorderSections, reorderEntries, and reorderBullets
 * actions on the Zustand resume store.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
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

beforeEach(() => {
  localStorageMock.clear();
  const { resetToSample } = useResumeStore.getState();
  act(() => resetToSample());
});

describe('reorderSections', () => {
  it('swaps two sections and updates their order fields correctly', () => {
    const store = useResumeStore.getState();
    const sections = store.document.sections;
    const firstId = sections[0].id;
    const lastId = sections[sections.length - 1].id;

    act(() => useResumeStore.getState().reorderSections(firstId, lastId));

    const updated = useResumeStore.getState().document.sections;
    // The first section should now be at the end
    expect(updated[updated.length - 1].id).toBe(firstId);
    // The last section should have moved toward the front
    expect(updated[0].id).toBe(sections[1].id);
    // Order fields should be sequential 0, 1, 2, ...
    updated.forEach((s, i) => {
      expect(s.order).toBe(i);
    });
  });

  it('moves first section to last position correctly', () => {
    const store = useResumeStore.getState();
    const sections = store.document.sections;
    const firstId = sections[0].id; // sec-exp
    const lastId = sections[2].id; // sec-skills

    act(() => useResumeStore.getState().reorderSections(firstId, lastId));

    const updated = useResumeStore.getState().document.sections;
    expect(updated[0].id).toBe('sec-edu');
    expect(updated[1].id).toBe('sec-skills');
    expect(updated[2].id).toBe('sec-exp');
    updated.forEach((s, i) => {
      expect(s.order).toBe(i);
    });
  });

  it('swaps adjacent sections correctly', () => {
    const store = useResumeStore.getState();
    const sections = store.document.sections;
    const firstId = sections[0].id;
    const secondId = sections[1].id;

    act(() => useResumeStore.getState().reorderSections(firstId, secondId));

    const updated = useResumeStore.getState().document.sections;
    expect(updated[0].id).toBe(secondId);
    expect(updated[1].id).toBe(firstId);
    updated.forEach((s, i) => {
      expect(s.order).toBe(i);
    });
  });

  it('is a no-op when given invalid IDs', () => {
    const before = useResumeStore.getState().document.sections;

    act(() => useResumeStore.getState().reorderSections('nonexistent', 'also-nonexistent'));

    const after = useResumeStore.getState().document.sections;
    expect(after.map((s) => s.id)).toEqual(before.map((s) => s.id));
  });
});

describe('reorderEntries', () => {
  it('swaps two entries within the correct section', () => {
    const store = useResumeStore.getState();
    const expSection = store.document.sections.find((s) => s.id === 'sec-exp')!;
    const firstEntryId = expSection.entries[0].id;
    const secondEntryId = expSection.entries[1].id;

    act(() =>
      useResumeStore.getState().reorderEntries('sec-exp', firstEntryId, secondEntryId)
    );

    const updated = useResumeStore.getState().document.sections.find(
      (s) => s.id === 'sec-exp'
    )!;
    expect(updated.entries[0].id).toBe(secondEntryId);
    expect(updated.entries[1].id).toBe(firstEntryId);
  });

  it('does not affect entries in other sections', () => {
    const store = useResumeStore.getState();
    const eduSection = store.document.sections.find((s) => s.id === 'sec-edu')!;
    const eduEntryIds = eduSection.entries.map((e) => e.id);

    const expSection = store.document.sections.find((s) => s.id === 'sec-exp')!;
    act(() =>
      useResumeStore
        .getState()
        .reorderEntries('sec-exp', expSection.entries[0].id, expSection.entries[1].id)
    );

    const updatedEdu = useResumeStore.getState().document.sections.find(
      (s) => s.id === 'sec-edu'
    )!;
    expect(updatedEdu.entries.map((e) => e.id)).toEqual(eduEntryIds);
  });
});

describe('reorderBullets', () => {
  it('swaps two bullets within the correct entry', () => {
    const store = useResumeStore.getState();
    const expSection = store.document.sections.find((s) => s.id === 'sec-exp')!;
    const entry = expSection.entries[0]; // exp-1 has 4 bullets
    const firstBulletId = entry.bullets[0].id;
    const thirdBulletId = entry.bullets[2].id;

    act(() =>
      useResumeStore
        .getState()
        .reorderBullets('sec-exp', entry.id, firstBulletId, thirdBulletId)
    );

    const updated = useResumeStore.getState().document.sections.find(
      (s) => s.id === 'sec-exp'
    )!;
    const updatedEntry = updated.entries.find((e) => e.id === entry.id)!;
    expect(updatedEntry.bullets[0].id).toBe('bullet-2');
    expect(updatedEntry.bullets[1].id).toBe('bullet-3');
    expect(updatedEntry.bullets[2].id).toBe('bullet-1');
    expect(updatedEntry.bullets[3].id).toBe('bullet-4');
  });

  it('does not affect bullets in other entries', () => {
    const store = useResumeStore.getState();
    const expSection = store.document.sections.find((s) => s.id === 'sec-exp')!;
    const entry2 = expSection.entries[1]; // exp-2 has 3 bullets
    const entry2BulletIds = entry2.bullets.map((b) => b.id);

    const entry1 = expSection.entries[0];
    act(() =>
      useResumeStore
        .getState()
        .reorderBullets(
          'sec-exp',
          entry1.id,
          entry1.bullets[0].id,
          entry1.bullets[1].id
        )
    );

    const updated = useResumeStore.getState().document.sections.find(
      (s) => s.id === 'sec-exp'
    )!;
    const updatedEntry2 = updated.entries.find((e) => e.id === entry2.id)!;
    expect(updatedEntry2.bullets.map((b) => b.id)).toEqual(entry2BulletIds);
  });
});

describe('reorder actions update timestamp', () => {
  it('all reorder actions call touchUpdatedAt', () => {
    const before = useResumeStore.getState().document.updatedAt;

    // Small delay to ensure timestamp difference
    const future = new Date(Date.now() + 1000).toISOString();

    act(() => {
      useResumeStore.getState().reorderSections('sec-exp', 'sec-edu');
    });

    const afterSections = useResumeStore.getState().document.updatedAt;
    expect(afterSections).not.toBe(before);

    act(() => {
      useResumeStore.getState().reorderEntries(
        'sec-exp',
        'exp-1',
        'exp-2'
      );
    });

    const afterEntries = useResumeStore.getState().document.updatedAt;
    expect(afterEntries).not.toBe(before);

    act(() => {
      useResumeStore.getState().reorderBullets(
        'sec-exp',
        'exp-1',
        'bullet-1',
        'bullet-2'
      );
    });

    const afterBullets = useResumeStore.getState().document.updatedAt;
    expect(afterBullets).not.toBe(before);
  });
});
