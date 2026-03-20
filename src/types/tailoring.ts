/**
 * Tailoring Types
 *
 * Defines the shape of AI tailoring results, including bullet suggestions,
 * swap suggestions, and the request/response contracts for the tailoring API.
 */

import type { ResumeDocument } from './resume';
import type { JDAnalysis, IntensityLevel, MatchScoreBreakdown } from './job-description';
import type { ExperienceBankEntry } from './experience-bank';

/**
 * Confidence level for a tailoring suggestion.
 */
export type SuggestionConfidence = 'high' | 'medium' | 'low';

/**
 * Action types for bullet suggestions.
 */
export type BulletAction = 'rewrite' | 'add' | 'remove' | 'keep';

/**
 * A suggestion to modify, add, or remove a bullet point.
 */
export interface BulletSuggestion {
  /** Section containing the bullet */
  sectionId: string;
  /** Entry containing the bullet */
  entryId: string;
  /** Original bullet ID (null for 'add' actions) */
  bulletId: string | null;
  /** What to do with this bullet */
  action: BulletAction;
  /** Original text (empty string for 'add' actions) */
  originalText: string;
  /** Suggested replacement text (empty string for 'remove' actions) */
  suggestedText: string;
  /** Why this change is recommended */
  rationale: string;
  /** Source ID tracing this content to original resume or bank entry */
  sourceId?: string;
  /** JD keywords incorporated in the suggestion */
  keywordsIncorporated?: string[];
  /** How confident the AI is in this suggestion */
  confidence: SuggestionConfidence;
}

/**
 * A suggestion to swap an entry with one from the experience bank.
 */
export interface SwapSuggestion {
  /** Section where the swap would occur */
  sectionId: string;
  /** Current entry to be replaced */
  currentEntryId: string;
  /** Bank entry suggested as replacement */
  suggestedBankEntryId: string;
  /** Why this swap improves JD alignment */
  reason: string;
  /** How relevant this swap is (0-1) */
  relevanceScore: number;
}

/**
 * Per-suggestion reasoning trace from the Opus judge.
 * Tracks which personas contributed, the judge's reasoning,
 * which rules were applied, voice alignment, and confidence justification.
 */
export interface ReasoningTrace {
  /** Bullet this trace applies to (null for general traces) */
  bulletId: string | null;
  /** Which personas recommended changes to this bullet */
  personaSources: string[];
  /** Judge's reasoning for the final decision */
  judgeReasoning: string;
  /** Which resume writing rules apply */
  rulesApplied: string[];
  /** How this suggestion aligns with the user's voice */
  voiceAlignment: string;
  /** Why this confidence level was assigned */
  confidenceReason: string;
}

/**
 * The complete result of a tailoring operation.
 */
export interface TailoringResult {
  /** Bullet-level suggestions */
  suggestions: BulletSuggestion[];
  /** Entry swap suggestions from experience bank */
  swapSuggestions: SwapSuggestion[];
  /** Match score breakdown */
  matchScore: MatchScoreBreakdown;
  /** Warnings about the tailoring process */
  warnings: string[];
  /** Per-suggestion reasoning traces from the Opus judge (Deep Analysis only) */
  reasoningTraces?: ReasoningTrace[];
}

/**
 * Request payload for the tailoring API.
 */
export interface TailoringRequest {
  /** The resume document to tailor */
  document: ResumeDocument;
  /** Structured analysis of the target JD */
  jdAnalysis: JDAnalysis;
  /** Raw JD text for additional context */
  jdContent: string;
  /** How aggressively to tailor */
  intensity: IntensityLevel;
  /** Optional experience bank entries for swap suggestions */
  bankEntries?: ExperienceBankEntry[];
  /** Optional deep analysis synthesis context to enrich tailoring */
  deepAnalysisContext?: string;
  /** When Deep Analysis is ON, the judge generates suggestions directly. No separate tailoring call. */
  checkedGaps?: string[];
  /** Persona review outputs from the Deep Analysis pipeline */
  personaReviews?: unknown;
}

/**
 * Result of tailoring validation.
 */
export interface TailoringValidationResult {
  /** Whether the result passes validation */
  valid: boolean;
  /** Hard failures that must be fixed */
  errors: string[];
  /** Soft issues that are logged as warnings */
  warnings: string[];
}

/**
 * JSON Schema for Claude's structured TailoringResult output.
 * Used with output_config.format for structured output.
 * Max 2 levels of nesting per research guidance.
 */
