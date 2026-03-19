/**
 * POST /api/parse - Resume Upload and Parsing Endpoint
 *
 * Accepts a resume file via multipart/form-data (.pdf, .tex, or .zip),
 * extracts text, sends to Claude for structured parsing, and returns
 * an enriched ResumeDocument JSON.
 *
 * For .tex and .zip uploads, the original LaTeX source is preserved
 * in the rawLatex field of the returned document.
 *
 * Requires authentication via requireAuth().
 *
 * Error responses:
 * - 400: No file, unsupported type, or file too large
 * - 401: Unauthenticated
 * - 422: Image-based PDF or insufficient extracted text
 * - 502: Claude API error (temporarily unavailable)
 */

import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import {
  extractTextFromPdf,
  isImageBasedPdf,
  normalizeExtractedText,
  MAX_FILE_SIZE,
  MIN_TEXT_LENGTH,
} from '@/lib/pdf/extractor';
import { extractTextFromTex } from '@/lib/tex/extractor';
import { getAnthropicClient } from '@/lib/ai/client';
import {
  RESUME_PARSE_SYSTEM_PROMPT,
  resumeParseJsonSchema,
} from '@/lib/ai/prompts/resume-parse';
import { enrichParseResult } from '@/lib/ai/enrichment';
import type { ClaudeParseResult } from '@/lib/ai/enrichment';

/** Supported file extensions */
const SUPPORTED_EXTENSIONS = ['.pdf', '.tex', '.zip', '.docx'];

/** MIME types that .tex files may arrive as */
const TEX_MIME_TYPES = [
  'application/x-tex',
  'text/x-tex',
  'text/plain',
  'application/x-latex',
  'text/x-latex',
];

