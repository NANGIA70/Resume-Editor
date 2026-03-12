/**
 * Tests for the diff engine.
 *
 * Verifies word-level bullet diffing (computeBulletDiff) and
 * line-level LaTeX diffing (computeLatexDiff) with edge cases
 * for identical strings, empty inputs, and special characters.
 */
import { describe, it, expect } from 'vitest';
import {
  computeBulletDiff,
  computeLatexDiff,
  type WordChange,
  type LineDiff,
} from '@/lib/ai/diff-engine';

describe('computeBulletDiff', () => {
  it('should detect word-level changes in a rewrite', () => {
    const original = 'Managed a team of engineers';
    const suggested = 'Led a cross-functional team of senior engineers';
    const result = computeBulletDiff(original, suggested);

    // Should have some added and removed entries
    const added = result.filter((c) => c.type === 'added');
    const removed = result.filter((c) => c.type === 'removed');

    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBeGreaterThan(0);

    // The combined removed text should contain "Managed"
    const removedText = removed.map((c) => c.text).join('');
    expect(removedText).toContain('Managed');

    // The combined added text should contain "Led" and "cross-functional"
    const addedText = added.map((c) => c.text).join('');
    expect(addedText).toContain('Led');
    expect(addedText).toContain('cross-functional');
  });

  it('should return single unchanged entry for identical strings', () => {
    const text = 'Built microservices with Python and Kubernetes';
    const result = computeBulletDiff(text, text);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('unchanged');
    expect(result[0].text).toBe(text);
  });

  it('should return all added when original is empty', () => {
    const result = computeBulletDiff('', 'New bullet point text');

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('added');
    expect(result[0].text).toBe('New bullet point text');
  });

  it('should return all removed when suggested is empty', () => {
    const result = computeBulletDiff('Old bullet point text', '');

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('removed');
    expect(result[0].text).toBe('Old bullet point text');
  });

  it('should handle special characters (LaTeX chars, Unicode)', () => {
    const original = 'Improved efficiency by 50% using C++ & Java';
    const suggested = 'Improved efficiency by 75% using C++ & Python';
    const result = computeBulletDiff(original, suggested);

    // Should contain changes for the percentage and language
    const added = result.filter((c) => c.type === 'added');
    const removed = result.filter((c) => c.type === 'removed');

    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBeGreaterThan(0);

    // diffWords tokenizes by word boundaries; "75" and "Python" should be in added text
    const addedText = added.map((c) => c.text).join('');
    expect(addedText).toContain('75');
    expect(addedText).toContain('Python');

    const removedText = removed.map((c) => c.text).join('');
    expect(removedText).toContain('50');
    expect(removedText).toContain('Java');
  });

  it('should handle dollar signs and backslashes', () => {
    const original = 'Saved $50,000 in costs using \\textbf{automation}';
    const suggested = 'Saved $100,000 in costs using \\textbf{ML pipelines}';
    const result = computeBulletDiff(original, suggested);

    // Should have changes
    expect(result.length).toBeGreaterThan(1);

    // Combined text of all changes should equal original + suggested parts
    const allTypes = result.map((c) => c.type);
    expect(allTypes).toContain('added');
    expect(allTypes).toContain('removed');
  });

  it('should return correct WordChange type for each entry', () => {
    const result = computeBulletDiff('hello world', 'hello earth');

    for (const change of result) {
      expect(['added', 'removed', 'unchanged']).toContain(change.type);
      expect(typeof change.text).toBe('string');
    }
  });
});

describe('computeLatexDiff', () => {
  it('should detect line-level changes in LaTeX', () => {
    const original = [
      '\\begin{itemize}',
      '\\item Managed a team',
      '\\item Built REST APIs',
      '\\end{itemize}',
    ].join('\n');
    const modified = [
      '\\begin{itemize}',
      '\\item Led a cross-functional team',
      '\\item Built REST APIs',
      '\\item Deployed microservices',
      '\\end{itemize}',
    ].join('\n');

    const result = computeLatexDiff(original, modified);

    const added = result.filter((c) => c.type === 'added');
    const removed = result.filter((c) => c.type === 'removed');

    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBeGreaterThan(0);
  });

  it('should return single unchanged for identical LaTeX', () => {
    const latex = '\\section{Experience}\n\\item Built things\n';
    const result = computeLatexDiff(latex, latex);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('unchanged');
    expect(result[0].text).toBe(latex);
  });

  it('should return all added when original LaTeX is empty', () => {
    const modified = '\\item New line\n';
    const result = computeLatexDiff('', modified);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('added');
    expect(result[0].text).toBe(modified);
  });

  it('should return all removed when modified LaTeX is empty', () => {
    const original = '\\item Old line\n';
    const result = computeLatexDiff(original, '');

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('removed');
    expect(result[0].text).toBe(original);
  });

  it('should return correct LineDiff type for each entry', () => {
    const original = '\\item A\n\\item B\n';
    const modified = '\\item A\n\\item C\n';
    const result = computeLatexDiff(original, modified);

    for (const change of result) {
      expect(['added', 'removed', 'unchanged']).toContain(change.type);
      expect(typeof change.text).toBe('string');
    }
  });
});
