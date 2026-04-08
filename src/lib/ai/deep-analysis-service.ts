/**
 * Deep Analysis Service
 *
 * Multi-persona AI pipeline for comprehensive resume evaluation:
 *
 * NEW PIPELINE (when Deep Analysis is ON):
 *   Phase 1: runPersonas() — 4 parallel Claude Sonnet calls
 *   Phase 2: buildGapReport() — aggregate persona outputs into interactive gap checklist
 *   Phase 3: runJudge() — single Opus call producing final TailoringResult
 *
 * LEGACY PIPELINE (backward compat):
 *   runDeepAnalysis() — personas + synthesis (old flow, kept for transition)
 *
 * Uses Promise.allSettled so partial results are usable if individual personas fail.
 */

import type Anthropic from '@anthropic-ai/sdk';

// TODO [Phase Future]: Deep Analysis without JD (plain quality check)
// Run multi-persona analysis against resume alone (no job description).
// Evaluates general quality: bullet strength, quantification, clarity,
// structure, ATS-friendliness. Separate button from JD-based analysis.
// See STATE.md "Future Ideas" for full description.
import {
  RECRUITER_PROMPT,
  HIRING_MANAGER_PROMPT,
  DOMAIN_EXPERT_PROMPT,
  ATS_PROMPT,
} from './prompts/deep-analysis-personas';
import { SYNTHESIS_PROMPT } from './prompts/deep-analysis-synthesis';
import {
  JUDGE_SYSTEM_PROMPT,
  buildJudgeUserMessage,
  extractMaxBulletLength,
} from './prompts/deep-analysis-judge';
import type { TailoringResult } from '@/types/tailoring';

// --- Types ---

/** Base fields shared by all persona reviews */
interface BasePersonaReview {
  persona: string;
  score: number;
  summary: string;
}

/** Recruiter persona structured output */
export interface RecruiterReview extends BasePersonaReview {
  persona: 'Recruiter';
  sixSecondImpression: string;
  titleAlignment: {
    jdTitle: string;
    resumeTitle: string;
    aligned: boolean;
    suggestion?: string;
  };
  seniorityCalibration: {
    jdLevel: string;
    resumeLevel: string;
    match: boolean;
    note?: string;
  };
  rejectionSignals: Array<{
    signal: string;
    severity: 'fatal' | 'concern' | 'minor';
    evidence: string;
  }>;
  keywordDensity: { present: string[]; missing: string[]; density: string };
  passDecision: { pass: boolean; reasoning: string };
}

/** Hiring Manager persona structured output */
export interface HiringManagerReview extends BasePersonaReview {
  persona: 'Hiring Manager';
  responsibilityMapping: Array<{
    jdResponsibility: string;
    resumeEvidence: string | null;
    gapSeverity: 'none' | 'weak' | 'missing';
  }>;
  impactAssessment: Array<{
    bulletId: string;
    originalText: string;
    impactLevel: 'high' | 'medium' | 'low' | 'none';
    note: string;
  }>;
  levelCalibration: { jdLevel: string; signals: string[]; match: boolean };
  collaborationSignals: string[];
  redFlags: string[];
}

/** Domain Expert persona structured output */
export interface DomainExpertReview extends BasePersonaReview {
  persona: 'Domain Expert';
  detectedRoleType: string;
  roleSpecificEvaluation: Array<{
    criterion: string;
    rating: 'strong' | 'adequate' | 'weak' | 'missing';
    evidence: string;
  }>;
  technicalDepthAssessment: Array<{
    skill: string;
    depth: 'expert' | 'proficient' | 'familiar' | 'absent';
    evidence: string;
  }>;
  domainGaps: string[];
}

/** ATS persona structured output */
export interface ATSReview extends BasePersonaReview {
  persona: 'ATS';
  keywordMap: Array<{
    jdKeyword: string;
    status: 'exact_match' | 'near_match' | 'missing';
    location: string | null;
    variants: string[];
  }>;
  formatCompliance: {
    sectionHeaders: { standard: boolean; issues: string[] };
    dateFormats: { consistent: boolean; issues: string[] };
    parsability: { score: number; issues: string[] };
  };
  keywordsBySection: Record<string, string[]>;
  missingCriticalKeywords: string[];
}

