/**
 * Tests for the onboarding GettingStarted component and OptionCard.
 *
 * Validates:
 * - GettingStarted renders 3 option cards with correct titles
 * - Clicking "Start from Templates" calls setOnboardingComplete(true)
 * - Clicking upload options shows appropriate dropzones
 * - "Already have a PDF?" link shows PDF dropzone
 * - OptionCard renders title, description, badge, and fires onClick
 * - Store onboardingComplete persistence
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { act, fireEvent } from '@testing-library/react';
import { createElement } from 'react';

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

describe('Resume Store - Onboarding State', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorageMock.clear();
    act(() => useResumeStore.getState().resetToSample());
    act(() => useResumeStore.getState().setOnboardingComplete(false));
    vi.advanceTimersByTime(600);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes with onboardingComplete=false', () => {
    const state = useResumeStore.getState();
    expect(state.onboardingComplete).toBe(false);
  });

  it('setOnboardingComplete(true) sets the flag', () => {
    act(() => useResumeStore.getState().setOnboardingComplete(true));
    vi.advanceTimersByTime(600);
    expect(useResumeStore.getState().onboardingComplete).toBe(true);
  });

  it('setOnboardingComplete(false) resets the flag', () => {
    act(() => useResumeStore.getState().setOnboardingComplete(true));
    vi.advanceTimersByTime(600);
    act(() => useResumeStore.getState().setOnboardingComplete(false));
    vi.advanceTimersByTime(600);
    expect(useResumeStore.getState().onboardingComplete).toBe(false);
  });

  it('onboardingComplete is included in persist partialize', () => {
    act(() => useResumeStore.getState().setOnboardingComplete(true));
    vi.advanceTimersByTime(600);

    // Verify localStorage was updated with onboardingComplete
    const calls = localStorageMock.setItem.mock.calls;
    const lastPersistedCall = calls.filter(
      (c: string[]) => c[0] === 'resume-forge-storage'
    );
    expect(lastPersistedCall.length).toBeGreaterThan(0);
    const lastValue = JSON.parse(
      lastPersistedCall[lastPersistedCall.length - 1][1]
    );
    expect(lastValue.state.onboardingComplete).toBe(true);
  });
});

describe('OptionCard', () => {
  it('renders title, description, and badge', async () => {
    const { OptionCard } = await import(
      '@/components/onboarding/option-card'
    );
    const { render, screen } = await import('@testing-library/react');

    const onClick = vi.fn();
    render(
      createElement(OptionCard, {
        icon: createElement('span', null, 'icon'),
        title: 'Test Title',
        description: 'Test description text',
        badge: 'Recommended',
        onClick,
        testId: 'test-card',
      })
    );

    expect(screen.getByText('Test Title')).toBeTruthy();
    expect(screen.getByText('Test description text')).toBeTruthy();
    expect(screen.getByText('Recommended')).toBeTruthy();
  });

  it('calls onClick when clicked', async () => {
    const { OptionCard } = await import(
      '@/components/onboarding/option-card'
    );
    const { render, screen, fireEvent } = await import(
      '@testing-library/react'
    );

    const onClick = vi.fn();
    render(
      createElement(OptionCard, {
        icon: createElement('span', null, 'icon'),
        title: 'Click Me',
        description: 'Description',
        onClick,
        testId: 'clickable-card',
      })
    );

    fireEvent.click(screen.getByTestId('clickable-card'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not render badge when not provided', async () => {
    const { OptionCard } = await import(
      '@/components/onboarding/option-card'
    );
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(OptionCard, {
        icon: createElement('span', null, 'icon'),
        title: 'No Badge Card',
        description: 'Description',
        onClick: vi.fn(),
        testId: 'no-badge-card',
      })
    );

    // The badge testid should not exist
    expect(screen.queryByTestId('no-badge-card-badge')).toBeNull();
  });
});

describe('GettingStarted', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorageMock.clear();
    act(() => useResumeStore.getState().resetToSample());
    act(() => useResumeStore.getState().setOnboardingComplete(false));
    vi.advanceTimersByTime(600);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders 3 option cards with correct titles', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen } = await import('@testing-library/react');

    render(createElement(GettingStarted));

    expect(screen.getByText('Upload .tex File')).toBeTruthy();
    expect(screen.getByText('Upload LaTeX Project')).toBeTruthy();
    expect(screen.getByText('Start from Templates')).toBeTruthy();
  });

  it('renders heading and subheading', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen } = await import('@testing-library/react');

    render(createElement(GettingStarted));

    expect(screen.getByText('Welcome to ResumeForge')).toBeTruthy();
    expect(
      screen.getByText('How would you like to get started?')
    ).toBeTruthy();
  });

  it('clicking "Start from Templates" calls setOnboardingComplete(true)', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen, fireEvent } = await import(
      '@testing-library/react'
    );

    render(createElement(GettingStarted));

    fireEvent.click(screen.getByTestId('option-templates'));
    vi.advanceTimersByTime(600);

    expect(useResumeStore.getState().onboardingComplete).toBe(true);
  });

  it('clicking "Upload .tex File" shows a dropzone for .tex files', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen, fireEvent } = await import(
      '@testing-library/react'
    );

    render(createElement(GettingStarted));

    // Initially no dropzone area
    expect(screen.queryByTestId('tex-dropzone-area')).toBeNull();

    fireEvent.click(screen.getByTestId('option-tex'));

    expect(screen.getByTestId('tex-dropzone-area')).toBeTruthy();
    // Should show LaTeX (.tex) in the supports label
    expect(screen.getByText(/LaTeX \(\.tex\)/)).toBeTruthy();
  });

  it('clicking "Upload LaTeX Project" shows a dropzone for .zip files', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen, fireEvent } = await import(
      '@testing-library/react'
    );

    render(createElement(GettingStarted));

    expect(screen.queryByTestId('zip-dropzone-area')).toBeNull();

    fireEvent.click(screen.getByTestId('option-zip'));

    expect(screen.getByTestId('zip-dropzone-area')).toBeTruthy();
    expect(screen.getByText(/ZIP \(max 10MB\)/)).toBeTruthy();
  });

  it('"Already have a PDF?" link shows a PDF dropzone', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen, fireEvent } = await import(
      '@testing-library/react'
    );

    render(createElement(GettingStarted));

    expect(screen.queryByTestId('pdf-dropzone-area')).toBeNull();

    fireEvent.click(screen.getByTestId('pdf-link'));

    expect(screen.getByTestId('pdf-dropzone-area')).toBeTruthy();
    expect(screen.getByText(/PDF \(max 10MB\)/)).toBeTruthy();
  });

  it('renders badges on correct cards', async () => {
    const { GettingStarted } = await import(
      '@/components/onboarding/getting-started'
    );
    const { render, screen } = await import('@testing-library/react');

    render(createElement(GettingStarted));

    expect(screen.getByText('Advanced')).toBeTruthy();
    expect(screen.getByText('Recommended')).toBeTruthy();
  });
});
