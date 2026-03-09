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

export async function POST(request: Request) {
  // 1. Extract file from FormData
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: 'Invalid form data' },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { error: 'No file provided. Please upload a PDF file.' },
      { status: 400 }
    );
  }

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
  } catch {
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
  try {
    const client = getAnthropicClient();
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: RESUME_PARSE_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: normalizedText,
        },
      ],
      output_config: {
        format: {
          type: 'json_schema',
          schema: resumeParseJsonSchema,
        },
      },
    });

    // 9. Parse Claude's response
    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      return NextResponse.json(
        { error: 'Resume parsing temporarily unavailable. Please try again.' },
        { status: 502 }
      );
    }

    const parsedResult: ClaudeParseResult = JSON.parse(textBlock.text);

    // 10. Enrich and return
    const resumeDocument = enrichParseResult(parsedResult);
    return NextResponse.json(resumeDocument, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error:
          'Resume parsing temporarily unavailable. Please try again later.',
      },
      { status: 502 }
    );
  }
}