/** Union type for all persona reviews */
export type PersonaReview =
  | RecruiterReview
  | HiringManagerReview
  | DomainExpertReview
  | ATSReview;

/** Perfect version rewrite from synthesis (legacy) */
export interface PerfectVersion {
  originalBullet: string;
  perfectVersion: string;
  rationale: string;
}

/** Synthesis combining all persona reviews (legacy) */
export interface SynthesisResult {
  summary: string;
  prioritizedImprovements: string[];
  perfectVersions: PerfectVersion[];
}

/** Full deep analysis result (legacy) */
export interface DeepAnalysisResult {
  reviews: PersonaReview[];
  synthesis: SynthesisResult;
}

// --- Gap Report Types ---

/** A single item in the interactive gap report */
export interface GapReportItem {
  /** Unique identifier for this gap */
  id: string;
  /** The JD requirement text */
  jdRequirement: string;
  /** Category of gap */
  category: 'keyword' | 'skill' | 'experience' | 'qualification';
  /** How well the resume currently covers this requirement */
  coverageStatus: 'covered' | 'weak' | 'missing';
  /** Where in the resume this is addressed (if at all) */
  currentEvidence: string | null;
  /** Whether the user wants this gap addressed (default: true for missing/weak) */
  checked: boolean;
}

/** The complete gap report from persona analysis */
export interface GapReport {
  /** All gap items from persona analysis */
  items: GapReportItem[];
  /** Estimated current match score */
  currentScore: number;
  /** Projected score range if all checked gaps are addressed */
  projectedScoreRange: { min: number; max: number };
}

/** Result from the judge call — wraps TailoringResult */
export type JudgeResult = TailoringResult;

// --- Constants ---

/** Model for persona calls -- Claude Sonnet */
const ANALYSIS_MODEL = 'claude-sonnet-4-20250514';

/** Model for judge call -- Claude Opus (strongest reasoning) */
const JUDGE_MODEL = 'claude-opus-4-6';

/** Max tokens for persona calls */
const PERSONA_MAX_TOKENS = 4096;

/** Max tokens for synthesis call (legacy) */
const SYNTHESIS_MAX_TOKENS = 8192;

/** Max tokens for judge call (needs room for full TailoringResult + traces) */
const JUDGE_MAX_TOKENS = 32768;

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
 */
async function runSinglePersona(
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

// --- New Pipeline Functions ---

/**
 * Run all 4 persona analyses in parallel.
 *
 * Uses Promise.allSettled so partial results are usable if individual personas fail.
 *
 * @returns Array of successful PersonaReview results
 */
export async function runPersonas(
  client: Anthropic,
  resumeJson: string,
  jdContent: string,
  jdAnalysis: string,
  bankEntries: string
): Promise<PersonaReview[]> {
  const userMessage = buildAnalysisUserMessage(
    resumeJson,
    jdContent,
    jdAnalysis,
    bankEntries
  );

  const personaConfigs = [
    { prompt: RECRUITER_PROMPT, name: 'Recruiter' },
    { prompt: HIRING_MANAGER_PROMPT, name: 'Hiring Manager' },
    { prompt: DOMAIN_EXPERT_PROMPT, name: 'Domain Expert' },
    { prompt: ATS_PROMPT, name: 'ATS' },
  ];

  const personaResults = await Promise.allSettled(
    personaConfigs.map(({ prompt, name }) =>
      runSinglePersona(client, prompt, userMessage, name)
    )
  );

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
    `[deep-analysis] Personas complete: ${reviews.length}/${personaConfigs.length} succeeded`
  );

  return reviews;
}

/**
 * Build an interactive gap report from persona reviews.
 *
 * Pure function -- no AI call. Aggregates structured output from:
 * - ATS keywordMap (keyword gaps)
 * - HM responsibilityMapping (experience/skill gaps)
 * - Domain Expert domainGaps + technicalDepthAssessment (qualification/skill gaps)
 *
 * @returns GapReport with items, current score, and projected score range
 */
