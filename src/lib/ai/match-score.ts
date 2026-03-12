/**
 * Client-side match score computation.
 *
 * Computes a 0-100 match score between a resume and a JD analysis
 * with weighted breakdown across hard skills, soft skills, keyword
 * coverage, and structure heuristics. Runs entirely client-side
 * with no API calls for instant feedback.
 *
 * Weight distribution:
 *   - Hard skills:  0.35
 *   - Soft skills:  0.15
 *   - Keywords:     0.30
 *   - Structure:    0.20
 *
 * Importance weighting:
 *   - required:     2x
 *   - preferred:    1x
 *   - nice-to-have: 0.5x
 */
import type { ResumeDocument } from '@/types/resume';
import type {
  JDAnalysis,
  JDRequirement,
  ImportanceLevel,
  MatchScoreBreakdown,
  MatchScoreCategory,
} from '@/types/job-description';

// --- Constants ---

const WEIGHTS = {
  hardSkills: 0.35,
  softSkills: 0.15,
  keywords: 0.30,
  structure: 0.20,
} as const;

const IMPORTANCE_MULTIPLIER: Record<ImportanceLevel, number> = {
  required: 2,
  preferred: 1,
  'nice-to-have': 0.5,
};

/**
 * Common tech abbreviation mappings.
 * Keys are normalized (lowercase). Values are arrays of equivalent forms.
 */
const ABBREVIATION_MAP: Record<string, string[]> = {
  javascript: ['js', 'javascript', 'ecmascript'],
  js: ['js', 'javascript', 'ecmascript'],
  typescript: ['ts', 'typescript'],
  ts: ['ts', 'typescript'],
  'machine learning': ['ml', 'machine learning'],
  ml: ['ml', 'machine learning'],
  'artificial intelligence': ['ai', 'artificial intelligence'],
  ai: ['ai', 'artificial intelligence'],
  'continuous integration': ['ci', 'continuous integration', 'ci/cd'],
  'continuous deployment': ['cd', 'continuous deployment', 'ci/cd'],
  'ci/cd': ['ci/cd', 'continuous integration', 'continuous deployment'],
  kubernetes: ['k8s', 'kubernetes'],
  k8s: ['k8s', 'kubernetes'],
  'amazon web services': ['aws', 'amazon web services'],
  aws: ['aws', 'amazon web services'],
  'google cloud platform': ['gcp', 'google cloud platform', 'google cloud'],
  gcp: ['gcp', 'google cloud platform', 'google cloud'],
  postgres: ['postgres', 'postgresql'],
  postgresql: ['postgres', 'postgresql'],
  'react.js': ['react', 'react.js', 'reactjs'],
  react: ['react', 'react.js', 'reactjs'],
  reactjs: ['react', 'react.js', 'reactjs'],
  'node.js': ['node', 'node.js', 'nodejs'],
  nodejs: ['node', 'node.js', 'nodejs'],
  'vue.js': ['vue', 'vue.js', 'vuejs'],
  vue: ['vue', 'vue.js', 'vuejs'],
  'next.js': ['next', 'next.js', 'nextjs'],
  nextjs: ['next', 'next.js', 'nextjs'],
};

// --- Text Extraction ---

/**
 * Concatenate all text from a resume into a single lowercase string.
 * Includes metadata summary, entry titles, organizations, bullet text, and skills.
 */
export function extractAllText(resume: ResumeDocument): string {
  const parts: string[] = [];

  // Metadata
  if (resume.metadata.summary) {
    parts.push(resume.metadata.summary);
  }

  // Sections
  for (const section of resume.sections) {
    for (const entry of section.entries) {
      if (entry.title) parts.push(entry.title);
      if (entry.organization) parts.push(entry.organization);
      if (entry.location) parts.push(entry.location);

      for (const bullet of entry.bullets) {
        if (bullet.text) parts.push(bullet.text);
      }

      if (entry.skills.length > 0) {
        parts.push(entry.skills.join(' '));
      }
    }
  }

  return parts.join(' ').toLowerCase();
}

/**
 * Collect all skills from a resume across all section entries.
 */
export function extractAllSkills(resume: ResumeDocument): string[] {
  const skills: string[] = [];

  for (const section of resume.sections) {
    for (const entry of section.entries) {
      skills.push(...entry.skills);
    }
  }

  return skills;
}

// --- Matching Logic ---

/**
 * Check if a term (or its abbreviation equivalents) appears in the text.
 */
