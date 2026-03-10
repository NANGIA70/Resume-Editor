/**
 * POST /api/parse - PDF Resume Upload and Parsing Endpoint
 *
 * Accepts a PDF file via multipart/form-data, extracts text using pdf-parse,
 * sends the text to Claude for structured parsing, and returns an enriched
 * ResumeDocument JSON.
 *
 * Error responses:
 * - 400: No file, unsupported type, or file too large
 * - 422: Image-based PDF or insufficient extracted text
 * - 502: Claude API error (temporarily unavailable)
 */

import { NextResponse } from 'next/server';
import {
  extractTextFromPdf,
  isImageBasedPdf,
  normalizeExtractedText,
  MAX_FILE_SIZE,
  MIN_TEXT_LENGTH,
} from '@/lib/pdf/extractor';
import { getAnthropicClient } from '@/lib/ai/client';
import {
  RESUME_PARSE_SYSTEM_PROMPT,
  resumeParseJsonSchema,
} from '@/lib/ai/prompts/resume-parse';
import { enrichParseResult } from '@/lib/ai/enrichment';
import type { ClaudeParseResult } from '@/lib/ai/enrichment';

// Allow up to 60 seconds for Claude API calls (parsing can take 10-20s)
export const maxDuration = 60;

export async function POST(request: Request) {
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
      { error: 'No file provided. Please upload a PDF file.' },
      { status: 400 }
    );
  }

  console.log(`[parse] Received file: ${file.name} (${file.size} bytes, type: ${file.type})`);

  // 2. Validate file type (must be .pdf)
  const filename = file.name.toLowerCase();
  if (!filename.endsWith('.pdf')) {
    return NextResponse.json(
      { error: 'Unsupported file type. Please upload a PDF file.' },
      { status: 400 }
    );
  }

  // 3. Validate file size (max 10MB)
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File size exceeds 10MB limit. Please upload a smaller file.' },
      { status: 400 }
    );
  }

  // 4. Extract text from PDF
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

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

  // 5. Check for image-based PDF
  if (isImageBasedPdf(extractedText, pageCount)) {
    return NextResponse.json(
      {
        error:
          'This PDF appears to be image-based (scanned). Please upload a text-based PDF or use the editor to enter your information manually.',
      },
      { status: 422 }
    );
  }

  // 6. Normalize text
  const normalizedText = normalizeExtractedText(extractedText);

  // 7. Check minimum text length
  if (normalizedText.length < MIN_TEXT_LENGTH) {
    return NextResponse.json(
      {
        error:
          'Insufficient text extracted from PDF. The file may be mostly images or contain very little content.',
      },
      { status: 422 }
    );
  }

  // 8. Send to Claude for structured parsing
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
          content: normalizedText,
        },
      ],
    });

    console.log(`[parse] Claude responded: stop_reason=${response.stop_reason}, content_blocks=${response.content.length}`);

    // 9. Extract text from Claude's response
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

  // 10. Parse JSON from Claude's response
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

  // 11. Enrich and validate
  try {
    const resumeDocument = enrichParseResult(parsedResult);
    console.log(`[parse] Enrichment complete: doc id=${resumeDocument.id}, ${resumeDocument.sections.length} sections`);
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
