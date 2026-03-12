/**
 * Tailoring Prompt Template Tests
 *
 * Verifies each of the four tailoring prompt templates exports the correct
 * structure, contains anti-hallucination instructions, has few-shot examples,
 * and enforces intensity-level-specific constraints.
 */
import { describe, it, expect } from 'vitest';

import {
  TAILOR_KEYWORD_SYSTEM_PROMPT,
  tailorKeywordJsonSchema,
} from '@/lib/ai/prompts/tailor-keyword';

import {
  TAILOR_MINOR_SYSTEM_PROMPT,
  tailorMinorJsonSchema,
} from '@/lib/ai/prompts/tailor-minor';

import {
  TAILOR_BALANCED_SYSTEM_PROMPT,
  tailorBalancedJsonSchema,
} from '@/lib/ai/prompts/tailor-balanced';

import {
  TAILOR_RESTART_SYSTEM_PROMPT,
  tailorRestartJsonSchema,
} from '@/lib/ai/prompts/tailor-restart';

import {
  tailoringResultJsonSchema,
  type TailoringResult,
  type BulletSuggestion,
  type SwapSuggestion,
  type TailoringRequest,
  type TailoringValidationResult,
  type SuggestionConfidence,
  type BulletAction,
} from '@/types/tailoring';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

describe('Tailoring Types', () => {
  it('exports TailoringResult JSON schema with required top-level fields', () => {
    expect(tailoringResultJsonSchema).toBeDefined();
    expect(tailoringResultJsonSchema.type).toBe('object');
    const required = tailoringResultJsonSchema.required as readonly string[];
    expect(required).toContain('suggestions');
    expect(required).toContain('swapSuggestions');
    expect(required).toContain('matchScore');
    expect(required).toContain('warnings');
  });

  it('TailoringResult schema has suggestions array with BulletSuggestion structure', () => {
    const suggestionsSchema = tailoringResultJsonSchema.properties.suggestions;
    expect(suggestionsSchema.type).toBe('array');
    const itemRequired = suggestionsSchema.items.required as readonly string[];
    expect(itemRequired).toContain('sectionId');
    expect(itemRequired).toContain('entryId');
    expect(itemRequired).toContain('bulletId');
    expect(itemRequired).toContain('action');
    expect(itemRequired).toContain('originalText');
    expect(itemRequired).toContain('suggestedText');
    expect(itemRequired).toContain('rationale');
    expect(itemRequired).toContain('confidence');
  });

  it('BulletSuggestion schema has correct action enum values', () => {
    const actionProp = tailoringResultJsonSchema.properties.suggestions.items.properties.action;
    expect(actionProp.enum).toEqual(['rewrite', 'add', 'remove', 'keep']);
  });

  it('TailoringResult schema has swapSuggestions with SwapSuggestion structure', () => {
    const swapSchema = tailoringResultJsonSchema.properties.swapSuggestions;
    expect(swapSchema.type).toBe('array');
    const itemRequired = swapSchema.items.required as readonly string[];
    expect(itemRequired).toContain('sectionId');
    expect(itemRequired).toContain('currentEntryId');
    expect(itemRequired).toContain('suggestedBankEntryId');
    expect(itemRequired).toContain('reason');
    expect(itemRequired).toContain('relevanceScore');
  });

  it('TailoringResult schema has matchScore with breakdown structure', () => {
    const matchScoreSchema = tailoringResultJsonSchema.properties.matchScore;
    expect(matchScoreSchema.type).toBe('object');
    const breakdownRequired = matchScoreSchema.properties.breakdown.required as readonly string[];
    expect(breakdownRequired).toContain('hardSkills');
    expect(breakdownRequired).toContain('softSkills');
    expect(breakdownRequired).toContain('keywords');
    expect(breakdownRequired).toContain('structure');
  });

  it('type exports are importable', () => {
    // TypeScript compile-time check — if these types are not exported, this file won't compile
    const confidence: SuggestionConfidence = 'high';
    const action: BulletAction = 'rewrite';
    expect(confidence).toBe('high');
    expect(action).toBe('rewrite');
  });
});

// ---------------------------------------------------------------------------
// Keyword Prompt (Level 1)
// ---------------------------------------------------------------------------

