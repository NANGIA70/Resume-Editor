/**
 * Tests for Zustand persist store version migration.
 *
 * Verifies that the resume store has version: 1 and a migrate
 * function that handles pre-versioned (version 0) state correctly.
 */
import { describe, it, expect, beforeEach } from 'vitest';

/**
 * We test the persist config by extracting it from the store.
 * Zustand stores with persist expose an `persist` API on the store itself.
 */
describe('Zustand persist store migration', () => {
  beforeEach(() => {
    // Clear any cached modules to get fresh store state
    vi.resetModules();
  });

  it('persist options include version: 1', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    // Zustand persist stores expose persist.getOptions()
    const options = useResumeStore.persist.getOptions();
    expect(options.version).toBe(1);
  });

  it('migrate function handles version 0 (pre-versioned) state by returning it unchanged', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    const options = useResumeStore.persist.getOptions();
    const migrate = options.migrate;
    expect(migrate).toBeDefined();

    // Simulate pre-versioned (version 0) state
    const preVersionedState = {
      document: { metadata: { name: 'Test Resume' }, sections: [] },
      onboardingComplete: true,
    };

    const migrated = migrate!(preVersionedState, 0);
    expect(migrated).toEqual(preVersionedState);
  });

  it('existing persisted data shape (document + onboardingComplete) survives version migration', async () => {
    const { useResumeStore } = await import('@/lib/store/resume-store');
    const options = useResumeStore.persist.getOptions();
    const migrate = options.migrate;

    const existingData = {
      document: {
        metadata: { name: 'My Resume', email: 'test@example.com' },
        sections: [
          { id: 'sec-1', type: 'experience', title: 'Work', entries: [] },
        ],
        updatedAt: '2024-01-01T00:00:00Z',
      },
      onboardingComplete: true,
    };

    // Migrate from version 0 to 1
    const result = migrate!(existingData, 0);

    // All data should be preserved
    expect(result).toHaveProperty('document');
    expect(result).toHaveProperty('onboardingComplete', true);
    expect((result as Record<string, unknown>).document).toEqual(existingData.document);
  });
});
