import { describe, it, expect } from 'vitest';
import { escapeLatex, escapeLatexUrl } from '@/lib/latex/escape';

describe('LaTeX Escaping', () => {
  describe('escapeLatex - special characters', () => {
    it('escapes # character', () => {
      expect(escapeLatex('#')).toBe('\\#');
    });

    it('escapes $ character', () => {
      expect(escapeLatex('$')).toBe('\\$');
    });

    it('escapes % character', () => {
      expect(escapeLatex('%')).toBe('\\%');
    });

    it('escapes & character', () => {
      expect(escapeLatex('&')).toBe('\\&');
    });

    it('escapes \\ character', () => {
      expect(escapeLatex('\\')).toBe('\\textbackslash{}');
    });

    it('escapes ^ character', () => {
      expect(escapeLatex('^')).toBe('\\textasciicircum{}');
    });

    it('escapes _ character', () => {
      expect(escapeLatex('_')).toBe('\\_');
    });

    it('escapes { character', () => {
      expect(escapeLatex('{')).toBe('\\{');
    });

    it('escapes } character', () => {
      expect(escapeLatex('}')).toBe('\\}');
    });

    it('escapes ~ character', () => {
      expect(escapeLatex('~')).toBe('\\textasciitilde{}');
    });
  });

  describe('escapeLatex - multiple special chars in one string', () => {
    it('escapes multiple special characters in AT&T Corp. #1', () => {
      const result = escapeLatex('AT&T Corp. #1');
      expect(result).toContain('\\&');
      expect(result).toContain('\\#');
      expect(result).toBe('AT\\&T Corp. \\#1');
    });
  });

  describe('escapeLatex - edge cases', () => {
    it('returns empty string for empty input', () => {
      expect(escapeLatex('')).toBe('');
    });

    it('returns empty string for undefined input', () => {
      expect(escapeLatex(undefined as unknown as string)).toBe('');
    });

    it('returns empty string for null input', () => {
      expect(escapeLatex(null as unknown as string)).toBe('');
    });
  });

  describe('escapeLatex - smart quotes', () => {
    it('converts left double quote to LaTeX opening double quote', () => {
      expect(escapeLatex('\u201C')).toBe('``');
    });

    it('converts right double quote to LaTeX closing double quote', () => {
      expect(escapeLatex('\u201D')).toBe("''");
    });

    it('converts left single quote to LaTeX opening single quote', () => {
      expect(escapeLatex('\u2018')).toBe('`');
    });

    it('converts right single quote to LaTeX closing single quote', () => {
      expect(escapeLatex('\u2019')).toBe("'");
    });

    it('handles smart quotes in a sentence', () => {
      const input = '\u201CHello World\u201D';
      const result = escapeLatex(input);
      expect(result).toBe("``Hello World''");
    });
  });

  describe('escapeLatexUrl', () => {
    it('escapes # in URL context', () => {
      const result = escapeLatexUrl('https://example.com/path#section');
      expect(result).toBe('https://example.com/path\\#section');
    });

    it('escapes % in URL context', () => {
      const result = escapeLatexUrl('https://example.com/100%25');
      expect(result).toBe('https://example.com/100\\%25');
    });

    it('escapes \\ in URL context', () => {
      const result = escapeLatexUrl('https://example.com/path\\file');
      expect(result).toBe('https://example.com/path\\\\file');
    });

    it('returns empty string for empty URL', () => {
      expect(escapeLatexUrl('')).toBe('');
    });

    it('returns empty string for undefined URL', () => {
      expect(escapeLatexUrl(undefined as unknown as string)).toBe('');
    });

    it('does not escape other special chars in URLs', () => {
      // & and _ are valid in URLs and should not be escaped
      const result = escapeLatexUrl('https://example.com/page?a=1&b=2');
      expect(result).toBe('https://example.com/page?a=1&b=2');
    });
  });
});