// Allow up to 60 seconds for Claude API calls (parsing can take 10-20s)
export const maxDuration = 60;

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  // 1. Extract file from FormData
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (err) {
    console.error('[parse] FormData extraction failed:', err);
    return NextResponse.json(
      { error: 'Invalid form data' },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    console.error('[parse] No file in FormData. Keys:', [...formData.keys()]);
    return NextResponse.json(
      { error: 'No file provided. Please upload a PDF, .tex, .zip, or .docx file.' },
      { status: 400 }
    );
  }

  console.log(`[parse] Received file: ${file.name} (${file.size} bytes, type: ${file.type})`);

  // 2. Validate file type
  const filename = file.name.toLowerCase();
  const extension = SUPPORTED_EXTENSIONS.find((ext) => filename.endsWith(ext));
  if (!extension) {
    return NextResponse.json(
      { error: 'Unsupported file type. Please upload a .pdf, .tex, .zip, or .docx file.' },
      { status: 400 }
    );
  }

  // 3. Validate file size (max 10MB for PDF/tex, zip has its own limit checked later)
  if (extension !== '.zip' && file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File size exceeds 10MB limit. Please upload a smaller file.' },
      { status: 400 }
    );
  }

  // 4. Route by file type
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let textForClaude: string;
  let rawLatex: string | undefined;

  if (extension === '.tex') {
    // --- .tex file path ---
    const texContent = buffer.toString('utf-8');
    rawLatex = texContent;
    textForClaude = extractTextFromTex(texContent);
    console.log(`[parse] TeX extracted: ${textForClaude.length} chars of readable text`);
  } else if (extension === '.zip') {
    // --- .zip file path (implemented in Task 3) ---
    // Import dynamically to avoid loading JSZip until needed
    const { extractTexFromZip, MAX_ZIP_SIZE } = await import('@/lib/tex/zip-extractor');

    if (file.size > MAX_ZIP_SIZE) {
      return NextResponse.json(
        { error: 'Zip file exceeds 50MB limit. Please upload a smaller archive.' },
        { status: 400 }
      );
    }

    try {
      const zipResult = await extractTexFromZip(buffer);
      rawLatex = zipResult.mainTexContent;
      textForClaude = extractTextFromTex(zipResult.mainTexContent);
      console.log(`[parse] Zip extracted: main file "${zipResult.mainTexFilename}", ${zipResult.allFiles.size} total files, ${textForClaude.length} chars of readable text`);
    } catch (err) {
      console.error('[parse] Zip extraction failed:', err);
      const message = err instanceof Error ? err.message : 'Failed to extract zip';
      return NextResponse.json(
        { error: message },
        { status: 422 }
      );
    }
  } else if (extension === '.docx') {
    // --- .docx file path ---
    const { extractTextFromDocx } = await import('@/lib/docx/extractor');
    textForClaude = await extractTextFromDocx(buffer);
    console.log(`[parse] DOCX extracted: ${textForClaude.length} chars`);
    // No rawLatex for DOCX uploads (same as PDF)
  } else {
    // --- .pdf file path (existing behavior) ---
    let extractedText: string;
    let pageCount: number;
    try {
      const result = await extractTextFromPdf(buffer);
      extractedText = result.text;
      pageCount = result.pageCount;
      console.log(`[parse] PDF extracted: ${pageCount} pages, ${extractedText.length} chars`);
    } catch (err) {
      console.error('[parse] PDF text extraction failed:', err);
      return NextResponse.json(
        { error: 'Failed to extract text from PDF. The file may be corrupted.' },
        { status: 422 }
      );
    }

    // Check for image-based PDF
    if (isImageBasedPdf(extractedText, pageCount)) {
      return NextResponse.json(
        {
          error:
            'This PDF appears to be image-based (scanned). Please upload a text-based PDF or use the editor to enter your information manually.',
        },
        { status: 422 }
      );
    }

    textForClaude = normalizeExtractedText(extractedText);
    // No rawLatex for PDF uploads
  }

  // 5. Check minimum text length
  if (textForClaude.length < MIN_TEXT_LENGTH) {
    return NextResponse.json(
      {
        error:
          'Insufficient text extracted from the file. The file may contain very little content.',
      },
      { status: 422 }
    );
  }

  // 6. Send to Claude for structured parsing
  let claudeResponseText: string;
  try {
    const client = getAnthropicClient();
    console.log(`[parse] Calling Claude API (baseURL: ${client.baseURL})...`);

    const schemaPrompt = `\n\nYou MUST respond with valid JSON matching this schema exactly:\n${JSON.stringify(resumeParseJsonSchema, null, 2)}\n\nRespond with ONLY the JSON object, no additional text.`;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: RESUME_PARSE_SYSTEM_PROMPT + schemaPrompt,
      messages: [
        {
          role: 'user',
          content: textForClaude,
        },
      ],
    });

    console.log(`[parse] Claude responded: stop_reason=${response.stop_reason}, content_blocks=${response.content.length}`);

    // 7. Extract text from Claude's response
    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      console.error('[parse] No text block in Claude response:', JSON.stringify(response.content));
      return NextResponse.json(
        { error: 'Resume parsing temporarily unavailable. Please try again.' },
        { status: 502 }
      );
    }

    claudeResponseText = textBlock.text.trim();
    console.log(`[parse] Claude text response length: ${claudeResponseText.length} chars`);
  } catch (err) {
    console.error('[parse] Claude API call failed:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      {
        error: 'Resume parsing temporarily unavailable. Please try again later.',
        details: message,
      },
      { status: 502 }
    );
  }

  // 8. Parse JSON from Claude's response
  let parsedResult: ClaudeParseResult;
  try {
    // Extract JSON from response (Claude may wrap in markdown code blocks)
    let jsonText = claudeResponseText;
    const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonText = jsonMatch[1].trim();
    }

    parsedResult = JSON.parse(jsonText);
    console.log(`[parse] JSON parsed: ${parsedResult.sections?.length ?? 0} sections`);
  } catch (err) {
    console.error('[parse] JSON parse failed. Raw Claude response (first 500 chars):', claudeResponseText.slice(0, 500));
    console.error('[parse] JSON parse error:', err);
    return NextResponse.json(
      {
        error: 'Failed to parse resume structure from AI response. Please try again.',
        details: err instanceof Error ? err.message : 'JSON parse error',
      },
      { status: 502 }
    );
  }

  // 9. Enrich and validate (attach rawLatex for .tex/.zip uploads)
  try {
    const resumeDocument = enrichParseResult(parsedResult, rawLatex);
    console.log(`[parse] Enrichment complete: doc id=${resumeDocument.id}, ${resumeDocument.sections.length} sections${rawLatex ? ', rawLatex attached' : ''}`);
    return NextResponse.json(resumeDocument, { status: 200 });
  } catch (err) {
    console.error('[parse] Enrichment/validation failed:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      {
        error: 'Resume structure validation failed. Please try again.',
        details: message,
      },
      { status: 502 }
    );
  }
}
