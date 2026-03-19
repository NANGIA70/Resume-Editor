/**
 * Deep Analysis Service
 *
 * Multi-persona AI pipeline for comprehensive resume evaluation:
 * Phase 1: 4 parallel Claude Sonnet calls (Recruiter, Hiring Manager, Domain Expert, ATS)
 * Phase 2: Synthesis call combining all persona reviews into actionable improvements
 *
 * Uses Promise.allSettled so partial results are usable if individual personas fail.
 */

import type Anthropic from '@anthropic-ai/sdk';
import {
  RECRUITER_PROMPT,
  HIRING_MANAGER_PROMPT,
  DOMAIN_EXPERT_PROMPT,
  ATS_PROMPT,
} from './prompts/deep-analysis-personas';
import { SYNTHESIS_PROMPT } from './prompts/deep-analysis-synthesis';

// --- Types ---

/** Individual persona review result */
export interface PersonaReview {
  persona: string;
  findings: string[];
  suggestions: string[];
  score: number;
}

/** Perfect version rewrite from synthesis */
export interface PerfectVersion {
  originalBullet: string;
  perfectVersion: string;
  rationale: string;
}

/** Synthesis combining all persona reviews */
export interface SynthesisResult {
  summary: string;
  prioritizedImprovements: string[];
  perfectVersions: PerfectVersion[];
}

/** Full deep analysis result */
export interface DeepAnalysisResult {
  reviews: PersonaReview[];
  synthesis: SynthesisResult;
}

// --- Constants ---

/** Model for deep analysis calls -- Claude Sonnet */
const ANALYSIS_MODEL = 'claude-sonnet-4-20250514';

/** Max tokens for persona calls */
const PERSONA_MAX_TOKENS = 4096;

/** Max tokens for synthesis call */
const SYNTHESIS_MAX_TOKENS = 8192;

// --- Helpers ---

/**
 * Build the user message containing resume, JD, and analysis context.
 */
function buildAnalysisUserMessage(
  resumeJson: string,
  jdContent: string,
  jdAnalysis: string,
  bankEntries: string
): string {
  const parts: string[] = [
    `## Job Description\n\n${jdContent}`,
    `## JD Analysis\n\n${jdAnalysis}`,
    `## Resume Document\n\n${resumeJson}`,
  ];

  // Only include bank entries if non-empty
  if (bankEntries && bankEntries !== '[]') {
    parts.push(`## Experience Bank Entries\n\n${bankEntries}`);
  }

  return parts.join('\n\n---\n\n');
}

/**
 * Run a single persona analysis call.
 *
 * @param client - Anthropic client instance
 * @param systemPrompt - The persona's system prompt
 * @param userMessage - The formatted resume + JD context
 * @param personaName - Name for logging
 * @returns Parsed PersonaReview
 */
async function runPersona(
  client: Anthropic,
  systemPrompt: string,
  userMessage: string,
  personaName: string
): Promise<PersonaReview> {
  console.log(`[deep-analysis] Starting ${personaName} analysis...`);

  const response = await client.messages.create({
    model: ANALYSIS_MODEL,
    max_tokens: PERSONA_MAX_TOKENS,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error(`No text response from ${personaName} persona`);
  }

  const parsed = JSON.parse(textBlock.text) as PersonaReview;
  console.log(`[deep-analysis] ${personaName} complete: score=${parsed.score}`);
  return parsed;
}

// --- Main Export ---

/**
 * Run the full deep analysis pipeline.
 *
 * Phase 1: 4 persona calls in parallel via Promise.allSettled
 * Phase 2: Synthesis call combining successful reviews
 *
 * @param client - Anthropic client instance (per-user or shared)
 * @param resumeJson - Stringified resume document
 * @param jdContent - Raw job description text
 * @param jdAnalysis - Stringified JD analysis object
 * @param bankEntries - Stringified experience bank entries
 * @returns DeepAnalysisResult with reviews and synthesis
 */
export async function runDeepAnalysis(
  client: Anthropic,
  resumeJson: string,
  jdContent: string,
  jdAnalysis: string,
  bankEntries: string
): Promise<DeepAnalysisResult> {
  const userMessage = buildAnalysisUserMessage(
    resumeJson,
    jdContent,
    jdAnalysis,
    bankEntries
  );

  // Phase 1: Run all 4 personas in parallel
  const personaConfigs = [
    { prompt: RECRUITER_PROMPT, name: 'Recruiter' },
    { prompt: HIRING_MANAGER_PROMPT, name: 'Hiring Manager' },
    { prompt: DOMAIN_EXPERT_PROMPT, name: 'Domain Expert' },
    { prompt: ATS_PROMPT, name: 'ATS' },
  ];

  const personaResults = await Promise.allSettled(
    personaConfigs.map(({ prompt, name }) =>
      runPersona(client, prompt, userMessage, name)
    )
  );

  // Collect successful reviews, log failures
  const reviews: PersonaReview[] = [];
  for (let i = 0; i < personaResults.length; i++) {
    const result = personaResults[i];
    if (result.status === 'fulfilled') {
      reviews.push(result.value);
    } else {
      console.error(
        `[deep-analysis] ${personaConfigs[i].name} failed:`,
        result.reason
      );
    }
  }

  console.log(
    `[deep-analysis] Phase 1 complete: ${reviews.length}/${personaConfigs.length} personas succeeded`
  );

  // Phase 2: Synthesis call with combined reviews
  const synthesisUserMessage = [
    `## Persona Reviews\n\n${JSON.stringify(reviews, null, 2)}`,
    `\n\n---\n\n## Original Context\n\n${userMessage}`,
    `\n\n## Instructions\n\nSynthesize the above persona reviews into a unified analysis with prioritized improvements and perfect bullet rewrites.`,
  ].join('');

  console.log('[deep-analysis] Starting synthesis...');

  const synthesisResponse = await client.messages.create({
    model: ANALYSIS_MODEL,
    max_tokens: SYNTHESIS_MAX_TOKENS,
    system: SYNTHESIS_PROMPT,
    messages: [{ role: 'user', content: synthesisUserMessage }],
  });

  const synthesisText = synthesisResponse.content.find(
    (block) => block.type === 'text'
  );
  if (!synthesisText || synthesisText.type !== 'text') {
    throw new Error('No text response from synthesis');
  }

  const synthesis = JSON.parse(synthesisText.text) as SynthesisResult;
  console.log(
    `[deep-analysis] Synthesis complete: ${synthesis.prioritizedImprovements.length} improvements, ${synthesis.perfectVersions.length} perfect versions`
  );

  return { reviews, synthesis };
}
