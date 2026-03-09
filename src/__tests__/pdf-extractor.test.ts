import { describe, it, expect } from 'vitest';
import {
  normalizeExtractedText,
  isImageBasedPdf,
  extractTextFromPdf,
  MAX_FILE_SIZE,
  MIN_TEXT_LENGTH,
} from '@/lib/pdf/extractor';

describe('normalizeExtractedText', () => {
  it('replaces smart single quotes with straight quotes', () => {
    const input = '\u2018hello\u2019 \u201Bworld';
    const result = normalizeExtractedText(input);
    expect(result).toBe("'hello' 'world");
  });

  it('replaces smart double quotes with straight quotes', () => {
    const input = '\u201Chello\u201D world';
    const result = normalizeExtractedText(input);
    expect(result).toBe('"hello" world');
  });

  it('replaces em dashes with hyphens', () => {
    const input = 'first\u2014second\u2013third';
    const result = normalizeExtractedText(input);
    expect(result).toBe('first-second-third');
  });

  it('collapses multiple consecutive newlines to double newline', () => {
    const input = 'line1\n\n\n\n\nline2';
    const result = normalizeExtractedText(input);
    expect(result).toBe('line1\n\nline2');
  });

  it('trims leading/trailing whitespace per line', () => {
    const input = '  hello  \n  world  ';
    const result = normalizeExtractedText(input);
    expect(result).toBe('hello\nworld');
  });

  it('replaces bullet characters with plain text marker', () => {
    const input = '\u2022 item1\n\u25E6 item2\n\u25CF item3';
    const result = normalizeExtractedText(input);
    expect(result).toBe('- item1\n- item2\n- item3');
  });

  it('handles combined artifacts in a single string', () => {
    const input = '  \u201CJohn\u2019s R\u00E9sum\u00E9\u201D  \n\n\n  \u2022 Led team\u2014amazing  ';
    const result = normalizeExtractedText(input);
    expect(result).toContain('"John\'s');
    expect(result).toContain('- Led team-amazing');
    expect(result).not.toContain('\n\n\n');
  });

  it('returns empty string for empty input', () => {
    expect(normalizeExtractedText('')).toBe('');
  });
});

describe('isImageBasedPdf', () => {
  it('returns true when text length is less than pageCount * 50', () => {
    expect(isImageBasedPdf('short', 3)).toBe(true); // 5 chars < 150
  });

  it('returns false for normal text-based PDFs', () => {
    const longText = 'A'.repeat(200);
    expect(isImageBasedPdf(longText, 2)).toBe(false); // 200 chars >= 100
  });

  it('returns true for empty text with any page count', () => {
    expect(isImageBasedPdf('', 1)).toBe(true);
    expect(isImageBasedPdf('   ', 1)).toBe(true); // trim() makes it empty
  });

  it('returns false when text exactly meets threshold', () => {
    const text = 'A'.repeat(100);
    expect(isImageBasedPdf(text, 2)).toBe(false); // 100 >= 100
  });
});

describe('extractTextFromPdf', () => {
  it('throws error for empty buffer', async () => {
    await expect(extractTextFromPdf(Buffer.alloc(0))).rejects.toThrow();
  });

  it('throws error for corrupt/non-PDF buffer', async () => {
    const garbage = Buffer.from('this is not a pdf');
    await expect(extractTextFromPdf(garbage)).rejects.toThrow();
  });
});

describe('constants', () => {
  it('MAX_FILE_SIZE is 10MB', () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });

  it('MIN_TEXT_LENGTH is 100', () => {
    expect(MIN_TEXT_LENGTH).toBe(100);
  });
});
