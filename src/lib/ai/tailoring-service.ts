/**
 * Tailoring Service
 *
 * Orchestrates tailoring calls to Claude based on intensity level.
 * Routes to the correct prompt template, calls Claude Sonnet with
 * structured output, validates the response, and returns a TailoringResult.
 */

import { getAnthropicClient } from './client';
import { TAILOR_KEYWORD_SYSTEM_PROMPT, tailorKeywordJsonSchema } from './prompts/tailor-keyword';
import { TAILOR_MINOR_SYSTEM_PROMPT, tailorMinorJsonSchema } from './prompts/tailor-minor';
import { TAILOR_BALANCED_SYSTEM_PROMPT, tailorBalancedJsonSchema } from './prompts/tailor-balanced';
import { TAILOR_RESTART_SYSTEM_PROMPT, tailorRestartJsonSchema } from './prompts/tailor-restart';
import { validateTailoringResult } from './tailoring-validator';
import type { IntensityLevel } from '@/types/job-description';
import type { TailoringRequest, TailoringResult } from '@/types/tailoring';

/** Model to use for tailoring — Sonnet 4 with comprehensive resume rules */
const TAILORING_MODEL = 'claude-sonnet-4-20250514';

/** Max tokens by intensity level */
const MAX_TOKENS: Record<IntensityLevel, number> = {
  keyword: 16384,
  minor: 16384,
  balanced: 32768,
  restart: 32768,
};

/** Prompt templates by intensity level */
const SYSTEM_PROMPTS: Record<IntensityLevel, string> = {
  keyword: TAILOR_KEYWORD_SYSTEM_PROMPT,
  minor: TAILOR_MINOR_SYSTEM_PROMPT,
  balanced: TAILOR_BALANCED_SYSTEM_PROMPT,
  restart: TAILOR_RESTART_SYSTEM_PROMPT,
};

/** JSON schemas by intensity level */
const JSON_SCHEMAS: Record<IntensityLevel, typeof tailorKeywordJsonSchema> = {
  keyword: tailorKeywordJsonSchema,
  minor: tailorMinorJsonSchema,
  balanced: tailorBalancedJsonSchema,
  restart: tailorRestartJsonSchema,
};

/**
 * Tailor a resume for a target job description.
 *
 * Selects the correct prompt template based on intensity level, calls
 * Claude Sonnet with structured output, validates the response, and
 * returns a cleaned TailoringResult (invalid suggestions stripped).
 *
 * @param request - The tailoring request
 * @returns The tailoring result with suggestions
 * @throws Error if the Claude API call fails entirely
 */
