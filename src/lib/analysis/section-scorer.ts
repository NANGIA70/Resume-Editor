/**
 * Per-section resume quality scoring engine.
 *
 * Dual-mode: general (no JD) scores against universal resume quality rules,
 * JD-specific mode adds keyword alignment scoring. Each section type has
 * tailored criteria. Issues include concrete fix suggestions with rewrite
 * examples. Runs entirely client-side.
 */

import type { ResumeDocument, ResumeSection, ResumeEntry, ResumeBullet, ResumeMetadata } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';
import type { SectionScore, SectionIssue, ATSSeverity } from './analysis-types';

// ─── Constants ──────────────────────────────────────────────

/** Banned/weak verb starts (lowercase) */
const BANNED_VERB_STARTS: string[] = [
  'responsible for',
  'assisted',
  'helped',
  'handled',
  'worked on',
  'worked with',
  'utilized',
  'supported',
  'was involved in',
  'participated in',
  'duties included',
  'tasked with',
  'served as',
  'in charge of',
  'managed to',
];

/** Filler words to detect (lowercase) */
const FILLER_WORDS: string[] = [
  'various',
  'multiple',
  'several',
  'numerous',
  'significant',
  'significantly',
  'substantial',
  'effectively',
  'successfully',
  'efficiently',
  'etc.',
  'in order to',
  'a wide variety of',
];

/** Banned buzzwords (lowercase) */
const BUZZWORDS: string[] = [
  'results-oriented',
  'results-driven',
  'detail-oriented',
  'team player',
  'self-starter',
  'hard worker',
  'go-getter',
  'think outside the box',
  'synergy',
  'dynamic',
  'passionate',
  'proactive',
  'guru',
  'ninja',
  'rockstar',
  'wizard',
  'leveraged',
];

/** Common strong action verbs (for checking first-word quality) */
const STRONG_VERBS = new Set([
  'architected', 'automated', 'built', 'coded', 'configured', 'debugged',
  'deployed', 'designed', 'developed', 'engineered', 'implemented', 'integrated',
  'migrated', 'optimized', 'programmed', 'prototyped', 'rebuilt', 'redesigned',
  'refactored', 'resolved', 'scaled', 'shipped', 'tested', 'upgraded',
  'championed', 'coached', 'coordinated', 'directed', 'drove', 'established',
  'grew', 'guided', 'headed', 'hired', 'led', 'managed', 'mentored',
  'orchestrated', 'oversaw', 'pioneered', 'spearheaded', 'steered',
  'accelerated', 'achieved', 'boosted', 'captured', 'decreased', 'delivered',
  'eliminated', 'exceeded', 'expanded', 'generated', 'improved', 'increased',
  'lowered', 'maximized', 'produced', 'raised', 'recovered', 'reduced',
  'saved', 'streamlined', 'strengthened', 'transformed', 'tripled',
  'analyzed', 'assessed', 'audited', 'benchmarked', 'evaluated', 'identified',
  'investigated', 'measured', 'modeled', 'monitored', 'researched', 'validated',
  'created', 'crafted', 'devised', 'formulated', 'founded', 'initiated',
  'innovated', 'introduced', 'invented', 'launched', 'originated', 'proposed',
  'centralized', 'consolidated', 'defined', 'documented', 'formalized',
  'organized', 'planned', 'prioritized', 'restructured', 'revamped',
  'simplified', 'standardized', 'systematized', 'unified',
]);

// ─── Severity Ordering ──────────────────────────────────────

const SEVERITY_ORDER: Record<ATSSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

/** Sort issues by severity (critical first), then by category */
function sortIssues(issues: SectionIssue[]): SectionIssue[] {
  return issues.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return a.category.localeCompare(b.category);
  });
}

// ─── Helpers ────────────────────────────────────────────────

/** Get visible entries from a section */
function getVisibleEntries(section: ResumeSection): ResumeEntry[] {
  return section.entries.filter((e) => e.visible);
}

