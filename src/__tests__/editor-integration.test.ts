/**
 * Phase 2 Integration Tests: Visual Editor
 *
 * Comprehensive tests verifying all Phase 2 success criteria:
 * SC1: User can edit all resume sections through form-based UI without seeing LaTeX
 * SC2: (Verified by useDebouncedCompile tests -- compilation within 2 seconds)
 * SC3: User can add, remove, and reorder sections and bullet points
 * SC4: The editor preserves all content through save/reload cycles
 *
 * Also covers: undo/redo across operations, template switching.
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
  vi.advanceTimersByTime(600);
}

describe('Phase 2 Integration: Visual Editor', () => {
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

  describe('SC1: Edit all resume sections through form-based UI', () => {
    it('edits all metadata fields', () => {
      const { updateMetadata } = useResumeStore.getState();
      act(() =>
        updateMetadata({
          firstName: 'Alice',
          lastName: 'Smith',
          email: 'alice@test.com',
          phone: '555-000-0000',
          location: 'New York, NY',
          linkedin: 'https://linkedin.com/in/alice',
          github: 'https://github.com/alice',
          website: 'https://alice.dev',
        })
      );
      const { metadata } = useResumeStore.getState().document;
      expect(metadata.firstName).toBe('Alice');
      expect(metadata.lastName).toBe('Smith');
      expect(metadata.email).toBe('alice@test.com');
      expect(metadata.phone).toBe('555-000-0000');
      expect(metadata.location).toBe('New York, NY');
      expect(metadata.linkedin).toBe('https://linkedin.com/in/alice');
      expect(metadata.github).toBe('https://github.com/alice');
      expect(metadata.website).toBe('https://alice.dev');
    });

    it('edits the summary field', () => {
      act(() =>
        useResumeStore
          .getState()
          .updateMetadata({ summary: 'New summary text' })
      );
      expect(useResumeStore.getState().document.metadata.summary).toBe(
        'New summary text'
      );
    });

    it('creates sections of every type', () => {
      const types = [
        'experience',
        'education',
        'skills',
        'projects',
        'certifications',
        'awards',
        'volunteer',
        'publications',
        'custom',
      ] as const;

      for (const type of types) {
        act(() => useResumeStore.getState().addSection(type));
      }

      const sections = useResumeStore.getState().document.sections;
      // Original sample has 3 sections (experience, education, skills)
      // We added 9 more (one per type)
      expect(sections.length).toBe(3 + 9);

      for (const type of types) {
        const found = sections.filter((s) => s.type === type);
        expect(found.length).toBeGreaterThanOrEqual(1);
      }
    });

    it('adds entries and removes entries', () => {
      const sectionId = useResumeStore.getState().document.sections[0].id;
      const originalCount =
        useResumeStore.getState().document.sections[0].entries.length;

      act(() => useResumeStore.getState().addEntry(sectionId));
      expect(
        useResumeStore.getState().document.sections[0].entries.length
      ).toBe(originalCount + 1);

      const newEntryId =
        useResumeStore.getState().document.sections[0].entries[originalCount].id;
      act(() => useResumeStore.getState().removeEntry(sectionId, newEntryId));
      expect(
        useResumeStore.getState().document.sections[0].entries.length
      ).toBe(originalCount);
    });

    it('adds, edits, and removes bullets', () => {
      const sectionId = useResumeStore.getState().document.sections[0].id;
      const entryId =
        useResumeStore.getState().document.sections[0].entries[0].id;
      const originalBulletCount =
        useResumeStore.getState().document.sections[0].entries[0].bullets.length;

      // Add bullet
      act(() =>
        useResumeStore.getState().addBullet(sectionId, entryId)
      );
      const bullets =
        useResumeStore.getState().document.sections[0].entries[0].bullets;
      expect(bullets.length).toBe(originalBulletCount + 1);

      const newBulletId = bullets[bullets.length - 1].id;

      // Edit bullet
      act(() =>
        useResumeStore
          .getState()
          .updateBullet(sectionId, entryId, newBulletId, 'Test bullet text')
      );
      const updatedBullet = useResumeStore
        .getState()
        .document.sections[0].entries[0].bullets.find(
          (b) => b.id === newBulletId
        );
      expect(updatedBullet?.text).toBe('Test bullet text');

      // Remove bullet
      act(() =>
        useResumeStore
          .getState()
          .removeBullet(sectionId, entryId, newBulletId)
      );
      expect(
        useResumeStore.getState().document.sections[0].entries[0].bullets.length
      ).toBe(originalBulletCount);
    });
  });

  describe('SC3: Add, remove, and reorder sections and bullet points', () => {
    it('reorders sections (reorderSections changes array order)', () => {
      const sections = useResumeStore.getState().document.sections;
      const firstId = sections[0].id;
      const lastId = sections[sections.length - 1].id;

      act(() => useResumeStore.getState().reorderSections(firstId, lastId));

      const reordered = useResumeStore.getState().document.sections;
      // The first section should no longer be at index 0
      expect(reordered[0].id).not.toBe(firstId);
      // The last position should now have the first section
      expect(reordered[reordered.length - 1].id).toBe(firstId);
    });

    it('reorders bullets (reorderBullets changes array order)', () => {
      const section = useResumeStore.getState().document.sections[0];
      const entry = section.entries[0];
      const firstBulletId = entry.bullets[0].id;
      const secondBulletId = entry.bullets[1].id;

      act(() =>
        useResumeStore
          .getState()
          .reorderBullets(section.id, entry.id, firstBulletId, secondBulletId)
      );

      const reorderedBullets =
        useResumeStore.getState().document.sections[0].entries[0].bullets;
      expect(reorderedBullets[0].id).toBe(secondBulletId);
      expect(reorderedBullets[1].id).toBe(firstBulletId);
    });

    it('adds and removes sections', () => {
      const originalCount =
        useResumeStore.getState().document.sections.length;

      act(() => useResumeStore.getState().addSection('projects'));
      expect(useResumeStore.getState().document.sections.length).toBe(
        originalCount + 1
      );

      const newSectionId =
        useResumeStore.getState().document.sections[originalCount].id;
      act(() => useResumeStore.getState().removeSection(newSectionId));
      expect(useResumeStore.getState().document.sections.length).toBe(
        originalCount
      );
    });
  });

  describe('SC4: Editor preserves content through save/reload cycles', () => {
    it('document round-trips through JSON serialization', () => {
      const doc = useResumeStore.getState().document;
      const serialized = JSON.stringify(doc);
      const deserialized = JSON.parse(serialized);
      expect(deserialized).toEqual(doc);
    });

    it('state survives setDocument after serialization', () => {
      // Make edits
      act(() =>
        useResumeStore
          .getState()
          .updateMetadata({ firstName: 'Persisted' })
      );

      // Serialize and deserialize (simulating localStorage round-trip)
      const doc = useResumeStore.getState().document;
      const serialized = JSON.stringify(doc);
      const deserialized = JSON.parse(serialized);

      // Reset and restore
      act(() => useResumeStore.getState().resetToSample());
      expect(useResumeStore.getState().document.metadata.firstName).not.toBe(
        'Persisted'
      );

      act(() => useResumeStore.getState().setDocument(deserialized));
      expect(useResumeStore.getState().document.metadata.firstName).toBe(
        'Persisted'
      );
    });
  });

  describe('Undo/Redo across operations', () => {
    it('undoes metadata edit, section add, and reorder in sequence', () => {
      const originalFirstName =
        useResumeStore.getState().document.metadata.firstName;
      const originalSectionCount =
        useResumeStore.getState().document.sections.length;

      // Edit metadata
      editAndFlush(() =>
        useResumeStore.getState().updateMetadata({ firstName: 'Modified' })
      );
      expect(useResumeStore.getState().document.metadata.firstName).toBe(
        'Modified'
      );

      // Add section
      editAndFlush(() => useResumeStore.getState().addSection('projects'));
      expect(useResumeStore.getState().document.sections.length).toBe(
        originalSectionCount + 1
      );

      // Undo section add
      act(() => useResumeStore.temporal.getState().undo());
      expect(useResumeStore.getState().document.sections.length).toBe(
        originalSectionCount
      );

      // Undo metadata edit
      act(() => useResumeStore.temporal.getState().undo());
      expect(useResumeStore.getState().document.metadata.firstName).toBe(
        originalFirstName
      );
    });

    it('redo after undo restores the undone changes', () => {
      editAndFlush(() =>
        useResumeStore.getState().updateMetadata({ firstName: 'Undone' })
      );

      act(() => useResumeStore.temporal.getState().undo());
      expect(useResumeStore.getState().document.metadata.firstName).not.toBe(
        'Undone'
      );

      act(() => useResumeStore.temporal.getState().redo());
      expect(useResumeStore.getState().document.metadata.firstName).toBe(
        'Undone'
      );
    });
  });

  describe('Template switching', () => {
    it('updates templateId in the document', () => {
      expect(useResumeStore.getState().document.templateId).toBe('classic');

      act(() => useResumeStore.getState().setTemplateId('modern'));
      expect(useResumeStore.getState().document.templateId).toBe('modern');

      act(() => useResumeStore.getState().setTemplateId('minimal'));
      expect(useResumeStore.getState().document.templateId).toBe('minimal');
    });
  });
});
