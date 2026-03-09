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

// ===== SectionEntryForm Dispatcher Tests =====

import { SectionEntryForm } from '@/components/editor/section-entry-form';
import type { ResumeSection, ResumeEntry } from '@/types/resume';

const makeEntry = (overrides?: Partial<ResumeEntry>): ResumeEntry => ({
  id: 'entry-1',
  title: 'Test Title',
  organization: 'Test Org',
  location: 'Test Location',
  startDate: '2023-01',
  endDate: '2024-01',
  url: 'https://example.com',
  bullets: [{ id: 'bullet-1', text: 'Did something', visible: true }],
  skills: ['TypeScript', 'React'],
  visible: true,
  ...overrides,
});

const makeSection = (type: ResumeSection['type'], overrides?: Partial<ResumeSection>): ResumeSection => ({
  id: 'sec-1',
  type,
  title: 'Test Section',
  order: 0,
  entries: [makeEntry()],
  visible: true,
  ...overrides,
});

describe('SectionEntryForm dispatcher', () => {
  it('dispatches to ExperienceEntryForm for type experience', () => {
    const section = makeSection('experience');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    // Experience form shows "Job Title" label
    expect(screen.getByLabelText('Job Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Organization')).toBeInTheDocument();
  });

  it('dispatches to ExperienceEntryForm for type volunteer', () => {
    const section = makeSection('volunteer');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Job Title')).toBeInTheDocument();
  });

  it('dispatches to EducationEntryForm for type education', () => {
    const section = makeSection('education');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Degree')).toBeInTheDocument();
    expect(screen.getByLabelText('Institution')).toBeInTheDocument();
  });

  it('dispatches to SkillsEntryForm for type skills', () => {
    const section = makeSection('skills');
    const entry = makeEntry({ title: 'Languages', skills: ['TypeScript', 'Python'] });
    render(<SectionEntryForm section={section} entry={entry} />);
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('Skills (comma-separated)')).toBeInTheDocument();
  });

  it('dispatches to ProjectEntryForm for type projects', () => {
    const section = makeSection('projects');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Project Name')).toBeInTheDocument();
    expect(screen.getByLabelText('URL')).toBeInTheDocument();
  });

  it('dispatches to CertificationEntryForm for type certifications', () => {
    const section = makeSection('certifications');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Certification Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Issuer')).toBeInTheDocument();
  });

  it('dispatches to CustomEntryForm for type custom', () => {
    const section = makeSection('custom');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Organization')).toBeInTheDocument();
    expect(screen.getByLabelText('Location')).toBeInTheDocument();
  });
});

// ===== Individual Entry Form Tests =====

describe('ExperienceEntryForm', () => {
  it('renders title, organization, location, dates, and bullets fields', () => {
    const section = makeSection('experience');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Job Title')).toHaveValue('Test Title');
    expect(screen.getByLabelText('Organization')).toHaveValue('Test Org');
    expect(screen.getByLabelText('Location')).toHaveValue('Test Location');
    expect(screen.getByLabelText('Start Date')).toHaveValue('2023-01');
    expect(screen.getByLabelText('End Date')).toHaveValue('2024-01');
    expect(screen.getByDisplayValue('Did something')).toBeInTheDocument();
  });

  it('calls updateEntry when title changes', () => {
    const section = makeSection('experience');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    fireEvent.change(screen.getByLabelText('Job Title'), {
      target: { value: 'New Title' },
    });
    expect(mockUpdateEntry).toHaveBeenCalledWith('sec-1', 'entry-1', { title: 'New Title' });
  });
});

describe('EducationEntryForm', () => {
  it('renders degree, institution, location, dates fields', () => {
    const section = makeSection('education');
    render(<SectionEntryForm section={section} entry={section.entries[0]} />);
    expect(screen.getByLabelText('Degree')).toHaveValue('Test Title');
    expect(screen.getByLabelText('Institution')).toHaveValue('Test Org');
    expect(screen.getByLabelText('Location')).toHaveValue('Test Location');
    expect(screen.getByLabelText('Start Date')).toHaveValue('2023-01');
    expect(screen.getByLabelText('End Date')).toHaveValue('2024-01');
  });
});

describe('SkillsEntryForm', () => {
  it('renders category and comma-separated skills fields', () => {
    const entry = makeEntry({ title: 'Languages', skills: ['TypeScript', 'Python'] });
    const section = makeSection('skills');
    render(<SectionEntryForm section={section} entry={entry} />);
    expect(screen.getByLabelText('Category')).toHaveValue('Languages');
    expect(screen.getByLabelText('Skills (comma-separated)')).toHaveValue('TypeScript, Python');
  });

  it('calls updateEntry with parsed skills array on change', () => {
    const entry = makeEntry({ title: 'Languages', skills: ['TypeScript'] });
    const section = makeSection('skills');
    render(<SectionEntryForm section={section} entry={entry} />);
    fireEvent.change(screen.getByLabelText('Skills (comma-separated)'), {
      target: { value: 'TypeScript, Go, Rust' },
    });
    expect(mockUpdateEntry).toHaveBeenCalledWith('sec-1', 'entry-1', {
      skills: ['TypeScript', 'Go', 'Rust'],
    });
  });
});