function termMatchesText(term: string, text: string): boolean {
  const normalized = term.toLowerCase().trim();
  if (!normalized) return false;

  // Direct substring match
  if (text.includes(normalized)) return true;

  // Abbreviation matching
  const equivalents = ABBREVIATION_MAP[normalized];
  if (equivalents) {
    for (const equiv of equivalents) {
      if (text.includes(equiv.toLowerCase())) return true;
    }
  }

  return false;
}

/**
 * Check if a term (or its abbreviation equivalents) appears in a skills array.
 */
function termMatchesSkills(term: string, skills: string[]): boolean {
  const normalized = term.toLowerCase().trim();
  if (!normalized) return false;

  const normalizedSkills = skills.map((s) => s.toLowerCase());

  // Direct match
  if (normalizedSkills.some((s) => s.includes(normalized) || normalized.includes(s))) {
    return true;
  }

  // Abbreviation matching
  const equivalents = ABBREVIATION_MAP[normalized];
  if (equivalents) {
    for (const equiv of equivalents) {
      const equivLower = equiv.toLowerCase();
      if (normalizedSkills.some((s) => s.includes(equivLower) || equivLower.includes(s))) {
        return true;
      }
    }
  }

  return false;
}

// --- Scoring Functions ---

/**
 * Score a list of JD requirements against resume content.
 * Uses importance weighting: required 2x, preferred 1x, nice-to-have 0.5x.
 */
function scoreRequirements(
  requirements: JDRequirement[],
  resumeText: string,
  resumeSkills: string[]
): MatchScoreCategory {
  if (requirements.length === 0) {
    return { score: 0, matched: 0, total: 0, details: [] };
  }

  const details: MatchScoreCategory['details'] = [];
  let weightedMatched = 0;
  let weightedTotal = 0;
  let matchCount = 0;

  for (const req of requirements) {
    const multiplier = IMPORTANCE_MULTIPLIER[req.importance] ?? 1;
    const found =
      termMatchesText(req.term, resumeText) ||
      termMatchesSkills(req.term, resumeSkills);

    details.push({
      term: req.term,
      found,
      importance: req.importance,
    });

    weightedTotal += multiplier;
    if (found) {
      weightedMatched += multiplier;
      matchCount++;
    }
  }

  const score =
    weightedTotal > 0
      ? Math.round((weightedMatched / weightedTotal) * 100)
      : 0;

  return {
    score: Math.min(100, Math.max(0, score)),
    matched: matchCount,
    total: requirements.length,
    details,
  };
}

/**
 * Score keyword coverage against resume text.
 */
function scoreKeywords(
  keywords: string[],
  resumeText: string,
  resumeSkills: string[]
): MatchScoreCategory {
  if (keywords.length === 0) {
    return { score: 0, matched: 0, total: 0, details: [] };
  }

  const details: MatchScoreCategory['details'] = [];
  let matchCount = 0;

  for (const keyword of keywords) {
    const found =
      termMatchesText(keyword, resumeText) ||
      termMatchesSkills(keyword, resumeSkills);

    details.push({
      term: keyword,
      found,
      importance: 'preferred' as ImportanceLevel, // Keywords have no importance level
    });

    if (found) matchCount++;
  }

  const score = Math.round((matchCount / keywords.length) * 100);

  return {
    score: Math.min(100, Math.max(0, score)),
    matched: matchCount,
    total: keywords.length,
    details,
  };
}

/**
 * Score structure heuristics based on resume completeness.
 *
 * Heuristics:
 * - Has summary section or metadata.summary: +20 points if JD is senior-level
 * - Has experience section: +20 points
 * - Has skills section: +20 points
 * - Has education section: +20 points
 * - Bullet count 3-5 per entry: +10 bonus; <2 or >8: -10 penalty
 * - Single-page heuristic: total bullets <= 20: +10
 */