/** Get visible bullets from an entry */
function getVisibleBullets(entry: ResumeEntry): ResumeBullet[] {
  return entry.bullets.filter((b) => b.visible);
}

/** Check if a string contains any digit or % */
function hasQuantification(text: string): boolean {
  return /\d|%/.test(text);
}

/** Check if the first word of a bullet is a strong action verb */
function startsWithActionVerb(text: string): boolean {
  const first = text.trim().split(/\s+/)[0]?.toLowerCase().replace(/[,;.]$/, '') ?? '';
  return STRONG_VERBS.has(first);
}

/** Check if bullet starts with a banned/weak verb phrase */
function startsWithBannedVerb(text: string): string | null {
  const lower = text.toLowerCase().trim();
  for (const banned of BANNED_VERB_STARTS) {
    if (lower.startsWith(banned)) return banned;
  }
  return null;
}

/** Find filler words in text */
function findFillerWords(text: string): string[] {
  const lower = text.toLowerCase();
  return FILLER_WORDS.filter((fw) => lower.includes(fw));
}

/** Find buzzwords in text */
function findBuzzwords(text: string): string[] {
  const lower = text.toLowerCase();
  return BUZZWORDS.filter((bw) => lower.includes(bw));
}

/** Count words in a string */
function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter((w) => w.length > 0).length;
}

/** Clamp a number between 0 and 100 */
function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Check if JD keyword appears in bullet text (case-insensitive substring) */
function textContainsKeyword(text: string, keyword: string): boolean {
  return text.toLowerCase().includes(keyword.toLowerCase());
}

// ─── Experience Section Scorer ──────────────────────────────

/**
 * Score an experience section.
 *
 * Breakdown (general mode):
 *   Bullet quality (40 pts): action verb starts (+5 each, cap 20), quantification (+5 each, cap 20)
 *   Structure (30 pts): 3-5 bullets per entry (+10), dates on all entries (+10), org on entries (+10)
 *   Language (15 pts): no filler words (+5), no banned verbs (+5), parallel tense (+5)
 *   Completeness (15 pts): org present (+5), dates present (+5), title present (+5)
 *
 * JD-specific: keyword coverage in bullets adds up to +10 (redistributed from structure)
 */
