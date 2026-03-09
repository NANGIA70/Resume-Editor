/**
 * Section form component tests for Plan 02-03.
 *
 * Tests MetadataForm, SummaryForm, SectionEntryForm dispatcher,
 * and all section-type-specific entry form components.
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// --- Mock store ---

const mockUpdateMetadata = vi.fn();
const mockUpdateEntry = vi.fn();
const mockUpdateBullet = vi.fn();
const mockAddBullet = vi.fn();
const mockRemoveBullet = vi.fn();

const mockDocument = {
  metadata: {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    phone: '555-1234',
    location: 'NYC',
    linkedin: 'https://linkedin.com/in/johndoe',
    github: 'https://github.com/johndoe',
    website: 'https://johndoe.com',
    summary: 'A summary',
  },
  sections: [],
  templateId: 'classic',
};

vi.mock('@/lib/store/resume-store', () => ({
  useResumeStore: vi.fn((selector?: unknown) => {
    const state = {
      document: mockDocument,
      updateMetadata: mockUpdateMetadata,
      updateEntry: mockUpdateEntry,
      updateBullet: mockUpdateBullet,
      addBullet: mockAddBullet,
      removeBullet: mockRemoveBullet,
      updateSection: vi.fn(),
      addSection: vi.fn(),
      removeSection: vi.fn(),
      addEntry: vi.fn(),
      removeEntry: vi.fn(),
      setTemplateId: vi.fn(),
      resetToSample: vi.fn(),
    };
    return typeof selector === 'function' ? selector(state) : state;
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

// ===== MetadataForm Tests =====

import { MetadataForm } from '@/components/editor/metadata-form';

describe('MetadataForm', () => {
  it('renders input fields for all metadata properties', () => {
    render(<MetadataForm />);
    expect(screen.getByLabelText('First Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Last Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone')).toBeInTheDocument();
    expect(screen.getByLabelText('Location')).toBeInTheDocument();
    expect(screen.getByLabelText('LinkedIn')).toBeInTheDocument();
    expect(screen.getByLabelText('GitHub')).toBeInTheDocument();
    expect(screen.getByLabelText('Website')).toBeInTheDocument();
  });

  it('displays current metadata values in the inputs', () => {
    render(<MetadataForm />);
    expect(screen.getByLabelText('First Name')).toHaveValue('John');
    expect(screen.getByLabelText('Last Name')).toHaveValue('Doe');
    expect(screen.getByLabelText('Email')).toHaveValue('john@example.com');
  });

  it('calls updateMetadata with correct field when a field value changes', () => {
    render(<MetadataForm />);
    fireEvent.change(screen.getByLabelText('First Name'), {
      target: { value: 'Jane' },
    });
    expect(mockUpdateMetadata).toHaveBeenCalledWith({ firstName: 'Jane' });
  });
});

// ===== SummaryForm Tests =====

import { SummaryForm } from '@/components/editor/summary-form';

describe('SummaryForm', () => {
  it('renders a textarea with the current summary value', () => {
    render(<SummaryForm />);
    const textarea = screen.getByPlaceholderText('Brief professional summary...');
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveValue('A summary');
  });

  it('calls updateMetadata with summary when text changes', () => {
    render(<SummaryForm />);
    fireEvent.change(screen.getByPlaceholderText('Brief professional summary...'), {
      target: { value: 'Updated summary' },
    });
    expect(mockUpdateMetadata).toHaveBeenCalledWith({ summary: 'Updated summary' });
  });
});
