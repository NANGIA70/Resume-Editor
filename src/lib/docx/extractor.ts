/**
 * DOCX text extraction using mammoth.
 *
 * Extracts raw text from a .docx buffer for downstream
 * Claude-based resume parsing.
 */
import mammoth from 'mammoth';

/**
 * Extract raw text from a DOCX buffer.
 * Logs warnings (if any) but does not throw.
 */
export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  if (result.messages.length > 0) {
    console.warn('[docx] Extraction warnings:', result.messages);
  }
  return result.value;
}
