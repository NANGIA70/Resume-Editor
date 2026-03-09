/**
 * Split-pane layout tests for Phase 2 editor.
 *
 * Tests EditorLayout, EditorPanel, and PreviewPanel components.
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeAll, vi } from 'vitest';

// Mock ResizeObserver for react-resizable-panels
beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

// Mock the Zustand store to avoid needing the full store in tests
vi.mock('@/lib/store/resume-store', () => ({
  useResumeStore: vi.fn((selector?: unknown) => {
    const mockState = {
      document: {
        metadata: {
          firstName: 'Test',
          lastName: 'User',
          email: 'test@test.com',
        },
        sections: [],
        templateId: 'classic',
      },
      updateMetadata: vi.fn(),
      updateSection: vi.fn(),
      addSection: vi.fn(),
      removeSection: vi.fn(),
      addEntry: vi.fn(),
      removeEntry: vi.fn(),
      updateEntry: vi.fn(),
      addBullet: vi.fn(),
      removeBullet: vi.fn(),
      updateBullet: vi.fn(),
      resetToSample: vi.fn(),
      setTemplateId: vi.fn(),
    };
    return typeof selector === 'function' ? selector(mockState) : mockState;
  }),
}));

// Mock the template-selector and resume-form to isolate layout tests
vi.mock('@/components/template-selector', () => ({
  TemplateSelector: () => <div data-testid="template-selector">TemplateSelector</div>,
}));

vi.mock('@/components/resume-form', () => ({
  ResumeForm: () => <div data-testid="resume-form">ResumeForm</div>,
}));

// Mock the latex templates index to avoid import issues in tests
vi.mock('@/lib/latex/templates/index', () => ({
  templates: {},
}));

import { EditorLayout } from '@/components/editor/editor-layout';
import { EditorPanel } from '@/components/editor/editor-panel';
import { PreviewPanel } from '@/components/editor/preview-panel';

describe('EditorLayout', () => {
  it('renders with data-testid="editor-layout"', () => {
    render(<EditorLayout />);
    expect(screen.getByTestId('editor-layout')).toBeInTheDocument();
  });

  it('renders a resize handle between panels', () => {
    render(<EditorLayout />);
    // The shadcn ResizableHandle renders an element with data-slot="resizable-handle"
    const handle = document.querySelector('[data-slot="resizable-handle"]');
    expect(handle).toBeInTheDocument();
  });

  it('renders both editor and preview panels', () => {
    render(<EditorLayout />);
    expect(screen.getByTestId('editor-panel')).toBeInTheDocument();
    expect(screen.getByTestId('preview-panel')).toBeInTheDocument();
  });
});

describe('EditorPanel', () => {
  it('renders with data-testid="editor-panel"', () => {
    render(<EditorPanel />);
    expect(screen.getByTestId('editor-panel')).toBeInTheDocument();
  });

  it('has overflow-auto for independent scrolling', () => {
    render(<EditorPanel />);
    const panel = screen.getByTestId('editor-panel');
    expect(panel.className).toContain('overflow-auto');
  });

  it('renders the ResumeForm component', () => {
    render(<EditorPanel />);
    expect(screen.getByTestId('resume-form')).toBeInTheDocument();
  });

  it('renders the TemplateSelector component', () => {
    render(<EditorPanel />);
    expect(screen.getByTestId('template-selector')).toBeInTheDocument();
  });
});

describe('PreviewPanel', () => {
  it('renders with data-testid="preview-panel"', () => {
    render(<PreviewPanel />);
    expect(screen.getByTestId('preview-panel')).toBeInTheDocument();
  });

  it('renders a placeholder element for PDF preview', () => {
    render(<PreviewPanel />);
    expect(screen.getByText('PDF Preview')).toBeInTheDocument();
    expect(screen.getByText('Live preview will appear here')).toBeInTheDocument();
  });
});