export const tailoringResultJsonSchema = {
  type: 'object' as const,
  properties: {
    suggestions: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          sectionId: { type: 'string' as const, description: 'Section ID containing the bullet' },
          entryId: { type: 'string' as const, description: 'Entry ID containing the bullet' },
          bulletId: {
            type: ['string', 'null'] as unknown as 'string',
            description: 'Original bullet ID (null for add actions)',
          },
          action: {
            type: 'string' as const,
            enum: ['rewrite', 'add', 'remove', 'keep'],
            description: 'What to do with this bullet',
          },
          originalText: { type: 'string' as const, description: 'Original bullet text' },
          suggestedText: { type: 'string' as const, description: 'Suggested replacement text' },
          rationale: { type: 'string' as const, description: 'Why this change is recommended' },
          sourceId: { type: 'string' as const, description: 'Source ID for traceability' },
          keywordsIncorporated: {
            type: 'array' as const,
            items: { type: 'string' as const },
            description: 'JD keywords incorporated',
          },
          confidence: {
            type: 'string' as const,
            enum: ['high', 'medium', 'low'],
            description: 'Confidence level',
          },
        },
        required: [
          'sectionId',
          'entryId',
          'bulletId',
          'action',
          'originalText',
          'suggestedText',
          'rationale',
          'confidence',
        ] as const,
        additionalProperties: false,
      },
      description: 'Bullet-level suggestions',
    },
    swapSuggestions: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          sectionId: { type: 'string' as const, description: 'Section for the swap' },
          currentEntryId: { type: 'string' as const, description: 'Entry to replace' },
          suggestedBankEntryId: { type: 'string' as const, description: 'Bank entry to use' },
          reason: { type: 'string' as const, description: 'Why this swap helps' },
          relevanceScore: { type: 'number' as const, description: 'Relevance score 0-1' },
        },
        required: [
          'sectionId',
          'currentEntryId',
          'suggestedBankEntryId',
          'reason',
          'relevanceScore',
        ] as const,
        additionalProperties: false,
      },
      description: 'Entry swap suggestions from experience bank',
    },
    matchScore: {
      type: 'object' as const,
      properties: {
        overall: { type: 'number' as const, description: 'Overall match percentage 0-100' },
        breakdown: {
          type: 'object' as const,
          properties: {
            hardSkills: {
              type: 'object' as const,
              properties: {
                score: { type: 'number' as const },
                matched: { type: 'number' as const },
                total: { type: 'number' as const },
                details: {
                  type: 'array' as const,
                  items: {
                    type: 'object' as const,
                    properties: {
                      term: { type: 'string' as const },
                      found: { type: 'boolean' as const },
                      importance: { type: 'string' as const, enum: ['required', 'preferred', 'nice-to-have'] },
                    },
                    required: ['term', 'found', 'importance'] as const,
                    additionalProperties: false,
                  },
                },
              },
              required: ['score', 'matched', 'total', 'details'] as const,
              additionalProperties: false,
            },
            softSkills: {
              type: 'object' as const,
              properties: {
                score: { type: 'number' as const },
                matched: { type: 'number' as const },
                total: { type: 'number' as const },
                details: {
                  type: 'array' as const,
                  items: {
                    type: 'object' as const,
                    properties: {
                      term: { type: 'string' as const },
                      found: { type: 'boolean' as const },
                      importance: { type: 'string' as const, enum: ['required', 'preferred', 'nice-to-have'] },
                    },
                    required: ['term', 'found', 'importance'] as const,
                    additionalProperties: false,
                  },
                },
              },
              required: ['score', 'matched', 'total', 'details'] as const,
              additionalProperties: false,
            },
            keywords: {
              type: 'object' as const,
              properties: {
                score: { type: 'number' as const },
                matched: { type: 'number' as const },
                total: { type: 'number' as const },
                details: {
                  type: 'array' as const,
                  items: {
                    type: 'object' as const,
                    properties: {
                      term: { type: 'string' as const },
                      found: { type: 'boolean' as const },
                      importance: { type: 'string' as const, enum: ['required', 'preferred', 'nice-to-have'] },
                    },
                    required: ['term', 'found', 'importance'] as const,
                    additionalProperties: false,
                  },
                },
              },
              required: ['score', 'matched', 'total', 'details'] as const,
              additionalProperties: false,
            },
            structure: {
              type: 'object' as const,
              properties: {
                score: { type: 'number' as const },
                matched: { type: 'number' as const },
                total: { type: 'number' as const },
                details: {
                  type: 'array' as const,
                  items: {
                    type: 'object' as const,
                    properties: {
                      term: { type: 'string' as const },
                      found: { type: 'boolean' as const },
                      importance: { type: 'string' as const, enum: ['required', 'preferred', 'nice-to-have'] },
                    },
                    required: ['term', 'found', 'importance'] as const,
                    additionalProperties: false,
                  },
                },
              },
              required: ['score', 'matched', 'total', 'details'] as const,
              additionalProperties: false,
            },
          },
          required: ['hardSkills', 'softSkills', 'keywords', 'structure'] as const,
          additionalProperties: false,
        },
      },
      required: ['overall', 'breakdown'] as const,
      additionalProperties: false,
      description: 'Match score breakdown',
    },
    warnings: {
      type: 'array' as const,
      items: { type: 'string' as const },
      description: 'Warnings about the tailoring process',
    },
  },
  required: ['suggestions', 'swapSuggestions', 'matchScore', 'warnings'] as const,
  additionalProperties: false,
};
