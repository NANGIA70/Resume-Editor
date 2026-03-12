/**
 * Tests for JD input UI components.
 *
 * Covers: KeywordTagEditor (add/remove/dedup keywords),
 * and useCreateJd, useLoadJds, useDeleteJd, useAnalyzeJd hooks.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KeywordTagEditor } from '@/components/jd/keyword-tag-editor';
import { useCreateJd, useLoadJds, useDeleteJd, useAnalyzeJd } from '@/hooks/use-jd-api';
import { renderHook } from '@testing-library/react';

// ─── KeywordTagEditor Tests ───────────────────────────────────

describe('KeywordTagEditor', () => {
  const mockOnChange = vi.fn();

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  it('renders keyword badges for each keyword', () => {
    render(
      <KeywordTagEditor
        keywords={['react', 'typescript', 'node.js']}
        onKeywordsChange={mockOnChange}
      />
    );
    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('typescript')).toBeInTheDocument();
    expect(screen.getByText('node.js')).toBeInTheDocument();
  });

  it('displays keyword count text', () => {
    render(
      <KeywordTagEditor
        keywords={['react', 'typescript', 'node.js']}
        onKeywordsChange={mockOnChange}
      />
    );
    expect(screen.getByText(/3 keywords/i)).toBeInTheDocument();
  });

  it('removes a keyword when X button is clicked', async () => {
    render(
      <KeywordTagEditor
        keywords={['react', 'typescript', 'node.js']}
        onKeywordsChange={mockOnChange}
      />
    );

    // Each keyword has a remove button
    const removeButtons = screen.getAllByRole('button', { name: /remove/i });
    expect(removeButtons).toHaveLength(3);

    // Click remove on 'typescript'
    await userEvent.click(removeButtons[1]);
    expect(mockOnChange).toHaveBeenCalledWith(['react', 'node.js']);
  });

  it('adds a keyword when Enter is pressed in the input', async () => {
    render(
      <KeywordTagEditor
        keywords={['react']}
        onKeywordsChange={mockOnChange}
      />
    );

    const input = screen.getByPlaceholderText(/add keyword/i);
    await userEvent.type(input, 'vue{Enter}');
    expect(mockOnChange).toHaveBeenCalledWith(['react', 'vue']);
  });

  it('trims whitespace from new keywords', async () => {
    render(
      <KeywordTagEditor
        keywords={['react']}
        onKeywordsChange={mockOnChange}
      />
    );

    const input = screen.getByPlaceholderText(/add keyword/i);
    await userEvent.type(input, '  vue  {Enter}');
    expect(mockOnChange).toHaveBeenCalledWith(['react', 'vue']);
  });

  it('does not add duplicate keywords (case-insensitive)', async () => {
    render(
      <KeywordTagEditor
        keywords={['react', 'vue']}
        onKeywordsChange={mockOnChange}
      />
    );

    const input = screen.getByPlaceholderText(/add keyword/i);
    await userEvent.type(input, 'React{Enter}');
    // Should not call onChange since 'react' already exists
    expect(mockOnChange).not.toHaveBeenCalled();
  });

  it('does not add empty keywords', async () => {
    render(
      <KeywordTagEditor
        keywords={['react']}
        onKeywordsChange={mockOnChange}
      />
    );

    const input = screen.getByPlaceholderText(/add keyword/i);
    await userEvent.type(input, '   {Enter}');
    expect(mockOnChange).not.toHaveBeenCalled();
  });

  it('clears input after adding a keyword', async () => {
    render(
      <KeywordTagEditor
        keywords={['react']}
        onKeywordsChange={mockOnChange}
      />
    );

    const input = screen.getByPlaceholderText(/add keyword/i) as HTMLInputElement;
    await userEvent.type(input, 'vue{Enter}');
    expect(input.value).toBe('');
  });

  it('shows singular "keyword" for count of 1', () => {
    render(
      <KeywordTagEditor
        keywords={['react']}
        onKeywordsChange={mockOnChange}
      />
    );
    expect(screen.getByText(/1 keyword(?!s)/i)).toBeInTheDocument();
  });

  it('shows empty state when no keywords', () => {
    render(
      <KeywordTagEditor
        keywords={[]}
        onKeywordsChange={mockOnChange}
      />
    );
    expect(screen.getByText(/0 keywords/i)).toBeInTheDocument();
  });
});

// ─── JD API Hooks Tests ───────────────────────────────────────

describe('useCreateJd', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('returns createJd function, isCreating=false, and error=null initially', () => {
    const { result } = renderHook(() => useCreateJd());
    expect(result.current.createJd).toBeTypeOf('function');
    expect(result.current.isCreating).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('calls POST /api/jd with provided data and returns created JD', async () => {
    const mockJd = { id: '1', label: 'Test', content: 'content', keywords: null, analysis: null, companyName: null, roleTitle: null, url: null, createdAt: '2026-01-01', updatedAt: '2026-01-01', archived: false };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockJd),
    });

    const { result } = renderHook(() => useCreateJd());

    let created: unknown;
    await act(async () => {
      created = await result.current.createJd({
        label: 'Test',
        content: 'content',
      });
    });

    expect(global.fetch).toHaveBeenCalledWith('/api/jd', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }));
    expect(created).toEqual(mockJd);
  });

  it('sets error on fetch failure', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: 'Validation failed' }),
    });

    const { result } = renderHook(() => useCreateJd());

    await act(async () => {
      await result.current.createJd({ label: 'Test', content: 'x' });
    });

    expect(result.current.error).toBe('Validation failed');
  });
});

describe('useLoadJds', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('fetches JDs on mount and returns them', async () => {
    const mockJds = [
      { id: '1', label: 'JD 1', content: 'content 1', keywords: null, analysis: null, companyName: null, roleTitle: null, url: null, createdAt: '2026-01-01', updatedAt: '2026-01-01', archived: false },
    ];
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockJds),
    });

    const { result } = renderHook(() => useLoadJds());

    await waitFor(() => {
      expect(result.current.jds).toEqual(mockJds);
    });

    expect(result.current.isLoading).toBe(false);
  });

  it('provides a refresh function that re-fetches', async () => {
    const mockJds1 = [{ id: '1', label: 'JD 1', content: 'c', keywords: null, analysis: null, companyName: null, roleTitle: null, url: null, createdAt: '2026-01-01', updatedAt: '2026-01-01', archived: false }];
    const mockJds2 = [{ id: '1', label: 'JD 1', content: 'c', keywords: null, analysis: null, companyName: null, roleTitle: null, url: null, createdAt: '2026-01-01', updatedAt: '2026-01-01', archived: false }, { id: '2', label: 'JD 2', content: 'c2', keywords: null, analysis: null, companyName: null, roleTitle: null, url: null, createdAt: '2026-01-02', updatedAt: '2026-01-02', archived: false }];

    (global.fetch as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockJds1) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockJds2) });

    const { result } = renderHook(() => useLoadJds());

    await waitFor(() => {
      expect(result.current.jds).toHaveLength(1);
    });

    await act(async () => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.jds).toHaveLength(2);
    });
  });
});

describe('useDeleteJd', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('calls DELETE /api/jd/[id]', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ id: '1', archived: true }),
    });

    const { result } = renderHook(() => useDeleteJd());

    await act(async () => {
      await result.current.deleteJd('1');
    });

    expect(global.fetch).toHaveBeenCalledWith('/api/jd/1', expect.objectContaining({
      method: 'DELETE',
    }));
  });
});

describe('useAnalyzeJd', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('calls POST /api/jd/[id]/analyze and returns updated JD', async () => {
    const mockUpdated = { id: '1', label: 'Test', content: 'c', keywords: ['react'], analysis: { hardSkills: [], softSkills: [], keywords: ['react'], experienceLevel: 'senior', educationRequirements: [], industryTerms: [], priorities: [] }, companyName: null, roleTitle: null, url: null, createdAt: '2026-01-01', updatedAt: '2026-01-01', archived: false };
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockUpdated),
    });

    const { result } = renderHook(() => useAnalyzeJd());

    let analyzed: unknown;
    await act(async () => {
      analyzed = await result.current.analyzeJd('1');
    });

    expect(global.fetch).toHaveBeenCalledWith('/api/jd/1/analyze', expect.objectContaining({
      method: 'POST',
    }));
    expect(analyzed).toEqual(mockUpdated);
  });
});