describe('Keyword Alignment Prompt (Level 1)', () => {
  it('exports a non-empty system prompt string', () => {
    expect(typeof TAILOR_KEYWORD_SYSTEM_PROMPT).toBe('string');
    expect(TAILOR_KEYWORD_SYSTEM_PROMPT.length).toBeGreaterThan(100);
  });

  it('exports a JSON schema matching TailoringResult', () => {
    expect(tailorKeywordJsonSchema).toBeDefined();
    expect(tailorKeywordJsonSchema).toBe(tailoringResultJsonSchema);
  });

  it('contains anti-hallucination instructions', () => {
    const prompt = TAILOR_KEYWORD_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('anti-hallucination');
    expect(prompt).toContain('do not invent');
  });

  it('explicitly prohibits add and remove actions', () => {
    const prompt = TAILOR_KEYWORD_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('"add" is forbidden');
    expect(prompt).toContain('"remove" is forbidden');
  });

  it('only allows rewrite and keep actions', () => {
    expect(TAILOR_KEYWORD_SYSTEM_PROMPT).toContain('"rewrite" or "keep"');
  });

  it('contains at least 2 few-shot examples', () => {
    const exampleCount = (TAILOR_KEYWORD_SYSTEM_PROMPT.match(/<example>/g) || []).length;
    expect(exampleCount).toBeGreaterThanOrEqual(2);
  });

  it('does not allow structural changes', () => {
    const prompt = TAILOR_KEYWORD_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('may not add new bullets');
    expect(prompt).toContain('may not remove bullets');
    expect(prompt).toContain('may not reorder');
  });
});

// ---------------------------------------------------------------------------
// Minor Tweaks Prompt (Level 2)
// ---------------------------------------------------------------------------

describe('Minor Tweaks Prompt (Level 2)', () => {
  it('exports a non-empty system prompt string', () => {
    expect(typeof TAILOR_MINOR_SYSTEM_PROMPT).toBe('string');
    expect(TAILOR_MINOR_SYSTEM_PROMPT.length).toBeGreaterThan(100);
  });

  it('exports a JSON schema matching TailoringResult', () => {
    expect(tailorMinorJsonSchema).toBeDefined();
    expect(tailorMinorJsonSchema).toBe(tailoringResultJsonSchema);
  });

  it('contains anti-hallucination instructions', () => {
    const prompt = TAILOR_MINOR_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('anti-hallucination');
    expect(prompt).toContain('do not invent');
  });

  it('explicitly prohibits entry-level changes', () => {
    const prompt = TAILOR_MINOR_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('may not add new entries');
    expect(prompt).toContain('may not remove entire entries');
  });

  it('allows bullet consolidation and splitting', () => {
    const prompt = TAILOR_MINOR_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('consolidate');
    expect(prompt).toContain('split');
  });

  it('contains at least 2 few-shot examples', () => {
    const exampleCount = (TAILOR_MINOR_SYSTEM_PROMPT.match(/<example>/g) || []).length;
    expect(exampleCount).toBeGreaterThanOrEqual(2);
  });

  it('requires sourceId for all suggestions', () => {
    expect(TAILOR_MINOR_SYSTEM_PROMPT).toContain('sourceId');
  });
});

// ---------------------------------------------------------------------------
// Balanced Restructure Prompt (Level 3)
// ---------------------------------------------------------------------------

