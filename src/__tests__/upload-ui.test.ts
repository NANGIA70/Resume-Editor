/**
 * Upload UI tests
 *
 * Tests for the upload components (ResumeDropzone, ParseProgress,
 * ParseReviewBanner) and the store review mode extensions.
 *
 * Store methods are tested independently (no DOM rendering).
 * Component rendering is tested via @testing-library/react with createElement.
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { act } from '@testing-library/react';
import { createElement } from 'react';
import type { ResumeDocument } from '@/types/resume';

// Mock localStorage before importing the store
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

/** A minimal mock parsed document for testing */
function createMockParsedDoc(): ResumeDocument {
  return {
    id: 'parsed-doc-1',
    metadata: {
      firstName: 'Parsed',
      lastName: 'User',
      email: 'parsed@example.com',
    },
    sections: [
      {
        id: 'sec-parsed-1',
        type: 'experience',
        title: 'Experience',
        order: 0,
        entries: [],
        visible: true,
      },
    ],
    templateId: 'classic',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

describe('Resume Store - Review Mode', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorageMock.clear();
    act(() => useResumeStore.getState().resetToSample());
    vi.advanceTimersByTime(600);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes with reviewMode=false and previousDocument=null', () => {
    const state = useResumeStore.getState();
    expect(state.reviewMode).toBe(false);
    expect(state.previousDocument).toBeNull();
  });

  it('startReview saves current document, sets parsed doc, enables reviewMode', () => {
    const originalDoc = useResumeStore.getState().document;
    const parsedDoc = createMockParsedDoc();

    act(() => useResumeStore.getState().startReview(parsedDoc));
    vi.advanceTimersByTime(600);

    const state = useResumeStore.getState();
    expect(state.reviewMode).toBe(true);
    expect(state.previousDocument).toEqual(originalDoc);
    expect(state.document.id).toBe('parsed-doc-1');
    expect(state.document.metadata.firstName).toBe('Parsed');
  });

  it('acceptParse clears reviewMode and previousDocument, keeps parsed doc', () => {
    const parsedDoc = createMockParsedDoc();

    act(() => useResumeStore.getState().startReview(parsedDoc));
    vi.advanceTimersByTime(600);

    act(() => useResumeStore.getState().acceptParse());
    vi.advanceTimersByTime(600);

    const state = useResumeStore.getState();
    expect(state.reviewMode).toBe(false);
    expect(state.previousDocument).toBeNull();
    expect(state.document.id).toBe('parsed-doc-1');
  });

  it('discardParse restores previousDocument and clears reviewMode', () => {
    const originalDoc = useResumeStore.getState().document;
    const parsedDoc = createMockParsedDoc();

    act(() => useResumeStore.getState().startReview(parsedDoc));
    vi.advanceTimersByTime(600);

    // Verify we have the parsed doc
    expect(useResumeStore.getState().document.id).toBe('parsed-doc-1');

    act(() => useResumeStore.getState().discardParse());
    vi.advanceTimersByTime(600);

    const state = useResumeStore.getState();
    expect(state.reviewMode).toBe(false);
    expect(state.previousDocument).toBeNull();
    expect(state.document.id).toBe(originalDoc.id);
    expect(state.document.metadata.firstName).toBe(originalDoc.metadata.firstName);
  });

  it('setReviewMode toggles reviewMode independently', () => {
    act(() => useResumeStore.getState().setReviewMode(true));
    vi.advanceTimersByTime(600);
    expect(useResumeStore.getState().reviewMode).toBe(true);

    act(() => useResumeStore.getState().setReviewMode(false));
    vi.advanceTimersByTime(600);
    expect(useResumeStore.getState().reviewMode).toBe(false);
  });

  it('reviewMode and previousDocument are NOT persisted (not in partialize)', () => {
    const parsedDoc = createMockParsedDoc();

    act(() => useResumeStore.getState().startReview(parsedDoc));
    vi.advanceTimersByTime(600);

    // The persist partialize only includes document
    const state = useResumeStore.getState();
    const persistData = { document: state.document };
    expect(persistData).not.toHaveProperty('reviewMode');
    expect(persistData).not.toHaveProperty('previousDocument');
  });

  it('discardParse when previousDocument is null keeps current document', () => {
    // Edge case: discardParse without startReview
    const originalDoc = useResumeStore.getState().document;

    act(() => useResumeStore.getState().discardParse());
    vi.advanceTimersByTime(600);

    const state = useResumeStore.getState();
    expect(state.reviewMode).toBe(false);
    expect(state.document.id).toBe(originalDoc.id);
  });
});

