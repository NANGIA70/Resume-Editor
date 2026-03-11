/**
 * Tests for the bank seed dialog and post-parse seeding flow.
 *
 * Validates:
 * - BankSeedDialog renders entry list with checkboxes
 * - "Select All" toggles all checkboxes
 * - "Import Selected" calls /api/bank/seed with correct payload
 * - Section type to bank category mapping is correct
 * - "Skip" calls onClose without API call
 * - store.acceptParse sets showSeedDialog=true
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement } from 'react';
import { cleanup, act } from '@testing-library/react';
import type { ResumeDocument } from '@/types/resume';

// Mock localStorage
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

const { useResumeStore } = await import('@/lib/store/resume-store');

const sampleDocument: ResumeDocument = {
  id: 'doc-1',
  metadata: {
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane@example.com',
  },
  sections: [
    {
      id: 'sec-1',
      type: 'experience',
      title: 'Experience',
      order: 0,
      visible: true,
      entries: [
        {
          id: 'entry-1',
          title: 'Software Engineer',
          organization: 'BigTech',
          location: 'SF',
          startDate: '2020-01',
          endDate: '2023-06',
          bullets: [
            { id: 'b1', text: 'Built APIs', visible: true },
          ],
          skills: ['TypeScript'],
          visible: true,
        },
        {
          id: 'entry-2',
          title: 'Junior Developer',
          organization: 'StartupCo',
          bullets: [],
          skills: [],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-2',
      type: 'education',
      title: 'Education',
      order: 1,
      visible: true,
      entries: [
        {
          id: 'entry-3',
          title: 'BS Computer Science',
          organization: 'MIT',
          bullets: [],
          skills: [],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-3',
      type: 'projects',
      title: 'Projects',
      order: 2,
      visible: true,
      entries: [
        {
          id: 'entry-4',
          title: 'Open Source CLI',
          bullets: [],
          skills: ['Rust'],
          visible: true,
        },
      ],
    },
  ],
  templateId: 'classic',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

describe('SECTION_TO_CATEGORY mapping', () => {
  it('maps ResumeSectionType to ExperienceBankCategory correctly', async () => {
    const { SECTION_TO_CATEGORY } = await import('@/components/bank/bank-seed-dialog');

    expect(SECTION_TO_CATEGORY.experience).toBe('job');
    expect(SECTION_TO_CATEGORY.education).toBe('education');
    expect(SECTION_TO_CATEGORY.skills).toBe('skill');
    expect(SECTION_TO_CATEGORY.projects).toBe('project');
    expect(SECTION_TO_CATEGORY.certifications).toBe('certification');
    expect(SECTION_TO_CATEGORY.awards).toBe('award');
    expect(SECTION_TO_CATEGORY.volunteer).toBe('volunteer');
    expect(SECTION_TO_CATEGORY.publications).toBe('publication');
    expect(SECTION_TO_CATEGORY.custom).toBe('job');
  });
});

describe('extractSeedableEntries', () => {
  it('extracts entries from all sections with correct categories', async () => {
    const { extractSeedableEntries } = await import('@/components/bank/bank-seed-dialog');

    const entries = extractSeedableEntries(sampleDocument);
    expect(entries.length).toBe(4); // 2 experience + 1 education + 1 project

    expect(entries[0].category).toBe('job'); // experience -> job
    expect(entries[0].title).toBe('Software Engineer');
    expect(entries[0].organization).toBe('BigTech');

    expect(entries[2].category).toBe('education'); // education -> education
    expect(entries[2].title).toBe('BS Computer Science');

    expect(entries[3].category).toBe('project'); // projects -> project
    expect(entries[3].title).toBe('Open Source CLI');
  });
});

describe('BankSeedDialog', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders entry list with checkboxes when open', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: true,
        onClose: vi.fn(),
      })
    );

    expect(screen.getByTestId('bank-seed-dialog')).toBeTruthy();
    expect(screen.getByTestId('seed-dialog-title')).toBeTruthy();
    expect(screen.getByText(/4 entries/)).toBeTruthy();
    expect(screen.getByTestId('seed-entry-list')).toBeTruthy();
    expect(screen.getByText('Software Engineer')).toBeTruthy();
    expect(screen.getByText('BS Computer Science')).toBeTruthy();
    expect(screen.getByText('Open Source CLI')).toBeTruthy();
  });

  it('returns null when not open', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: false,
        onClose: vi.fn(),
      })
    );

    expect(screen.queryByTestId('bank-seed-dialog')).toBeNull();
  });

  it('"Select All" toggle deselects when all are selected', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: true,
        onClose: vi.fn(),
      })
    );

    // Initially all should be selected (4 of 4)
    expect(screen.getByText('4 of 4 selected')).toBeTruthy();

    // Click "Deselect All"
    fireEvent.click(screen.getByTestId('select-all-btn'));

    // Now none selected
    expect(screen.getByText('0 of 4 selected')).toBeTruthy();

    // Click "Select All" again
    fireEvent.click(screen.getByTestId('select-all-btn'));

    // All selected again
    expect(screen.getByText('4 of 4 selected')).toBeTruthy();
  });

  it('"Skip" calls onClose without making an API call', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const onClose = vi.fn();

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: true,
        onClose,
      })
    );

    fireEvent.click(screen.getByTestId('seed-skip-btn'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('"Import Selected" calls /api/bank/seed with correct payload', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen, fireEvent, waitFor } = await import('@testing-library/react');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: true,
        onClose: vi.fn(),
      })
    );

    fireEvent.click(screen.getByTestId('seed-import-btn'));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/bank/seed',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    // Verify the payload
    const fetchCall = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const body = JSON.parse(fetchCall[1].body);

    expect(body.length).toBe(4);
    expect(body[0].category).toBe('job');
    expect(body[0].title).toBe('Software Engineer');
    expect(body[0].sourceResumeId).toBe('doc-1');
    expect(body[2].category).toBe('education');
    expect(body[3].category).toBe('project');
  });

  it('shows success message after successful import', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen, fireEvent, waitFor } = await import('@testing-library/react');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: true,
        onClose: vi.fn(),
      })
    );

    fireEvent.click(screen.getByTestId('seed-import-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('seed-success')).toBeTruthy();
    });
  });

  it('shows error message on import failure', async () => {
    const { BankSeedDialog } = await import('@/components/bank/bank-seed-dialog');
    const { render, screen, fireEvent, waitFor } = await import('@testing-library/react');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Server error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(
      createElement(BankSeedDialog, {
        document: sampleDocument,
        open: true,
        onClose: vi.fn(),
      })
    );

    fireEvent.click(screen.getByTestId('seed-import-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('seed-error')).toBeTruthy();
    });
  });
});

describe('Resume Store - showSeedDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorageMock.clear();
    act(() => useResumeStore.getState().resetToSample());
    act(() => useResumeStore.getState().setShowSeedDialog(false));
    vi.advanceTimersByTime(600);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes with showSeedDialog=false', () => {
    expect(useResumeStore.getState().showSeedDialog).toBe(false);
  });

  it('setShowSeedDialog(true) sets the flag', () => {
    act(() => useResumeStore.getState().setShowSeedDialog(true));
    vi.advanceTimersByTime(600);
    expect(useResumeStore.getState().showSeedDialog).toBe(true);
  });

  it('acceptParse sets showSeedDialog=true', () => {
    // Set up review mode first
    act(() => {
      useResumeStore.getState().startReview(sampleDocument);
    });
    vi.advanceTimersByTime(600);
    expect(useResumeStore.getState().reviewMode).toBe(true);

    // Accept parse should set showSeedDialog=true
    act(() => {
      useResumeStore.getState().acceptParse();
    });
    vi.advanceTimersByTime(600);

    expect(useResumeStore.getState().reviewMode).toBe(false);
    expect(useResumeStore.getState().showSeedDialog).toBe(true);
  });

  it('showSeedDialog is NOT persisted to localStorage', () => {
    act(() => useResumeStore.getState().setShowSeedDialog(true));
    vi.advanceTimersByTime(600);

    // Check that localStorage does not contain showSeedDialog
    const calls = localStorageMock.setItem.mock.calls;
    const lastPersistedCall = calls.filter(
      (c: string[]) => c[0] === 'resume-forge-storage'
    );
    if (lastPersistedCall.length > 0) {
      const lastValue = JSON.parse(
        lastPersistedCall[lastPersistedCall.length - 1][1]
      );
      expect(lastValue.state.showSeedDialog).toBeUndefined();
    }
  });
});
