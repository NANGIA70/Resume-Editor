/**
 * Split-pane layout tests for Phase 2 editor.
 *
 * Tests EditorLayout, EditorPanel, and PreviewPanel components.
 */

import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeAll, vi } from 'vitest';

// Mock ResizeObserver for react-resizable-panels
beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

// Mock the Zustand store with temporal support for undo/redo toolbar
vi.mock('@/lib/store/resume-store', () => {
  const mockTemporalState = {
    undo: vi.fn(),
    redo: vi.fn(),
    clear: vi.fn(),
    pastStates: [] as unknown[],
    futureStates: [] as unknown[],
    isTracking: true,
    pause: vi.fn(),
    resume: vi.fn(),
    setOnSave: vi.fn(),
  };

  const mockTemporalStore = Object.assign(
    (selector?: unknown) =>
      typeof selector === 'function'
        ? (selector as (s: typeof mockTemporalState) => unknown)(mockTemporalState)
        : mockTemporalState,
    {
      getState: () => mockTemporalState,
      subscribe: vi.fn(() => () => {}),
      setState: vi.fn(),
      destroy: vi.fn(),
    }
  );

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

  const useResumeStore = Object.assign(
    vi.fn((selector?: unknown) =>
      typeof selector === 'function'
        ? (selector as (s: typeof mockState) => unknown)(mockState)
        : mockState
    ),
    { temporal: mockTemporalStore }
  );

  return { useResumeStore };
});

// Mock next/navigation for TailoringToolbar (uses useRouter) and PreviewPanel (uses useParams)
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: 'test-resume-id' }),
}));

// Mock the tailoring store for TailoringToolbar integration
vi.mock('@/lib/store/tailoring-store', () => ({
  useTailoringStore: vi.fn((selector?: unknown) => {
    const state = {
      matchScore: null,
      jdAnalysis: null,
      currentJd: null,
      suggestions: [],
      swapSuggestions: [],
      suggestionDecisions: {},
      showLatexDiff: false,
      originalRawLatex: null,
      tailoringIntensity: 'keyword',
      acceptAllSuggestions: vi.fn(),
      rejectAllSuggestions: vi.fn(),
      toggleLatexDiff: vi.fn(),
    };
    return typeof selector === 'function' ? (selector as (s: typeof state) => unknown)(state) : state;
  }),
}));

// Mock the template-selector and resume-form to isolate layout tests
vi.mock('@/components/template-selector', () => ({
  TemplateSelector: () => <div data-testid="template-selector">TemplateSelector</div>,
}));

vi.mock('@/components/editor/metadata-form', () => ({
  MetadataForm: () => <div data-testid="metadata-form">MetadataForm</div>,
}));

vi.mock('@/components/editor/summary-form', () => ({
  SummaryForm: () => <div data-testid="summary-form">SummaryForm</div>,
}));

vi.mock('@/components/editor/section-list', () => ({
  SectionList: () => <div data-testid="section-list">SectionList</div>,
}));

// Mock the latex templates index to avoid import issues in tests
vi.mock('@/lib/latex/templates/index', () => ({
  templates: {},
}));

// Mock the useDebouncedCompile hook so PreviewPanel doesn't make fetch calls
vi.mock('@/hooks/use-debounced-compile', () => ({
  useDebouncedCompile: vi.fn(() => ({
    pdfUrl: null,
    isCompiling: false,
    error: null,
    compile: vi.fn(),
  })),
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
    // Both desktop and mobile layouts render (CSS hides one), so use getAllByTestId
    const editorPanels = screen.getAllByTestId('editor-panel');
    const previewPanels = screen.getAllByTestId('preview-panel');
    expect(editorPanels.length).toBeGreaterThanOrEqual(1);
    expect(previewPanels.length).toBeGreaterThanOrEqual(1);
  });
});

describe('EditorPanel', () => {
  it('renders with data-testid="editor-panel"', () => {
    render(<EditorPanel />);
    expect(screen.getByTestId('editor-panel')).toBeInTheDocument();
  });

  it('has flex-col layout with scrollable content area', () => {
    render(<EditorPanel />);
    const panel = screen.getByTestId('editor-panel');
    expect(panel.className).toContain('flex');
    expect(panel.className).toContain('flex-col');
    // The scrollable content area is the child div
    const scrollArea = panel.querySelector('.overflow-auto');
    expect(scrollArea).toBeInTheDocument();
  });

  it('renders the section form components', async () => {
    render(<EditorPanel />);
    expect(screen.getByTestId('metadata-form')).toBeInTheDocument();
    expect(screen.getByTestId('summary-form')).toBeInTheDocument();
    // SectionList is loaded via next/dynamic with ssr: false, so it resolves asynchronously
    await waitFor(() => {
      expect(screen.getByTestId('section-list')).toBeInTheDocument();
    });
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

  it('renders the preview toolbar', () => {
    render(<PreviewPanel />);
    expect(screen.getByTestId('preview-toolbar')).toBeInTheDocument();
  });

  it('renders a placeholder when no PDF is loaded', () => {
    render(<PreviewPanel />);
    expect(screen.getByText('Preview will appear here')).toBeInTheDocument();
  });
});
