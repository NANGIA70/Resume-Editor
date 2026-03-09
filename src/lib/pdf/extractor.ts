/**
 * PDF Text Extraction and Validation
 *
 * Extracts text content from PDF files using pdf-parse v1.1.1.
 * Provides text normalization to clean common PDF extraction artifacts,
 * and heuristic detection of image-based (scanned) PDFs.
 */

// Import from lib/pdf-parse directly to avoid the pdf-parse index.js
// test-mode check that tries to read a non-existent test fixture file.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse/lib/pdf-parse');

/** Maximum allowed file size for upload (10MB) */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

/** Minimum extracted text length to consider a PDF text-based (100 chars) */
export const MIN_TEXT_LENGTH = 100;

/**
 * Extract text content from a PDF buffer.
 *
 * @param buffer - The PDF file as a Buffer
 * @returns Object with extracted text and page count
 * @throws Error if the buffer is empty, corrupt, or not a valid PDF
 */
export async function extractTextFromPdf(
  buffer: Buffer
): Promise<{ text: string; pageCount: number }> {
  if (!buffer || buffer.length === 0) {
    throw new Error('PDF buffer is empty');
  }

  const result = await pdfParse(buffer);
  return {
    text: result.text,
    pageCount: result.numpages,
  };
}

/**
 * Detect whether a PDF is image-based (scanned) based on extracted text.
 *
 * Uses a heuristic: if the extracted text has fewer than 50 characters
 * per page, the PDF likely contains scanned images rather than selectable text.
 *
 * @param text - The extracted text from the PDF
 * @param pageCount - The number of pages in the PDF
 * @returns true if the PDF appears to be image-based
 */
export function isImageBasedPdf(text: string, pageCount: number): boolean {
  return text.trim().length < pageCount * 50;
}

/**
 * Normalize extracted PDF text by cleaning common extraction artifacts.
 *
 * Handles:
 * - Smart quotes (curly) to straight quotes
 * - Em dashes and en dashes to hyphens
 * - Bullet characters to plain text markers
 * - Collapsed multiple consecutive newlines to double newline
 * - Trimmed leading/trailing whitespace per line
 *
 * @param text - Raw text extracted from a PDF
 * @returns Cleaned text ready for Claude API processing
 */
export function normalizeExtractedText(text: string): string {
  if (!text) return '';

  let normalized = text;

  // Replace smart single quotes with straight quotes
  normalized = normalized.replace(/[\u2018\u2019\u201B]/g, "'");

  // Replace smart double quotes with straight quotes
  normalized = normalized.replace(/[\u201C\u201D]/g, '"');

  // Replace em dashes and en dashes with hyphens
  normalized = normalized.replace(/[\u2014\u2013]/g, '-');

  // Replace bullet characters with plain text markers
  normalized = normalized.replace(/[\u2022\u25E6\u25CF\u25CB\u2023\u2043]/g, '-');

  // Trim leading/trailing whitespace per line
  normalized = normalized
    .split('\n')
    .map((line) => line.trim())
    .join('\n');

  // Collapse multiple consecutive newlines to double newline
  normalized = normalized.replace(/\n{3,}/g, '\n\n');

  return normalized;
}