export function buildGapReport(reviews: PersonaReview[]): GapReport {
  const items: GapReportItem[] = [];
  let idCounter = 0;

  // --- ATS keyword gaps ---
  const atsReview = reviews.find((r): r is ATSReview => r.persona === 'ATS');
  if (atsReview) {
    for (const kw of atsReview.keywordMap) {
      const coverageStatus =
        kw.status === 'exact_match'
          ? 'covered' as const
          : kw.status === 'near_match'
            ? 'weak' as const
            : 'missing' as const;

      items.push({
        id: `gap-kw-${idCounter++}`,
        jdRequirement: kw.jdKeyword,
        category: 'keyword',
        coverageStatus,
        currentEvidence: kw.location,
        checked: coverageStatus !== 'covered',
      });
    }
  }

  // --- HM responsibility mapping gaps ---
  const hmReview = reviews.find(
    (r): r is HiringManagerReview => r.persona === 'Hiring Manager'
  );
  if (hmReview) {
    for (const resp of hmReview.responsibilityMapping) {
      // Skip if already covered by an ATS keyword (avoid duplication)
      const alreadyTracked = items.some(
        (item) =>
          item.jdRequirement.toLowerCase() === resp.jdResponsibility.toLowerCase()
      );
      if (alreadyTracked) continue;

      items.push({
        id: `gap-exp-${idCounter++}`,
        jdRequirement: resp.jdResponsibility,
        category: 'experience',
        coverageStatus: resp.gapSeverity === 'none' ? 'covered' : resp.gapSeverity,
        currentEvidence: resp.resumeEvidence,
        checked: resp.gapSeverity !== 'none',
      });
    }
  }

  // --- Domain Expert gaps ---
  const deReview = reviews.find(
    (r): r is DomainExpertReview => r.persona === 'Domain Expert'
  );
  if (deReview) {
    // Domain gaps as qualifications
    for (const gap of deReview.domainGaps) {
      const alreadyTracked = items.some(
        (item) => item.jdRequirement.toLowerCase() === gap.toLowerCase()
      );
      if (alreadyTracked) continue;

      items.push({
        id: `gap-qual-${idCounter++}`,
        jdRequirement: gap,
        category: 'qualification',
        coverageStatus: 'missing',
        currentEvidence: null,
        checked: true,
      });
    }

    // Technical skills rated as "absent" or "familiar"
    for (const skill of deReview.technicalDepthAssessment) {
      if (skill.depth === 'absent' || skill.depth === 'familiar') {
        const alreadyTracked = items.some(
          (item) =>
            item.jdRequirement.toLowerCase() === skill.skill.toLowerCase()
        );
        if (alreadyTracked) continue;

        items.push({
          id: `gap-skill-${idCounter++}`,
          jdRequirement: skill.skill,
          category: 'skill',
          coverageStatus: skill.depth === 'absent' ? 'missing' : 'weak',
          currentEvidence:
            skill.depth === 'familiar' ? skill.evidence : null,
          checked: true,
        });
      }
    }
  }

  // --- Calculate scores ---
  const totalItems = items.length;
  const coveredCount = items.filter((i) => i.coverageStatus === 'covered').length;
  const weakCount = items.filter((i) => i.coverageStatus === 'weak').length;
  const checkedCount = items.filter((i) => i.checked).length;

  // Current score: weighted average (covered=1, weak=0.5, missing=0)
  const currentScore =
    totalItems > 0
      ? Math.round(((coveredCount + weakCount * 0.5) / totalItems) * 100)
      : 50;

  // Projected range: if all checked gaps are addressed
  const potentialGain = totalItems > 0 ? (100 - currentScore) : 0;
  const addressableRatio = totalItems > 0 ? checkedCount / totalItems : 0;
  const projectedMin = Math.round(currentScore + potentialGain * addressableRatio * 0.6);
  const projectedMax = Math.round(currentScore + potentialGain * addressableRatio * 0.95);

  return {
    items,
    currentScore,
    projectedScoreRange: {
      min: Math.min(projectedMin, 100),
      max: Math.min(projectedMax, 100),
    },
  };
}

/**
 * Run the Opus judge to generate final per-bullet suggestions.
 *
 * This is the BRAIN of the Deep Analysis pipeline. The judge receives
 * everything and produces a TailoringResult directly -- no separate
 * tailoring call needed.
 *
 * @returns TailoringResult (same format as standard tailoring, plus reasoningTraces)
 */