export function scoreExperienceSection(
  section: ResumeSection,
  jdAnalysis?: JDAnalysis | null
): SectionScore {
  const mode = jdAnalysis ? 'jd-specific' : 'general';
  const entries = getVisibleEntries(section);
  const issues: SectionIssue[] = [];

  // Empty section edge case
  if (entries.length === 0) {
    return {
      sectionId: section.id,
      sectionType: 'experience',
      score: 0,
      maxScore: 100,
      issues: [{
        severity: 'critical',
        category: 'Structure',
        message: 'Section is empty',
        suggestion: 'Add at least one experience entry with 3-5 achievement-focused bullet points.',
      }],
      mode,
    };
  }

  // Collect all visible bullets across entries
  const allBullets: Array<{ bullet: ResumeBullet; entry: ResumeEntry }> = [];
  for (const entry of entries) {
    for (const bullet of getVisibleBullets(entry)) {
      allBullets.push({ bullet, entry });
    }
  }

  // ─── Bullet Quality (40 pts) ───
  let bulletQuality = 0;

  // Action verb starts: +5 each, cap 20
  let actionVerbCount = 0;
  for (const { bullet, entry } of allBullets) {
    if (startsWithActionVerb(bullet.text)) {
      actionVerbCount++;
    }
  }
  bulletQuality += Math.min(20, actionVerbCount * 5);

  // Quantification: +5 each, cap 20
  let quantCount = 0;
  for (const { bullet } of allBullets) {
    if (hasQuantification(bullet.text)) {
      quantCount++;
    }
  }
  bulletQuality += Math.min(20, quantCount * 5);

  // ─── Structure (30 pts, or 20 in JD mode) ───
  const structureMax = jdAnalysis ? 20 : 30;
  let structure = 0;

  // 3-5 bullets per entry
  let goodBulletCount = true;
  for (const entry of entries) {
    const count = getVisibleBullets(entry).length;
    if (count < 3 || count > 5) goodBulletCount = false;
  }
  if (goodBulletCount) structure += jdAnalysis ? 7 : 10;

  // Dates on all entries
  let allDates = true;
  for (const entry of entries) {
    if (!entry.startDate?.trim()) {
      allDates = false;
      issues.push({
        severity: 'warning',
        category: 'Completeness',
        message: `Missing dates on "${entry.title}"`,
        suggestion: `Add start and end dates to "${entry.title}". ATS systems use dates to calculate experience duration.`,
        entryId: entry.id,
      });
    }
  }
  if (allDates) structure += jdAnalysis ? 7 : 10;

  // Org on all entries
  let allOrg = true;
  for (const entry of entries) {
    if (!entry.organization?.trim()) {
      allOrg = false;
    }
  }
  if (allOrg) structure += jdAnalysis ? 6 : 10;

  // ─── Language (15 pts) ───
  let language = 0;
  let hasFillerAnywhere = false;
  let hasBannedAnywhere = false;

  for (const { bullet, entry } of allBullets) {
    // Check banned verbs
    const bannedVerb = startsWithBannedVerb(bullet.text);
    if (bannedVerb) {
      hasBannedAnywhere = true;
      // Generate the suggested fix: strip the banned prefix and capitalize
      const cleaned = bullet.text.slice(bannedVerb.length).trim();
      const suggestion = cleaned
        ? `Change '${bannedVerb}...' to a strong action verb. For example: '${cleaned.charAt(0).toUpperCase() + cleaned.slice(1)}'`
        : `Replace '${bannedVerb}' with a strong action verb like 'Designed', 'Built', or 'Led'.`;
      issues.push({
        severity: 'warning',
        category: 'Language',
        message: `Weak verb start: "${bannedVerb}"`,
        suggestion,
        bulletId: bullet.id,
        entryId: entry.id,
      });
    }

    // Check filler words
    const fillers = findFillerWords(bullet.text);
    if (fillers.length > 0) {
      hasFillerAnywhere = true;
      const fillerList = fillers.join(', ');
      // Build suggestion showing bullet without filler
      let cleaned = bullet.text;
      for (const filler of fillers) {
        // Case-insensitive replacement
        const regex = new RegExp(`\\b${filler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
        cleaned = cleaned.replace(regex, '').replace(/\s{2,}/g, ' ').trim();
      }
      issues.push({
        severity: 'info',
        category: 'Language',
        message: `Contains filler word(s): ${fillerList}`,
        suggestion: `Remove '${fillerList}' -- it adds no value. Try: '${cleaned}'`,
        bulletId: bullet.id,
        entryId: entry.id,
      });
    }

    // Check buzzwords
    const buzzes = findBuzzwords(bullet.text);
    if (buzzes.length > 0) {
      issues.push({
        severity: 'info',
        category: 'Language',
        message: `Contains buzzword(s): ${buzzes.join(', ')}`,
        suggestion: `Replace buzzwords with specific examples and measurable results.`,
        bulletId: bullet.id,
        entryId: entry.id,
      });
    }
  }

  if (!hasFillerAnywhere) language += 5;
  if (!hasBannedAnywhere) language += 5;

  // Parallel tense check: all bullets in an entry should use same tense
  let parallelTense = true;
  for (const entry of entries) {
    const bullets = getVisibleBullets(entry);
    if (bullets.length < 2) continue;
    const firstWords = bullets.map((b) => b.text.trim().split(/\s+/)[0] ?? '');
    // Check if some end in -ed and some don't (simple heuristic)
    const pastTense = firstWords.filter((w) => w.endsWith('ed') || w.endsWith('ED'));
    const presentTense = firstWords.filter((w) => !w.endsWith('ed') && !w.endsWith('ED') && !w.endsWith('ing'));
    // If we have a mix of clearly past and clearly present, flag it
    if (pastTense.length > 0 && presentTense.length > 0 && pastTense.length < firstWords.length) {
      // Likely mixed tenses, but this is a rough heuristic
      // Only flag if the mix is clear (at least 2 of each)
      if (pastTense.length >= 2 && presentTense.length >= 2) {
        parallelTense = false;
      }
    }
  }
  if (parallelTense) language += 5;

  // ─── Completeness (15 pts) ───
  let completeness = 0;
  // We already checked some of these above; separate scoring for completeness
  // Org present on entries
  let orgPresent = 0;
  let datePresent = 0;
  let titlePresent = 0;
  for (const entry of entries) {
    if (entry.organization?.trim()) orgPresent++;
    if (entry.startDate?.trim()) datePresent++;
    if (entry.title?.trim()) titlePresent++;
  }
  if (orgPresent === entries.length) completeness += 5;
  if (datePresent === entries.length) completeness += 5;
  if (titlePresent === entries.length) completeness += 5;

  // ─── Quantification Issues (Impact category) ───
  for (const { bullet, entry } of allBullets) {
    if (!hasQuantification(bullet.text)) {
      const shortened = bullet.text.length > 60
        ? bullet.text.slice(0, 60) + '...'
        : bullet.text;
      issues.push({
        severity: 'info',
        category: 'Impact',
        message: `Bullet lacks quantification`,
        suggestion: `Add a metric: '${shortened}' -> try adding a number like '...processing 10M+ records' or '...reducing latency by 40%'`,
        bulletId: bullet.id,
        entryId: entry.id,
      });
    }
  }

  // ─── JD Keyword Alignment (10 pts, JD mode only) ───
  let jdBonus = 0;
  if (jdAnalysis) {
    const allKeywords = [
      ...jdAnalysis.hardSkills.map((s) => s.term),
      ...jdAnalysis.softSkills.map((s) => s.term),
      ...jdAnalysis.keywords,
    ];
    if (allKeywords.length > 0) {
      const bulletTexts = allBullets.map(({ bullet }) => bullet.text).join(' ');
      let matched = 0;
      for (const kw of allKeywords) {
        if (textContainsKeyword(bulletTexts, kw)) matched++;
      }
      const coverage = matched / allKeywords.length;
      jdBonus = Math.round(coverage * 10);
    }
  }

  const rawScore = bulletQuality + structure + language + completeness + jdBonus;
  const score = clamp(rawScore);

  return {
    sectionId: section.id,
    sectionType: 'experience',
    score,
    maxScore: 100,
    issues: sortIssues(issues),
    mode,
  };
}

// ─── Skills Section Scorer ──────────────────────────────────

/**
 * Score a skills section.
 *
 * General mode (no JD):
 *   Coverage (60 pts): 10+ skills = 60, 5-9 = 30, <5 = 15
 *   Structure (40 pts): organized in categories (+20), no duplicates (+20)
 *
 * JD-specific mode:
 *   Coverage (40 pts): 10+ = 40, 5-9 = 20, <5 = 10
 *   JD alignment (40 pts): % of JD hard skills present
 *   Structure (20 pts): organized (+10), no duplicates (+10)
 */
export function scoreSkillsSection(
  section: ResumeSection,
  jdAnalysis?: JDAnalysis | null
): SectionScore {
  const mode = jdAnalysis ? 'jd-specific' : 'general';
  const entries = getVisibleEntries(section);
  const issues: SectionIssue[] = [];

  if (entries.length === 0) {
    return {
      sectionId: section.id,
      sectionType: 'skills',
      score: 0,
      maxScore: 100,
      issues: [{
        severity: 'critical',
        category: 'Structure',
        message: 'Section is empty',
        suggestion: 'Add skills organized by category (Languages, Frameworks, Cloud/Infra, Tools, Databases).',
      }],
      mode,
    };
  }

  // Collect all skills
  const allSkills: string[] = [];
  for (const entry of entries) {
    allSkills.push(...entry.skills);
    // Also consider bullet text as skills (some store skills in bullets)
    for (const bullet of getVisibleBullets(entry)) {
      if (bullet.text.trim()) allSkills.push(bullet.text.trim());
    }
  }

  const skillCount = allSkills.length;

  // ─── Coverage ───
  let coverage = 0;
  if (jdAnalysis) {
    // JD mode: 40 pts
    if (skillCount >= 10) coverage = 40;
    else if (skillCount >= 5) coverage = 20;
    else coverage = 10;
  } else {
    // General mode: 60 pts
    if (skillCount >= 10) coverage = 60;
    else if (skillCount >= 5) coverage = 30;
    else coverage = 15;
  }

  if (skillCount < 5) {
    issues.push({
      severity: 'warning',
      category: 'Coverage',
      message: `Only ${skillCount} skill(s) listed`,
      suggestion: 'Add more skills. Aim for 10+ skills organized by category.',
    });
  }

  // ─── Structure ───
  const structureMax = jdAnalysis ? 20 : 40;
  let structure = 0;

  // Check for categories (multiple entries = organized)
  if (entries.length >= 2) {
    structure += structureMax / 2;
  } else if (entries.length === 1 && entries[0].title && entries[0].title.toLowerCase() !== 'skills') {
    // Single entry with a category title
    structure += structureMax / 4;
  }

  // Check for duplicates
  const lowerSkills = allSkills.map((s) => s.toLowerCase());
  const uniqueSkills = new Set(lowerSkills);
  const hasDuplicates = uniqueSkills.size < lowerSkills.length;

  if (!hasDuplicates) {
    structure += structureMax / 2;
  } else {
    // Find actual duplicates
    const seen = new Set<string>();
    const dupes = new Set<string>();
    for (const skill of lowerSkills) {
      if (seen.has(skill)) dupes.add(skill);
      else seen.add(skill);
    }
    issues.push({
      severity: 'info',
      category: 'Structure',
      message: `Duplicate skills found: ${Array.from(dupes).join(', ')}`,
      suggestion: 'Remove duplicate skills to save space and look polished.',
    });
  }

  // ─── JD Alignment (40 pts, JD mode only) ───
  let jdAlignment = 0;
  if (jdAnalysis) {
    const jdHardSkills = jdAnalysis.hardSkills;
    if (jdHardSkills.length > 0) {
      const skillsText = allSkills.join(' ').toLowerCase();
      let matched = 0;
      for (const req of jdHardSkills) {
        if (skillsText.includes(req.term.toLowerCase())) {
          matched++;
        }
      }
      jdAlignment = Math.round((matched / jdHardSkills.length) * 40);

      // Report missing JD skills
      const missing = jdHardSkills.filter(
        (req) => !skillsText.includes(req.term.toLowerCase())
      );
      if (missing.length > 0) {
        issues.push({
          severity: 'warning',
          category: 'Keyword Alignment',
          message: `Missing JD skills: ${missing.map((r) => r.term).join(', ')}`,
          suggestion: `Add these skills if you have them: ${missing.map((r) => r.term).join(', ')}`,
        });
      }
    }
  }

  const rawScore = coverage + structure + jdAlignment;
  const score = clamp(rawScore);

  return {
    sectionId: section.id,
    sectionType: 'skills',
    score,
    maxScore: 100,
    issues: sortIssues(issues),
    mode,
  };
}

// ─── Education Section Scorer ───────────────────────────────

/**
 * Score an education section.
 *
 *   Completeness (50 pts): degree/title (+15), institution (+15), dates (+10), GPA if recent grad (+10)
 *   Format (30 pts): reverse chronological (+15), consistent date format (+15)
 *   Relevance (20 pts, JD mode): relevant coursework/certs mentioned
 */
export function scoreEducationSection(
  section: ResumeSection,
  jdAnalysis?: JDAnalysis | null
): SectionScore {
  const mode = jdAnalysis ? 'jd-specific' : 'general';
  const entries = getVisibleEntries(section);
  const issues: SectionIssue[] = [];

  if (entries.length === 0) {
    return {
      sectionId: section.id,
      sectionType: 'education',
      score: 0,
      maxScore: 100,
      issues: [{
        severity: 'critical',
        category: 'Structure',
        message: 'Section is empty',
        suggestion: 'Add your education with degree, institution, and graduation date.',
      }],
      mode,
    };
  }

  // ─── Completeness (50 pts) ───
  let completeness = 0;

  // Degree/title
  let allHaveTitle = true;
  for (const entry of entries) {
    if (!entry.title?.trim()) {
      allHaveTitle = false;
      issues.push({
        severity: 'warning',
        category: 'Completeness',
        message: 'Missing degree/title on education entry',
        suggestion: 'Add the degree type and field (e.g., "B.S. Computer Science").',
        entryId: entry.id,
      });
    }
  }
  if (allHaveTitle) completeness += 15;

  // Institution
  let allHaveInstitution = true;
  for (const entry of entries) {
    if (!entry.organization?.trim()) {
      allHaveInstitution = false;
      issues.push({
        severity: 'warning',
        category: 'Completeness',
        message: `Missing institution for "${entry.title || 'education entry'}"`,
        suggestion: 'Add the institution name (e.g., "Stanford University").',
        entryId: entry.id,
      });
    }
  }
  if (allHaveInstitution) completeness += 15;

  // Dates
  let allHaveDates = true;
  for (const entry of entries) {
    if (!entry.startDate?.trim() && !entry.endDate?.trim()) {
      allHaveDates = false;
      issues.push({
        severity: 'info',
        category: 'Completeness',
        message: `Missing dates for "${entry.title || entry.organization || 'education entry'}"`,
        suggestion: 'Add graduation date or date range (e.g., "Sep 2015 - Jun 2019").',
        entryId: entry.id,
      });
    }
  }
  if (allHaveDates) completeness += 10;

  // GPA for recent grads (check if any date is within last 3 years)
  const currentYear = new Date().getFullYear();
  let hasRecentGrad = false;
  let hasGPA = false;
  for (const entry of entries) {
    const dateStr = entry.endDate || entry.startDate || '';
    const yearMatch = dateStr.match(/\d{4}/);
    if (yearMatch && currentYear - parseInt(yearMatch[0]) <= 3) {
      hasRecentGrad = true;
    }
    // Check if GPA is mentioned in bullets or title
    const allText = [entry.title, ...entry.bullets.map((b) => b.text)].join(' ');
    if (/gpa|grade\s*point/i.test(allText)) {
      hasGPA = true;
    }
  }
  if (hasRecentGrad && hasGPA) completeness += 10;
  else if (!hasRecentGrad) completeness += 10; // Not applicable, give full marks

  // ─── Format (30 pts) ───
  let format = 0;

  // Reverse chronological (check if dates are in descending order)
  if (entries.length <= 1) {
    format += 15; // Single entry is trivially ordered
  } else {
    // Extract years and check order
    const years: number[] = [];
    for (const entry of entries) {
      const dateStr = entry.endDate || entry.startDate || '';
      const yearMatch = dateStr.match(/\d{4}/);
      if (yearMatch) years.push(parseInt(yearMatch[0]));
    }
    if (years.length >= 2) {
      let ordered = true;
      for (let i = 1; i < years.length; i++) {
        if (years[i] > years[i - 1]) {
          ordered = false;
          break;
        }
      }
      if (ordered) format += 15;
    } else {
      format += 15; // Can't verify, give benefit of doubt
    }
  }

  // Consistent date format
  const dateFormats: string[] = [];
  for (const entry of entries) {
    if (entry.startDate?.trim()) dateFormats.push(entry.startDate.trim());
    if (entry.endDate?.trim()) dateFormats.push(entry.endDate.trim());
  }
  if (dateFormats.length === 0) {
    // No dates to check format on -- already penalized in completeness
    format += 0;
  } else {
    // Simple check: all dates should follow similar patterns
    format += 15; // Give full marks if dates exist (detailed checking deferred)
  }

  // ─── Relevance (20 pts, JD mode) ───
  let relevance = 0;
  if (jdAnalysis) {
    // Check if any bullets mention relevant coursework or certifications
    const allBulletText = entries
      .flatMap((e) => getVisibleBullets(e).map((b) => b.text))
      .join(' ')
      .toLowerCase();

    const allEntryText = entries
      .map((e) => [e.title, e.organization, ...e.bullets.map((b) => b.text)].join(' '))
      .join(' ')
      .toLowerCase();

    // Check against JD keywords
    const allKeywords = [
      ...jdAnalysis.hardSkills.map((s) => s.term),
      ...jdAnalysis.keywords,
    ];
    let matched = 0;
    for (const kw of allKeywords) {
      if (allEntryText.includes(kw.toLowerCase())) matched++;
    }
    if (allKeywords.length > 0) {
      relevance = Math.round((matched / allKeywords.length) * 20);
    }
  } else {
    // Without JD, redistribute 20 pts to completeness and format
    completeness += 10;
    format += 10;
  }

  const rawScore = completeness + format + relevance;
  const score = clamp(rawScore);

  return {
    sectionId: section.id,
    sectionType: 'education',
    score,
    maxScore: 100,
    issues: sortIssues(issues),
    mode,
  };
}

// ─── Summary Scorer ─────────────────────────────────────────

/**
 * Score the professional summary from metadata.
 *
 *   Presence (20 pts): summary exists and non-empty
 *   Length (30 pts): 50-80 words = full, <30 or >100 = half, 0 = none
 *   Content quality (30 pts): role-related keywords (+10), years/experience ref (+10), specific strengths (+10)
 *   Language (20 pts): no filler words (+10), no buzzwords (+10)
 */
export function scoreSummary(
  metadata: ResumeMetadata,
  jdAnalysis?: JDAnalysis | null
): SectionScore {
  const mode = jdAnalysis ? 'jd-specific' : 'general';
  const summary = metadata.summary?.trim() ?? '';
  const issues: SectionIssue[] = [];

  if (!summary) {
    return {
      sectionId: 'summary',
      sectionType: 'summary',
      score: 0,
      maxScore: 100,
      issues: [{
        severity: 'critical',
        category: 'Presence',
        message: 'Missing professional summary',
        suggestion: 'Add a 2-3 line professional summary with your role, years of experience, and key strengths.',
      }],
      mode,
    };
  }

  // ─── Presence (20 pts) ───
  const presence = 20;

  // ─── Length (30 pts) ───
  const words = wordCount(summary);
  let length = 0;
  if (words >= 50 && words <= 80) {
    length = 30;
  } else if (words >= 30 && words <= 100) {
    length = 20;
  } else {
    length = 15;
    if (words < 30) {
      issues.push({
        severity: 'info',
        category: 'Length',
        message: `Summary too short (${words} words)`,
        suggestion: `Expand to 50-80 words. Add your role identity, years of experience, and 2-3 key strengths.`,
      });
    } else {
      issues.push({
        severity: 'info',
        category: 'Length',
        message: `Summary too long (${words} words)`,
        suggestion: `Shorten to 50-80 words. Focus on role, experience, and top strengths.`,
      });
    }
  }

  // ─── Content Quality (30 pts) ───
  let contentQuality = 0;

  // Role-related keywords
  const roleKeywords = /engineer|developer|architect|manager|lead|director|designer|analyst|scientist/i;
  if (roleKeywords.test(summary)) contentQuality += 10;

  // Years/experience reference
  const experienceRef = /\d+\s*(years?|yrs?)\b|\bexperience\b/i;
  if (experienceRef.test(summary)) contentQuality += 10;

  // Specific strengths (technical terms, named technologies)
  const techTerms = /python|javascript|typescript|react|node|aws|gcp|azure|kubernetes|docker|sql|api|cloud|data|system|platform|infrastructure/i;
  if (techTerms.test(summary)) contentQuality += 10;

  // ─── Language (20 pts) ───
  let languageScore = 0;

  const fillers = findFillerWords(summary);
  if (fillers.length === 0) {
    languageScore += 10;
  } else {
    issues.push({
      severity: 'info',
      category: 'Language',
      message: `Summary contains filler words: ${fillers.join(', ')}`,
      suggestion: `Remove '${fillers.join("', '")}' and replace with specific details.`,
    });
  }

  const buzzes = findBuzzwords(summary);
  if (buzzes.length === 0) {
    languageScore += 10;
  } else {
    issues.push({
      severity: 'info',
      category: 'Language',
      message: `Summary contains buzzwords: ${buzzes.join(', ')}`,
      suggestion: `Remove '${buzzes.join("', '")}' and show results through specific examples.`,
    });
  }

  const rawScore = presence + length + contentQuality + languageScore;
  const score = clamp(rawScore);

  return {
    sectionId: 'summary',
    sectionType: 'summary',
    score,
    maxScore: 100,
    issues: sortIssues(issues),
    mode,
  };
}

// ─── Generic Section Scorer ─────────────────────────────────

/**
 * Score a generic section (projects, certifications, awards, etc.).
 *
 *   Entry presence (40 pts): has entries
 *   Content (30 pts): entries have bullets or skills
 *   Structure quality (30 pts): titles, organizations
 */
export function scoreGenericSection(section: ResumeSection): SectionScore {
  const entries = getVisibleEntries(section);
  const issues: SectionIssue[] = [];

  if (entries.length === 0) {
    return {
      sectionId: section.id,
      sectionType: section.type,
      score: 0,
      maxScore: 100,
      issues: [{
        severity: 'critical',
        category: 'Structure',
        message: 'Section is empty',
        suggestion: `Add at least one entry to the ${section.title} section.`,
      }],
      mode: 'general',
    };
  }

  // Entry presence (40 pts)
  const entryPresence = 40;

  // Content (30 pts)
  let content = 0;
  let hasContent = false;
  for (const entry of entries) {
    const bullets = getVisibleBullets(entry);
    if (bullets.length > 0 || entry.skills.length > 0) {
      hasContent = true;
    }
  }
  if (hasContent) content = 30;

  // Structure quality (30 pts)
  let structure = 0;
  let allHaveTitles = true;
  for (const entry of entries) {
    if (!entry.title?.trim()) allHaveTitles = false;
  }
  if (allHaveTitles) structure += 15;

  let anyHaveOrg = false;
  for (const entry of entries) {
    if (entry.organization?.trim()) anyHaveOrg = true;
  }
  if (anyHaveOrg) structure += 15;

  const rawScore = entryPresence + content + structure;
  const score = clamp(rawScore);

  return {
    sectionId: section.id,
    sectionType: section.type,
    score,
    maxScore: 100,
    issues: sortIssues(issues),
    mode: 'general',
  };
}

// ─── Main Integration Function ──────────────────────────────

/**
 * Score all visible sections of a resume plus the metadata summary.
 *
 * Returns one SectionScore per visible section, plus a summary score.
 * Mode is 'general' when no JDAnalysis provided, 'jd-specific' when present.
 */
export function scoreSections(
  resume: ResumeDocument,
  jdAnalysis?: JDAnalysis | null
): SectionScore[] {
  const results: SectionScore[] = [];

  // Score each visible section
  for (const section of resume.sections) {
    if (!section.visible) continue;

    switch (section.type) {
      case 'experience':
        results.push(scoreExperienceSection(section, jdAnalysis));
        break;
      case 'skills':
        results.push(scoreSkillsSection(section, jdAnalysis));
        break;
      case 'education':
        results.push(scoreEducationSection(section, jdAnalysis));
        break;
      default:
        results.push(scoreGenericSection(section));
        break;
    }
  }

  // Always include summary score
  results.push(scoreSummary(resume.metadata, jdAnalysis));

  return results;
}
