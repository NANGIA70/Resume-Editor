/**
 * DOCX Extractor Tests
 *
 * Tests the extractTextFromDocx function with mock mammoth.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock mammoth
vi.mock('mammoth', () => ({
  default: {
    extractRawText: vi.fn(),
  },
}));

import mammoth from 'mammoth';

describe('extractTextFromDocx', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns extracted text from a DOCX buffer', async () => {
    vi.mocked(mammoth.extractRawText).mockResolvedValue({
      value: 'John Doe\nSoftware Engineer\nExperience...',
      messages: [],
    });

    const { extractTextFromDocx } = await import('@/lib/docx/extractor');
    const buffer = Buffer.from('fake docx content');
    const text = await extractTextFromDocx(buffer);

    expect(text).toBe('John Doe\nSoftware Engineer\nExperience...');
    expect(mammoth.extractRawText).toHaveBeenCalledWith({ buffer });
  });

  it('logs warnings but does not throw', async () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(mammoth.extractRawText).mockResolvedValue({
      value: 'Some text',
      messages: [{ type: 'warning', message: 'Missing style' }] as any,
    });

    const { extractTextFromDocx } = await import('@/lib/docx/extractor');
    const buffer = Buffer.from('fake docx content');
    const text = await extractTextFromDocx(buffer);

    expect(text).toBe('Some text');
    expect(consoleSpy).toHaveBeenCalledWith(
      '[docx] Extraction warnings:',
      expect.arrayContaining([expect.objectContaining({ message: 'Missing style' })])
    );

    consoleSpy.mockRestore();
  });
});