export async function runJudge(
  client: Anthropic,
  personaReviews: PersonaReview[],
  checkedGaps: string[],
  resumeJson: string,
  jdContent: string,
  jdAnalysis: string,
  bankEntries: string,
  intensity: string
): Promise<JudgeResult> {
  console.log(
    `[deep-analysis] Starting Opus judge (${checkedGaps.length} checked gaps, intensity=${intensity})...`
  );

  const userMessage = buildJudgeUserMessage({
    personaReviews,
    checkedGaps,
    resumeJson,
    jdContent,
    jdAnalysis,
    bankEntries,
    intensity,
  });

  // Use streaming to avoid SDK timeout for long Opus calls
  const stream = client.messages.stream({
    model: JUDGE_MODEL,
    max_tokens: JUDGE_MAX_TOKENS,
    system: [
      {
        type: 'text' as const,
        text: JUDGE_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' as const },
      },
    ],
    messages: [
      { role: 'user', content: userMessage + '\n\nIMPORTANT: Respond with ONLY the raw JSON object. No preamble, no explanation, no markdown. Your response must start with { and end with }.' },
    ],
  });

  const response = await stream.finalMessage();

  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Opus judge');
  }

  // Strip markdown code blocks and any leading non-JSON text
  let jsonText = textBlock.text.trim();
  if (jsonText.startsWith('```')) {
    jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  // Safety: find the first '{' in case model adds preamble despite instructions
  const jsonStart = jsonText.indexOf('{');
  const jsonEnd = jsonText.lastIndexOf('}');
  if (jsonStart > 0 && jsonEnd > jsonStart) {
    console.warn(`[deep-analysis] Judge had ${jsonStart} chars of preamble before JSON, stripping`);
    jsonText = jsonText.slice(jsonStart, jsonEnd + 1);
  }

  let result: JudgeResult;
  try {
    result = JSON.parse(jsonText) as JudgeResult;
  } catch (parseErr) {
    console.error('[deep-analysis] Judge JSON parse failed. First 500 chars:', jsonText.slice(0, 500));
    throw new Error(`Judge returned invalid JSON: ${(parseErr as Error).message}`);
  }

  // Post-process: enforce hard character ceiling based on longest existing bullet.
  // Any rewrite exceeding this gets demoted to "keep" — prevents LaTeX line overflow.
  const maxBulletLen = extractMaxBulletLength(resumeJson);
  let demotedCount = 0;
  for (const s of result.suggestions) {
    if (s.action === 'rewrite' && s.suggestedText && s.suggestedText.length > maxBulletLen) {
      console.warn(
        `[deep-analysis] Bullet exceeds ceiling: ${s.suggestedText.length}/${maxBulletLen} chars, demoting to keep`
      );
      s.action = 'keep';
      s.suggestedText = '';
      s.rationale = `[Auto-demoted] Exceeded max bullet length (${maxBulletLen} chars). ${s.rationale}`;
      s.confidence = 'low';
      demotedCount++;
    }
  }

  console.log(
    `[deep-analysis] Opus judge complete: ${result.suggestions.length} suggestions` +
    `${demotedCount > 0 ? ` (${demotedCount} demoted for budget)` : ''}, ` +
    `${result.warnings.length} warnings, score=${result.matchScore.overall}`
  );

  return result;
}

// --- Legacy Pipeline (backward compat) ---

/**
 * Run the full deep analysis pipeline (LEGACY).
 *
 * Phase 1: 4 persona calls in parallel via Promise.allSettled
 * Phase 2: Synthesis call combining successful reviews
 *
 * @deprecated Use runPersonas() + buildGapReport() + runJudge() for the new pipeline
 */
export async function runDeepAnalysis(
  client: Anthropic,
  resumeJson: string,
  jdContent: string,
  jdAnalysis: string,
  bankEntries: string
): Promise<DeepAnalysisResult> {
  const reviews = await runPersonas(
    client,
    resumeJson,
    jdContent,
    jdAnalysis,
    bankEntries
  );

  // Phase 2: Synthesis call with combined reviews
  const userMessage = buildAnalysisUserMessage(
    resumeJson,
    jdContent,
    jdAnalysis,
    bankEntries
  );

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