export async function tailorResume(request: TailoringRequest): Promise<TailoringResult> {
  const { document, jdAnalysis, jdContent, intensity, bankEntries = [], deepAnalysisContext } = request;

  try {
    const client = getAnthropicClient();
    const systemPrompt = SYSTEM_PROMPTS[intensity];
    const jsonSchema = JSON_SCHEMAS[intensity];
    const maxTokens = MAX_TOKENS[intensity];

    // Build user message with data-first ordering
    const userMessageParts: string[] = [];

    // 0. Deep analysis context (if provided from multi-persona pipeline)
    if (deepAnalysisContext) {
      userMessageParts.push(`## Deep Analysis Context\n\n${deepAnalysisContext}`);
    }

    // 1. JD content
    userMessageParts.push(`## Job Description\n\n${jdContent}`);

    // 2. JD analysis
    userMessageParts.push(`## JD Analysis\n\n${JSON.stringify(jdAnalysis, null, 2)}`);

    // 3. Resume document
    userMessageParts.push(`## Resume Document\n\n${JSON.stringify(document, null, 2)}`);

    // 4. Bank entries (levels 3-4 only)
    if ((intensity === 'balanced' || intensity === 'restart') && bankEntries.length > 0) {
      userMessageParts.push(
        `## Experience Bank Entries\n\n${JSON.stringify(bankEntries, null, 2)}`
      );
    }

    // 5. Instructions at bottom
    userMessageParts.push(
      `## Instructions\n\nAnalyze the resume against the job description and provide tailoring suggestions at the "${intensity}" intensity level.\n\nCRITICAL: Respond with ONLY a valid JSON object (the TailoringResult). No markdown code blocks, no commentary, no preamble. Start your response with { and end with }.`
    );

    const userMessage = userMessageParts.join('\n\n---\n\n');

    // Schema prompt for structured output
    const schemaPrompt = `\n\nYou MUST respond with valid JSON matching this schema exactly:\n${JSON.stringify(jsonSchema, null, 2)}\n\nRespond with ONLY the JSON object, no additional text.`;

    console.log(
      `[tailor] Calling Claude for ${intensity} tailoring ` +
      `(${document.sections.length} sections, ${bankEntries.length} bank entries)`
    );

    const response = await client.messages.create({
      model: TAILORING_MODEL,
      max_tokens: maxTokens,
      system: [
        {
          type: 'text',
          text: systemPrompt + schemaPrompt,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: userMessage,
        },
      ],
    });

    // Extract text from response
    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('No text block in Claude response');
    }

    const responseText = textBlock.text.trim();

    // Parse JSON from response (handle potential markdown code blocks)
    let jsonText = responseText;
    // Try complete code block first
    const codeBlockMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      jsonText = codeBlockMatch[1].trim();
    } else if (responseText.startsWith('```')) {
      // Truncated code block (no closing ```) — strip the opening
      jsonText = responseText.replace(/^```(?:json)?\s*/, '').trim();
      // If the JSON is truncated, try to close it
      if (!jsonText.endsWith('}')) {
        // Find the last complete object/array bracket
        const lastBrace = jsonText.lastIndexOf('}');
        if (lastBrace > 0) {
          jsonText = jsonText.slice(0, lastBrace + 1);
        }
      }
    }

    let result!: TailoringResult;
    try {
      result = JSON.parse(jsonText) as TailoringResult;
    } catch (parseErr) {
      console.error('[tailor] First JSON parse failed, attempting repair...');
      console.error('[tailor] Parse error:', (parseErr as Error).message);

      // Attempt to repair truncated JSON by finding the last valid closing structure
      let repaired = false;
      // Try progressively shorter slices ending at } to find valid JSON
      for (let i = jsonText.length - 1; i > jsonText.length / 2; i--) {
        if (jsonText[i] === '}') {
          try {
            const candidate = jsonText.slice(0, i + 1);
            const parsed = JSON.parse(candidate);
            // Must have suggestions array at minimum
            if (parsed && Array.isArray(parsed.suggestions)) {
              console.log(`[tailor] JSON repaired by truncating at position ${i + 1} (from ${jsonText.length}). ${parsed.suggestions.length} suggestions recovered.`);
              result = parsed as TailoringResult;
              repaired = true;
              break;
            }
          } catch {
            // Keep trying
          }
        }
      }

      if (!repaired) {
        console.error('[tailor] JSON repair failed. Response length:', jsonText.length);
        console.error('[tailor] Last 200 chars:', jsonText.slice(-200));
        throw new Error('Claude returned invalid JSON for tailoring result');
      }
    }

    // Validate the result
    const validation = validateTailoringResult(result, document, bankEntries, intensity);

    if (!validation.valid) {
      console.warn(
        `[tailor] Validation found ${validation.errors.length} errors, ` +
        `${validation.warnings.length} warnings. Stripping invalid suggestions.`
      );

      // Strip invalid suggestions based on errors
      result = stripInvalidSuggestions(result, validation.errors);

      // Add validation warnings to result
      result.warnings = [
        ...result.warnings,
        ...validation.warnings,
        ...validation.errors.map((e) => `[stripped] ${e}`),
      ];
    } else if (validation.warnings.length > 0) {
      result.warnings = [...result.warnings, ...validation.warnings];
    }

    console.log(
      `[tailor] ${intensity} tailoring complete: ` +
      `${result.suggestions.length} suggestions, ${result.swapSuggestions.length} swaps, ` +
      `${result.matchScore.overall}% match score`
    );

    return result;
  } catch (err) {
    console.error('[tailor] Tailoring failed:', err);
    if (err instanceof Error && err.message.includes('invalid JSON')) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    throw new Error(`Tailoring failed: ${message}`);
  }
}

/**
 * Strip invalid suggestions from a tailoring result based on validation errors.
 * Returns a new result with only valid suggestions.
 */
function stripInvalidSuggestions(result: TailoringResult, errors: string[]): TailoringResult {
  // Parse error indices for suggestions
  const invalidSuggestionIndices = new Set<number>();
  const invalidSwapIndices = new Set<number>();

  for (const error of errors) {
    const sugMatch = error.match(/^suggestions\[(\d+)\]/);
    if (sugMatch) {
      invalidSuggestionIndices.add(parseInt(sugMatch[1], 10));
    }
    const swapMatch = error.match(/^swapSuggestions\[(\d+)\]/);
    if (swapMatch) {
      invalidSwapIndices.add(parseInt(swapMatch[1], 10));
    }
  }

  return {
    ...result,
    suggestions: result.suggestions.filter((_, i) => !invalidSuggestionIndices.has(i)),
    swapSuggestions: result.swapSuggestions.filter((_, i) => !invalidSwapIndices.has(i)),
  };
}