describe('Balanced Restructure Prompt (Level 3)', () => {
  it('exports a non-empty system prompt string', () => {
    expect(typeof TAILOR_BALANCED_SYSTEM_PROMPT).toBe('string');
    expect(TAILOR_BALANCED_SYSTEM_PROMPT.length).toBeGreaterThan(100);
  });

  it('exports a JSON schema matching TailoringResult', () => {
    expect(tailorBalancedJsonSchema).toBeDefined();
    expect(tailorBalancedJsonSchema).toBe(tailoringResultJsonSchema);
  });

  it('contains anti-hallucination instructions', () => {
    const prompt = TAILOR_BALANCED_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('anti-hallucination');
    expect(prompt).toContain('do not invent');
  });

  it('requires sourceId attribution on all content', () => {
    const prompt = TAILOR_BALANCED_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('every bullet must have a sourceid');
  });

  it('supports swap suggestions from bank', () => {
    const prompt = TAILOR_BALANCED_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('swap');
    expect(prompt).toContain('bank');
    expect(prompt).toContain('swapsuggestions');
  });

  it('allows section reordering', () => {
    const prompt = TAILOR_BALANCED_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('reorder sections');
  });

  it('contains at least 3 few-shot examples', () => {
    const exampleCount = (TAILOR_BALANCED_SYSTEM_PROMPT.match(/<example>/g) || []).length;
    expect(exampleCount).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------------------
// Guided Rebuild Prompt (Level 4)
// ---------------------------------------------------------------------------

describe('Guided Rebuild Prompt (Level 4)', () => {
  it('exports a non-empty system prompt string', () => {
    expect(typeof TAILOR_RESTART_SYSTEM_PROMPT).toBe('string');
    expect(TAILOR_RESTART_SYSTEM_PROMPT.length).toBeGreaterThan(100);
  });

  it('exports a JSON schema matching TailoringResult', () => {
    expect(tailorRestartJsonSchema).toBeDefined();
    expect(tailorRestartJsonSchema).toBe(tailoringResultJsonSchema);
  });

  it('contains anti-hallucination instructions', () => {
    const prompt = TAILOR_RESTART_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('anti-hallucination');
    expect(prompt).toContain('do not invent');
  });

  it('requires source attribution for every bullet', () => {
    const prompt = TAILOR_RESTART_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('every bullet must trace to a bank entry');
  });

  it('preserves section skeleton from original resume', () => {
    const prompt = TAILOR_RESTART_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('section types');
    expect(prompt).toContain('skeleton');
  });

  it('supports extensive swap suggestions', () => {
    const prompt = TAILOR_RESTART_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('swap');
    expect(prompt).toContain('bank entry');
  });

  it('contains at least 3 few-shot examples', () => {
    const exampleCount = (TAILOR_RESTART_SYSTEM_PROMPT.match(/<example>/g) || []).length;
    expect(exampleCount).toBeGreaterThanOrEqual(3);
  });

  it('mentions bank entries as primary content source', () => {
    const prompt = TAILOR_RESTART_SYSTEM_PROMPT.toLowerCase();
    expect(prompt).toContain('experience bank');
    expect(prompt).toContain('professional inventory');
  });
});

// ---------------------------------------------------------------------------
// Cross-cutting concerns
// ---------------------------------------------------------------------------

describe('Cross-cutting prompt concerns', () => {
  const allPrompts = [
    { name: 'keyword', prompt: TAILOR_KEYWORD_SYSTEM_PROMPT },
    { name: 'minor', prompt: TAILOR_MINOR_SYSTEM_PROMPT },
    { name: 'balanced', prompt: TAILOR_BALANCED_SYSTEM_PROMPT },
    { name: 'restart', prompt: TAILOR_RESTART_SYSTEM_PROMPT },
  ];

  it.each(allPrompts)('$name prompt mentions anti-hallucination', ({ prompt }) => {
    expect(prompt.toLowerCase()).toContain('anti-hallucination');
  });

  it.each(allPrompts)('$name prompt has at least 2 examples', ({ prompt }) => {
    const count = (prompt.match(/<example>/g) || []).length;
    expect(count).toBeGreaterThanOrEqual(2);
  });

  it.each(allPrompts)('$name prompt mentions sourceId', ({ prompt }) => {
    expect(prompt.toLowerCase()).toContain('sourceid');
  });

  it('all four prompts are distinct (no duplicated content)', () => {
    expect(TAILOR_KEYWORD_SYSTEM_PROMPT).not.toBe(TAILOR_MINOR_SYSTEM_PROMPT);
    expect(TAILOR_MINOR_SYSTEM_PROMPT).not.toBe(TAILOR_BALANCED_SYSTEM_PROMPT);
    expect(TAILOR_BALANCED_SYSTEM_PROMPT).not.toBe(TAILOR_RESTART_SYSTEM_PROMPT);
    expect(TAILOR_KEYWORD_SYSTEM_PROMPT).not.toBe(TAILOR_RESTART_SYSTEM_PROMPT);
  });
});