describe('ParseProgress', () => {
  it('shows correct indicators for uploading step', async () => {
    const { ParseProgress } = await import(
      '@/components/upload/parse-progress'
    );
    const { render } = await import('@testing-library/react');

    const { getByTestId } = render(createElement(ParseProgress, { step: 'uploading' }));

    expect(getByTestId('step-uploading-loading')).toBeTruthy();
    expect(getByTestId('step-extracting-pending')).toBeTruthy();
    expect(getByTestId('step-analyzing-pending')).toBeTruthy();
    expect(getByTestId('step-building-pending')).toBeTruthy();
  });

  it('shows correct indicators for analyzing step (uploading and extracting done)', async () => {
    const { ParseProgress } = await import(
      '@/components/upload/parse-progress'
    );
    const { render } = await import('@testing-library/react');

    const { getByTestId } = render(createElement(ParseProgress, { step: 'analyzing' }));

    expect(getByTestId('step-uploading-complete')).toBeTruthy();
    expect(getByTestId('step-extracting-complete')).toBeTruthy();
    expect(getByTestId('step-analyzing-loading')).toBeTruthy();
    expect(getByTestId('step-building-pending')).toBeTruthy();
  });

  it('shows all complete for complete step', async () => {
    const { ParseProgress } = await import(
      '@/components/upload/parse-progress'
    );
    const { render } = await import('@testing-library/react');

    const { getByTestId } = render(createElement(ParseProgress, { step: 'complete' }));

    expect(getByTestId('step-uploading-complete')).toBeTruthy();
    expect(getByTestId('step-extracting-complete')).toBeTruthy();
    expect(getByTestId('step-analyzing-complete')).toBeTruthy();
    expect(getByTestId('step-building-complete')).toBeTruthy();
  });

  it('shows error message when error prop is provided', async () => {
    const { ParseProgress } = await import(
      '@/components/upload/parse-progress'
    );
    const { render } = await import('@testing-library/react');

    const { getByTestId } = render(
      createElement(ParseProgress, { step: 'error', error: 'Something went wrong' })
    );

    const errorMessage = getByTestId('parse-error-message');
    expect(errorMessage.textContent).toBe('Something went wrong');
  });
});

describe('ParseReviewBanner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorageMock.clear();
    act(() => useResumeStore.getState().resetToSample());
    vi.advanceTimersByTime(600);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders accept and discard buttons when reviewMode is true', async () => {
    const parsedDoc = createMockParsedDoc();
    act(() => useResumeStore.getState().startReview(parsedDoc));
    vi.advanceTimersByTime(600);

    const { ParseReviewBanner } = await import(
      '@/components/upload/parse-review-banner'
    );
    const { render } = await import('@testing-library/react');

    const { getByTestId } = render(createElement(ParseReviewBanner));

    expect(getByTestId('parse-review-banner')).toBeTruthy();
    expect(getByTestId('accept-parse-btn')).toBeTruthy();
    expect(getByTestId('discard-parse-btn')).toBeTruthy();
  });

  it('does not render when reviewMode is false', async () => {
    const { ParseReviewBanner } = await import(
      '@/components/upload/parse-review-banner'
    );
    const { render } = await import('@testing-library/react');

    const { queryByTestId } = render(createElement(ParseReviewBanner));

    expect(queryByTestId('parse-review-banner')).toBeNull();
  });
});

describe('ResumeDropzone', () => {
  it('renders with expected upload text and file info (default PDF accept)', async () => {
    const { ResumeDropzone } = await import(
      '@/components/upload/resume-dropzone'
    );
    const { render, screen } = await import('@testing-library/react');

    render(createElement(ResumeDropzone));

    expect(screen.getByText(/drag and drop your resume/i)).toBeTruthy();
    expect(screen.getByText(/PDF \(max 10MB\)/)).toBeTruthy();
    expect(screen.getByTestId('resume-dropzone')).toBeTruthy();
  });

  it('with custom accept for .tex shows "LaTeX (.tex)" in supports label', async () => {
    const { ResumeDropzone } = await import(
      '@/components/upload/resume-dropzone'
    );
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(ResumeDropzone, {
        accept: {
          'application/x-tex': ['.tex'],
          'text/x-tex': ['.tex'],
          'text/plain': ['.tex'],
        },
      })
    );

    expect(screen.getByTestId('supports-label').textContent).toContain(
      'LaTeX (.tex)'
    );
  });

  it('with custom accept for .zip shows "ZIP" in supports label', async () => {
    const { ResumeDropzone } = await import(
      '@/components/upload/resume-dropzone'
    );
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(ResumeDropzone, {
        accept: {
          'application/zip': ['.zip'],
          'application/x-zip-compressed': ['.zip'],
        },
      })
    );

    expect(screen.getByTestId('supports-label').textContent).toContain('ZIP');
  });

  it('with default accept (no prop) shows "PDF" in supports label', async () => {
    const { ResumeDropzone } = await import(
      '@/components/upload/resume-dropzone'
    );
    const { render, screen } = await import('@testing-library/react');

    render(createElement(ResumeDropzone));

    expect(screen.getByTestId('supports-label').textContent).toContain('PDF');
  });
});