function scoreStructure(
  resume: ResumeDocument,
  analysis: JDAnalysis
): MatchScoreCategory {
  let score = 0;
  const details: MatchScoreCategory['details'] = [];
  let totalChecks = 0;
  let matchCount = 0;

  const sectionTypes = new Set(resume.sections.map((s) => s.type));

  // Summary presence (important for senior roles)
  const hasSummary = !!(resume.metadata.summary && resume.metadata.summary.trim());
  const isSenior =
    analysis.experienceLevel &&
    ['senior', 'lead', 'staff', 'principal', 'director', 'manager'].some(
      (level) => analysis.experienceLevel.toLowerCase().includes(level)
    );

  totalChecks++;
  if (hasSummary) {
    score += isSenior ? 20 : 10;
    matchCount++;
    details.push({ term: 'Summary section', found: true, importance: 'preferred' });
  } else {
    details.push({ term: 'Summary section', found: false, importance: isSenior ? 'required' : 'preferred' });
  }

  // Experience section
  totalChecks++;
  if (sectionTypes.has('experience')) {
    score += 20;
    matchCount++;
    details.push({ term: 'Experience section', found: true, importance: 'required' });
  } else {
    details.push({ term: 'Experience section', found: false, importance: 'required' });
  }

  // Skills section
  totalChecks++;
  if (sectionTypes.has('skills')) {
    score += 20;
    matchCount++;
    details.push({ term: 'Skills section', found: true, importance: 'required' });
  } else {
    details.push({ term: 'Skills section', found: false, importance: 'required' });
  }

  // Education section
  totalChecks++;
  if (sectionTypes.has('education')) {
    score += 20;
    matchCount++;
    details.push({ term: 'Education section', found: true, importance: 'preferred' });
  } else {
    details.push({ term: 'Education section', found: false, importance: 'preferred' });
  }

  // Bullet count heuristics
  let totalBullets = 0;
  let entryCount = 0;
  for (const section of resume.sections) {
    if (section.type === 'experience' || section.type === 'projects') {
      for (const entry of section.entries) {
        entryCount++;
        totalBullets += entry.bullets.length;
      }
    }
  }

  totalChecks++;
  if (entryCount > 0) {
    const avgBullets = totalBullets / entryCount;
    if (avgBullets >= 3 && avgBullets <= 5) {
      score += 10;
      matchCount++;
      details.push({ term: 'Bullet count (3-5 per entry)', found: true, importance: 'nice-to-have' });
    } else if (avgBullets < 2 || avgBullets > 8) {
      score -= 10;
      details.push({ term: 'Bullet count (3-5 per entry)', found: false, importance: 'nice-to-have' });
    } else {
      matchCount++;
      details.push({ term: 'Bullet count (3-5 per entry)', found: true, importance: 'nice-to-have' });
    }
  } else {
    details.push({ term: 'Bullet count (3-5 per entry)', found: false, importance: 'nice-to-have' });
  }

  // Single-page heuristic
  totalChecks++;
  if (totalBullets > 0 && totalBullets <= 20) {
    score += 10;
    matchCount++;
    details.push({ term: 'Concise length (single-page)', found: true, importance: 'nice-to-have' });
  } else if (totalBullets > 20) {
    details.push({ term: 'Concise length (single-page)', found: false, importance: 'nice-to-have' });
  } else {
    details.push({ term: 'Concise length (single-page)', found: false, importance: 'nice-to-have' });
  }

  return {
    score: Math.min(100, Math.max(0, score)),
    matched: matchCount,
    total: totalChecks,
    details,
  };
}

// --- Main API ---

/**
 * Compute a match score between a resume and a JD analysis.
 *
 * Returns an overall score (0-100) and a per-category breakdown with
 * matched/missing item details. Runs entirely client-side.
 *
 * @param resume - The resume document to score
 * @param analysis - The JD analysis to score against
 * @returns MatchScoreBreakdown with overall and per-category scores
 */
export function computeMatchScore(
  resume: ResumeDocument,
  analysis: JDAnalysis
): MatchScoreBreakdown {
  // Check if analysis has any content to score against
  const hasContent =
    analysis.hardSkills.length > 0 ||
    analysis.softSkills.length > 0 ||
    analysis.keywords.length > 0;

  if (!hasContent) {
    const emptyCategory: MatchScoreCategory = {
      score: 0,
      matched: 0,
      total: 0,
      details: [],
    };
    return {
      overall: 0,
      breakdown: {
        hardSkills: emptyCategory,
        softSkills: emptyCategory,
        keywords: emptyCategory,
        structure: emptyCategory,
      },
    };
  }

  const resumeText = extractAllText(resume);
  const resumeSkills = extractAllSkills(resume);

  const hardSkills = scoreRequirements(
    analysis.hardSkills,
    resumeText,
    resumeSkills
  );
  const softSkills = scoreRequirements(
    analysis.softSkills,
    resumeText,
    resumeSkills
  );
  const keywords = scoreKeywords(analysis.keywords, resumeText, resumeSkills);
  const structure = scoreStructure(resume, analysis);

  // Weighted overall score
  const rawOverall =
    hardSkills.score * WEIGHTS.hardSkills +
    softSkills.score * WEIGHTS.softSkills +
    keywords.score * WEIGHTS.keywords +
    structure.score * WEIGHTS.structure;

  const overall = Math.min(100, Math.max(0, Math.round(rawOverall)));

  return {
    overall,
    breakdown: {
      hardSkills,
      softSkills,
      keywords,
      structure,
    },
  };
}
