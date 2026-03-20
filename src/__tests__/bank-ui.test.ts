/**
 * Tests for the experience bank UI components:
 * - BankCategoryTabs: renders tabs, fires onChange
 * - BankEntryCard: renders entry details, expand/collapse, skill tags
 * - BankEntryForm: renders fields, create/edit modes, onSave
 * - BankEntryList: renders cards, empty state
 * - BankPage: fetches entries, CRUD operations via API mocking
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createElement } from 'react';
import { cleanup } from '@testing-library/react';
import type { ExperienceBankEntry } from '@/types/experience-bank';

// Mock next/navigation for BankPage (uses useSearchParams)
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/bank',
  useSearchParams: () => new URLSearchParams(),
}));

// Sample entry for tests
const sampleEntry: ExperienceBankEntry = {
  id: 'entry-1',
  category: 'job',
  title: 'Senior Engineer',
  organization: 'Acme Corp',
  location: 'San Francisco, CA',
  startDate: '2020-01',
  endDate: '2023-06',
  url: 'https://acme.com',
  description: 'Led development of core platform.',
  bullets: [
    { id: 'b1', text: 'Built microservices architecture', skills: ['Go', 'Docker'] },
    { id: 'b2', text: 'Reduced latency by 40%', skills: ['Performance'] },
  ],
  skills: ['TypeScript', 'React', 'Node.js'],
  relevanceContext: undefined,
  sourceResumeId: undefined,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-06-01T00:00:00Z',
  archived: false,
};

const sampleEntry2: ExperienceBankEntry = {
  ...sampleEntry,
  id: 'entry-2',
  category: 'project',
  title: 'Open Source Tool',
  organization: undefined,
  startDate: '2022-03',
  endDate: 'Present',
  bullets: [],
  skills: ['Rust'],
  updatedAt: '2024-07-01T00:00:00Z',
};

describe('BankCategoryTabs', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders all category tabs', async () => {
    const { BankCategoryTabs } = await import('@/components/bank/bank-category-tabs');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankCategoryTabs, {
        activeCategory: 'all',
        onChange: vi.fn(),
      })
    );

    expect(screen.getByTestId('tab-all')).toBeTruthy();
    expect(screen.getByTestId('tab-job')).toBeTruthy();
    expect(screen.getByTestId('tab-project')).toBeTruthy();
    expect(screen.getByTestId('tab-education')).toBeTruthy();
    expect(screen.getByTestId('tab-skill')).toBeTruthy();
    expect(screen.getByTestId('tab-certification')).toBeTruthy();
    expect(screen.getByTestId('tab-award')).toBeTruthy();
    expect(screen.getByTestId('tab-volunteer')).toBeTruthy();
    expect(screen.getByTestId('tab-publication')).toBeTruthy();
  });

  it('calls onChange when a tab is clicked', async () => {
    const { BankCategoryTabs } = await import('@/components/bank/bank-category-tabs');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const onChange = vi.fn();
    render(
      createElement(BankCategoryTabs, {
        activeCategory: 'all',
        onChange,
      })
    );

    const jobTabs = screen.getAllByTestId('tab-job');
    fireEvent.click(jobTabs[0]);
    expect(onChange).toHaveBeenCalledWith('job');
  });

  it('displays count badges when counts are provided', async () => {
    const { BankCategoryTabs } = await import('@/components/bank/bank-category-tabs');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankCategoryTabs, {
        activeCategory: 'all',
        onChange: vi.fn(),
        counts: { job: 3, project: 1 },
      })
    );

    // Should show the total count (4) on the All tab and individual counts
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
  });
});

describe('BankEntryCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders title, organization, and skill tags', async () => {
    const { BankEntryCard } = await import('@/components/bank/bank-entry-card');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryCard, {
        entry: sampleEntry,
        onEdit: vi.fn(),
        onArchive: vi.fn(),
      })
    );

    expect(screen.getByTestId('entry-title').textContent).toBe('Senior Engineer');
    expect(screen.getByTestId('entry-organization')?.textContent).toBe('Acme Corp');

    const skillTags = screen.getAllByTestId('skill-tag');
    expect(skillTags.length).toBe(3); // TypeScript, React, Node.js
  });

  it('formats date range correctly', async () => {
    const { BankEntryCard } = await import('@/components/bank/bank-entry-card');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryCard, {
        entry: sampleEntry,
        onEdit: vi.fn(),
        onArchive: vi.fn(),
      })
    );

    const dates = screen.getByTestId('entry-dates');
    expect(dates.textContent).toBe('Jan 2020 - Jun 2023');
  });

  it('expands on click to show bullets and details', async () => {
    const { BankEntryCard } = await import('@/components/bank/bank-entry-card');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    render(
      createElement(BankEntryCard, {
        entry: sampleEntry,
        onEdit: vi.fn(),
        onArchive: vi.fn(),
      })
    );

    // Details should not be visible initially
    expect(screen.queryByTestId(`bank-entry-details-${sampleEntry.id}`)).toBeNull();

    // Click to expand
    fireEvent.click(screen.getByTestId(`bank-entry-header-${sampleEntry.id}`));

    // Details should now be visible
    const details = screen.getByTestId(`bank-entry-details-${sampleEntry.id}`);
    expect(details).toBeTruthy();

    // Bullets should be shown
    const bulletList = screen.getByTestId('entry-bullets');
    expect(bulletList.querySelectorAll('li').length).toBe(2);
  });

  it('calls onEdit when edit button is clicked', async () => {
    const { BankEntryCard } = await import('@/components/bank/bank-entry-card');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const onEdit = vi.fn();
    render(
      createElement(BankEntryCard, {
        entry: sampleEntry,
        onEdit,
        onArchive: vi.fn(),
      })
    );

    fireEvent.click(screen.getByTestId(`edit-btn-${sampleEntry.id}`));
    expect(onEdit).toHaveBeenCalledWith(sampleEntry);
  });

  it('shows confirm button when archive is clicked, calls onArchive on confirm', async () => {
    const { BankEntryCard } = await import('@/components/bank/bank-entry-card');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const onArchive = vi.fn();
    render(
      createElement(BankEntryCard, {
        entry: sampleEntry,
        onEdit: vi.fn(),
        onArchive,
      })
    );

    // Click archive button
    fireEvent.click(screen.getByTestId(`archive-btn-${sampleEntry.id}`));

    // Confirm button should appear
    const confirmBtn = screen.getByTestId(`confirm-archive-btn-${sampleEntry.id}`);
    expect(confirmBtn).toBeTruthy();

    // Click confirm
    fireEvent.click(confirmBtn);
    expect(onArchive).toHaveBeenCalledWith(sampleEntry.id);
  });
});

describe('BankEntryForm', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders all fields', async () => {
    const { BankEntryForm } = await import('@/components/bank/bank-entry-form');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryForm, {
        onSave: vi.fn(),
        onCancel: vi.fn(),
      })
    );

    expect(screen.getByTestId('bank-entry-form')).toBeTruthy();
    expect(screen.getByTestId('category-select')).toBeTruthy();
    expect(screen.getByTestId('title-input')).toBeTruthy();
    expect(screen.getByTestId('organization-input')).toBeTruthy();
    expect(screen.getByTestId('location-input')).toBeTruthy();
    expect(screen.getByTestId('start-date-input')).toBeTruthy();
    expect(screen.getByTestId('end-date-input')).toBeTruthy();
    expect(screen.getByTestId('url-input')).toBeTruthy();
    expect(screen.getByTestId('description-input')).toBeTruthy();
    expect(screen.getByTestId('skills-input')).toBeTruthy();
    expect(screen.getByTestId('add-bullet-btn')).toBeTruthy();
  });

  it('in create mode has empty fields', async () => {
    const { BankEntryForm } = await import('@/components/bank/bank-entry-form');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryForm, {
        onSave: vi.fn(),
        onCancel: vi.fn(),
      })
    );

    const titleInput = screen.getByTestId('title-input') as HTMLInputElement;
    expect(titleInput.value).toBe('');

    const orgInput = screen.getByTestId('organization-input') as HTMLInputElement;
    expect(orgInput.value).toBe('');
  });

  it('in edit mode has pre-filled fields', async () => {
    const { BankEntryForm } = await import('@/components/bank/bank-entry-form');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryForm, {
        entry: sampleEntry,
        onSave: vi.fn(),
        onCancel: vi.fn(),
      })
    );

    const titleInput = screen.getByTestId('title-input') as HTMLInputElement;
    expect(titleInput.value).toBe('Senior Engineer');

    const orgInput = screen.getByTestId('organization-input') as HTMLInputElement;
    expect(orgInput.value).toBe('Acme Corp');

    const skillsInput = screen.getByTestId('skills-input') as HTMLInputElement;
    expect(skillsInput.value).toBe('TypeScript, React, Node.js');
  });

  it('calls onSave with form data on submit', async () => {
    const { BankEntryForm } = await import('@/components/bank/bank-entry-form');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const onSave = vi.fn();
    render(
      createElement(BankEntryForm, {
        onSave,
        onCancel: vi.fn(),
      })
    );

    // Fill in required title
    fireEvent.change(screen.getByTestId('title-input'), {
      target: { value: 'New Position' },
    });

    // Fill in organization
    fireEvent.change(screen.getByTestId('organization-input'), {
      target: { value: 'New Corp' },
    });

    // Submit
    fireEvent.click(screen.getByTestId('save-btn'));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toMatchObject({
      category: 'job',
      title: 'New Position',
      organization: 'New Corp',
    });
  });

  it('shows validation error if title is empty on submit', async () => {
    const { BankEntryForm } = await import('@/components/bank/bank-entry-form');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const onSave = vi.fn();
    render(
      createElement(BankEntryForm, {
        onSave,
        onCancel: vi.fn(),
      })
    );

    // Submit without filling title
    fireEvent.click(screen.getByTestId('save-btn'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByTestId('title-error')).toBeTruthy();
    expect(screen.getByTestId('title-error').textContent).toBe('Title is required');
  });

  it('calls onCancel when cancel is clicked', async () => {
    const { BankEntryForm } = await import('@/components/bank/bank-entry-form');
    const { render, screen, fireEvent } = await import('@testing-library/react');

    const onCancel = vi.fn();
    render(
      createElement(BankEntryForm, {
        onSave: vi.fn(),
        onCancel,
      })
    );

    fireEvent.click(screen.getByTestId('cancel-btn'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('BankEntryList', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders cards for each entry', async () => {
    const { BankEntryList } = await import('@/components/bank/bank-entry-list');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryList, {
        entries: [sampleEntry, sampleEntry2],
        onEdit: vi.fn(),
        onArchive: vi.fn(),
      })
    );

    expect(screen.getByTestId('bank-entry-list')).toBeTruthy();
    expect(screen.getByTestId(`bank-entry-card-${sampleEntry.id}`)).toBeTruthy();
    expect(screen.getByTestId(`bank-entry-card-${sampleEntry2.id}`)).toBeTruthy();
  });

  it('shows empty state when no entries', async () => {
    const { BankEntryList } = await import('@/components/bank/bank-entry-list');
    const { render, screen } = await import('@testing-library/react');

    render(
      createElement(BankEntryList, {
        entries: [],
        onEdit: vi.fn(),
        onArchive: vi.fn(),
      })
    );

    expect(screen.getByTestId('bank-empty-state')).toBeTruthy();
    expect(screen.getByText(/No entries in this category/)).toBeTruthy();
  });

  it('sorts entries by most recently updated first', async () => {
    const { BankEntryList } = await import('@/components/bank/bank-entry-list');
    const { render, screen } = await import('@testing-library/react');

    // sampleEntry2 has later updatedAt, should appear first
    render(
      createElement(BankEntryList, {
        entries: [sampleEntry, sampleEntry2],
        onEdit: vi.fn(),
        onArchive: vi.fn(),
      })
    );

    const list = screen.getByTestId('bank-entry-list');
    const cards = list.querySelectorAll('[data-testid^="bank-entry-card-"]');
    expect(cards.length).toBe(2);
    // sampleEntry2 (updatedAt: 2024-07-01) should be first
    expect(cards[0].getAttribute('data-testid')).toBe('bank-entry-card-entry-2');
    expect(cards[1].getAttribute('data-testid')).toBe('bank-entry-card-entry-1');
  });
});

describe('BankPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('fetches entries on mount and displays them', async () => {
    const { BankPage } = await import('@/components/bank/bank-page');
    const { render, screen, waitFor } = await import('@testing-library/react');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([sampleEntry, sampleEntry2]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(createElement(BankPage));

    await waitFor(() => {
      expect(screen.getByTestId('bank-page')).toBeTruthy();
      expect(screen.getByTestId(`bank-entry-card-${sampleEntry.id}`)).toBeTruthy();
    });
  });

  it('shows add entry button and opens create form', async () => {
    const { BankPage } = await import('@/components/bank/bank-page');
    const { render, screen, waitFor, fireEvent } = await import('@testing-library/react');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(createElement(BankPage));

    await waitFor(() => {
      expect(screen.getByTestId('add-entry-btn')).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId('add-entry-btn'));
    expect(screen.getByTestId('create-form-container')).toBeTruthy();
  });

  it('shows error state on fetch failure', async () => {
    const { BankPage } = await import('@/components/bank/bank-page');
    const { render, screen, waitFor } = await import('@testing-library/react');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network error'));

    render(createElement(BankPage));

    await waitFor(() => {
      expect(screen.getByTestId('bank-error')).toBeTruthy();
    });
  });
});
