/**
 * Client-side ATS heuristic scoring engine.
 *
 * Runs entirely on the ResumeDocument data model without API calls.
 * Produces a 0-100 score with categorized issues at three severity levels.
 *
 * Score formula: starts at 100, deductions per issue:
 *   critical: -15, warning: -5, info: -1
 * Floor at 0.
 */

import type { ResumeDocument, ResumeSection, ResumeEntry, ResumeBullet } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';
import type { ATSIssue, ATSHeuristicResult } from './analysis-types';

// ─── Constants ──────────────────────────────────────────────

/** Score deductions by severity level */
const DEDUCTIONS = {
  critical: 15,
  warning: 5,
  info: 1,
} as const;

/** Banned/weak verb starts (lowercase). A bullet starting with any of these is flagged. */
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

/** Filler words to detect in bullet text (lowercase) */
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

/** Banned buzzwords to detect in bullet text (lowercase) */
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

/** ATS-safe section title patterns (lowercase). Titles matching these are considered standard. */
const ATS_SAFE_TITLES: Set<string> = new Set([
  'experience',
  'work experience',
  'education',
  'skills',
  'technical skills',
  'projects',
  'certifications',
  'summary',
  'professional summary',
  'awards',
  'volunteer',
  'publications',
  'custom',
]);

/** Tech keywords that indicate a tech role (for ATS-I02 GitHub check) */
const TECH_KEYWORDS: string[] = [
  'typescript', 'javascript', 'python', 'java', 'go', 'rust', 'c++',
  'react', 'angular', 'vue', 'node', 'django', 'spring',
  'aws', 'gcp', 'azure', 'kubernetes', 'docker',
  'sql', 'postgresql', 'mongodb', 'redis',
  'git', 'ci/cd', 'devops', 'machine learning', 'ai',
  'software', 'engineer', 'developer', 'programming', 'coding',
];

/** Experience level keywords that indicate "senior" */
const SENIOR_LEVELS: string[] = [
  'senior', 'lead', 'principal', 'staff', 'director', 'manager', 'head', 'vp',
];

// ─── Types ──────────────────────────────────────────────────

/** A bullet with its parent section and entry IDs for issue attribution */
interface BulletContext {
  bullet: ResumeBullet;
  sectionId: string;
  entryId: string;
}

// ─── Helpers ────────────────────────────────────────────────

/** Get visible sections from a resume */
function getVisibleSections(resume: ResumeDocument): ResumeSection[] {
  return resume.sections.filter((s) => s.visible);
}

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

/** Check if a role is a tech role based on skills section keywords */
function isTechRole(sections: ResumeSection[]): boolean {
  for (const section of sections) {
    if (!section.visible || section.type !== 'skills') continue;
    for (const entry of getVisibleEntries(section)) {
      const skillsText = entry.skills.join(' ').toLowerCase();
      if (TECH_KEYWORDS.some((kw) => skillsText.includes(kw))) {
        return true;
      }
    }
  }
  return false;
}

/** Check if a JD experience level is senior */
function isSeniorLevel(level: string): boolean {
  const lower = level.toLowerCase();
  return SENIOR_LEVELS.some((s) => lower.includes(s));
}

/** Get the first word of a string (lowercased) */
function firstWord(text: string): string {
  return text.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
}

/** Collect all visible bullets with their parent section/entry context */
function getAllVisibleBullets(sections: ResumeSection[]): BulletContext[] {
  const results: BulletContext[] = [];
  for (const section of sections) {
    if (!section.visible) continue;
    for (const entry of getVisibleEntries(section)) {
      for (const bullet of getVisibleBullets(entry)) {
        results.push({ bullet, sectionId: section.id, entryId: entry.id });
      }
    }
  }
  return results;
}

// ─── Check Functions ────────────────────────────────────────
// Each returns ATSIssue[] (empty if no issues found)

/** ATS-C01: Missing contact information (email or name) */
function checkC01(resume: ResumeDocument): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const { firstName, lastName, email } = resume.metadata;
  const missingName = !firstName?.trim() && !lastName?.trim();
  const missingEmail = !email?.trim();

  if (missingName || missingEmail) {
    const missing: string[] = [];
    if (missingName) missing.push('name');
    if (missingEmail) missing.push('email');
    issues.push({
      id: 'ATS-C01',
      severity: 'critical',
      message: 'Missing contact information',
      detail: `Missing: ${missing.join(', ')}. ATS parsers require a name and email to create a candidate profile.`,
    });
  }
  return issues;
}

/** ATS-C02: No experience section found */
function checkC02(visibleSections: ResumeSection[]): ATSIssue[] {
  const hasExperience = visibleSections.some((s) => s.type === 'experience');
  if (!hasExperience) {
    return [{
      id: 'ATS-C02',
      severity: 'critical',
      message: 'No experience section found',
      detail: 'Most ATS systems require an experience section to properly parse work history.',
    }];
  }
  return [];
}

/** ATS-C03: No skills section found */
function checkC03(visibleSections: ResumeSection[]): ATSIssue[] {
  const hasSkills = visibleSections.some((s) => s.type === 'skills');
  if (!hasSkills) {
    return [{
      id: 'ATS-C03',
      severity: 'critical',
      message: 'No skills section found',
      detail: 'Many ATS systems specifically scan for a dedicated skills section.',
    }];
  }
  return [];
}

/** ATS-C04: Non-standard section titles */
function checkC04(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  for (const section of visibleSections) {
    const titleLower = section.title.toLowerCase().trim();
    if (!ATS_SAFE_TITLES.has(titleLower)) {
      issues.push({
        id: 'ATS-C04',
        severity: 'critical',
        message: `Non-standard section title: "${section.title}"`,
        detail: 'ATS parsers may not recognize this section. Use a standard title like "Experience", "Education", "Skills", or "Projects".',
        sectionId: section.id,
      });
    }
  }
  return issues;
}

/** ATS-W01: Missing dates on experience entries */
function checkW01(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const expSections = visibleSections.filter((s) => s.type === 'experience');
  for (const section of expSections) {
    for (const entry of getVisibleEntries(section)) {
      if (!entry.startDate?.trim() && !entry.endDate?.trim()) {
        issues.push({
          id: 'ATS-W01',
          severity: 'warning',
          message: `Missing dates on "${entry.title}"`,
          detail: 'ATS systems use dates to calculate experience duration. Include start and end dates.',
          sectionId: section.id,
          entryId: entry.id,
        });
      }
    }
  }
  return issues;
}

/** ATS-W02: Missing summary for senior roles (requires JDAnalysis) */
function checkW02(resume: ResumeDocument, jdAnalysis?: JDAnalysis | null): ATSIssue[] {
  if (!jdAnalysis) return [];
  if (!isSeniorLevel(jdAnalysis.experienceLevel)) return [];
  if (resume.metadata.summary?.trim()) return [];

  return [{
    id: 'ATS-W02',
    severity: 'warning',
    message: 'Missing professional summary for senior role',
    detail: 'Senior-level positions benefit from a 2-3 line professional summary highlighting years of experience and key achievements.',
  }];
}

/** ATS-W03: Bullet starts with weak/banned verb */
function checkW03(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const allBullets = getAllVisibleBullets(visibleSections);

  for (const { bullet, sectionId, entryId } of allBullets) {
    const textLower = bullet.text.toLowerCase().trim();
    for (const banned of BANNED_VERB_STARTS) {
      if (textLower.startsWith(banned)) {
        issues.push({
          id: 'ATS-W03',
          severity: 'warning',
          message: `Weak verb start: "${banned}"`,
          detail: `Replace "${banned}" with a strong action verb like "Designed", "Built", "Led", etc.`,
          sectionId,
          entryId,
          bulletId: bullet.id,
        });
        break; // Only flag once per bullet
      }
    }
  }
  return issues;
}

/** ATS-W04: Bullet too long (>180 chars) */
function checkW04(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const allBullets = getAllVisibleBullets(visibleSections);

  for (const { bullet, sectionId, entryId } of allBullets) {
    if (bullet.text.length > 180) {
      issues.push({
        id: 'ATS-W04',
        severity: 'warning',
        message: `Bullet too long (${bullet.text.length} chars)`,
        detail: 'Bullets should be under 180 characters. Consider splitting into two bullets or cutting unnecessary words.',
        sectionId,
        entryId,
        bulletId: bullet.id,
      });
    }
  }
  return issues;
}

/** ATS-W05: Bullet too short (<40 chars) */
function checkW05(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const allBullets = getAllVisibleBullets(visibleSections);

  for (const { bullet, sectionId, entryId } of allBullets) {
    if (bullet.text.length < 40) {
      issues.push({
        id: 'ATS-W05',
        severity: 'warning',
        message: `Bullet too short (${bullet.text.length} chars)`,
        detail: 'Bullets under 40 characters likely lack substance. Add context, metrics, or impact.',
        sectionId,
        entryId,
        bulletId: bullet.id,
      });
    }
  }
  return issues;
}

/** ATS-W06: Too many bullets per entry (>8) */
function checkW06(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  for (const section of visibleSections) {
    for (const entry of getVisibleEntries(section)) {
      const visibleBullets = getVisibleBullets(entry);
      if (visibleBullets.length > 8) {
        issues.push({
          id: 'ATS-W06',
          severity: 'warning',
          message: `Too many bullets (${visibleBullets.length}) in "${entry.title}"`,
          detail: 'More than 8 bullets per entry makes it hard to scan. Keep 3-5 for recent roles, 2-3 for older ones.',
          sectionId: section.id,
          entryId: entry.id,
        });
      }
    }
  }
  return issues;
}

/** ATS-W07: Too few bullets per experience entry (<2) */
function checkW07(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const expSections = visibleSections.filter((s) => s.type === 'experience');
  for (const section of expSections) {
    for (const entry of getVisibleEntries(section)) {
      const visibleBullets = getVisibleBullets(entry);
      if (visibleBullets.length < 2) {
        issues.push({
          id: 'ATS-W07',
          severity: 'warning',
          message: `Too few bullets (${visibleBullets.length}) in "${entry.title}"`,
          detail: 'Experience entries should have at least 2 bullets to demonstrate impact.',
          sectionId: section.id,
          entryId: entry.id,
        });
      }
    }
  }
  return issues;
}

/** ATS-W08: Repeated action verb across resume (same first word used >2x) */
function checkW08(visibleSections: ResumeSection[]): ATSIssue[] {
  const allBullets = getAllVisibleBullets(visibleSections);
  const verbCounts = new Map<string, number>();

  for (const { bullet } of allBullets) {
    const word = firstWord(bullet.text);
    if (word) {
      verbCounts.set(word, (verbCounts.get(word) ?? 0) + 1);
    }
  }

  const repeated = Array.from(verbCounts.entries())
    .filter(([, count]) => count > 2)
    .map(([verb]) => verb);

  if (repeated.length > 0) {
    return [{
      id: 'ATS-W08',
      severity: 'warning',
      message: `Repeated action verb${repeated.length > 1 ? 's' : ''}: ${repeated.map((v) => `"${v}"`).join(', ')}`,
      detail: 'Using the same verb more than twice makes your resume feel repetitive. Vary your action verbs.',
    }];
  }
  return [];
}

/** ATS-W09: Skills listed but not used in any bullet */
function checkW09(visibleSections: ResumeSection[]): ATSIssue[] {
  // Collect all skills from skills sections
  const skillsSections = visibleSections.filter((s) => s.type === 'skills');
  const allSkills: string[] = [];
  for (const section of skillsSections) {
    for (const entry of getVisibleEntries(section)) {
      allSkills.push(...entry.skills);
    }
  }

  if (allSkills.length === 0) return [];

  // Collect all bullet text (from non-skills sections)
  const bulletText = visibleSections
    .filter((s) => s.type !== 'skills')
    .flatMap((s) => getVisibleEntries(s))
    .flatMap((e) => getVisibleBullets(e))
    .map((b) => b.text.toLowerCase())
    .join(' ');

  const unusedSkills = allSkills.filter(
    (skill) => !bulletText.includes(skill.toLowerCase())
  );

  if (unusedSkills.length > 0) {
    return [{
      id: 'ATS-W09',
      severity: 'warning',
      message: `Skills not mentioned in experience: ${unusedSkills.join(', ')}`,
      detail: 'Skills that appear only in a skills section carry less weight. Use them in context within experience bullets.',
    }];
  }
  return [];
}

/** ATS-W10: No quantification in any bullet (no digits or % across all bullets) */
function checkW10(visibleSections: ResumeSection[]): ATSIssue[] {
  const allBullets = getAllVisibleBullets(visibleSections);
  if (allBullets.length === 0) return [];

  const anyQuantified = allBullets.some(({ bullet }) =>
    hasQuantification(bullet.text)
  );

  if (!anyQuantified) {
    return [{
      id: 'ATS-W10',
      severity: 'warning',
      message: 'No quantification found in any bullet',
      detail: 'Quantified bullets are up to 40% more likely to lead to interviews. Add numbers, percentages, or dollar amounts.',
    }];
  }
  return [];
}

/** ATS-I01: No LinkedIn URL */
function checkI01(resume: ResumeDocument): ATSIssue[] {
  if (!resume.metadata.linkedin?.trim()) {
    return [{
      id: 'ATS-I01',
      severity: 'info',
      message: 'No LinkedIn URL',
      detail: 'Adding a LinkedIn URL helps recruiters verify your background and network.',
    }];
  }
  return [];
}

/** ATS-I02: No GitHub URL for tech roles */
function checkI02(resume: ResumeDocument, visibleSections: ResumeSection[]): ATSIssue[] {
  if (resume.metadata.github?.trim()) return [];
  if (!isTechRole(visibleSections)) return [];

  return [{
    id: 'ATS-I02',
    severity: 'info',
    message: 'No GitHub URL',
    detail: 'For tech roles, a GitHub profile showcases your coding skills and open source contributions.',
  }];
}

/** ATS-I03: Individual bullet lacks quantification */
function checkI03(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const allBullets = getAllVisibleBullets(visibleSections);

  for (const { bullet, sectionId, entryId } of allBullets) {
    if (!hasQuantification(bullet.text)) {
      issues.push({
        id: 'ATS-I03',
        severity: 'info',
        message: 'Bullet lacks quantification',
        detail: 'Add numbers, percentages, or dollar amounts to strengthen this bullet.',
        sectionId,
        entryId,
        bulletId: bullet.id,
      });
    }
  }
  return issues;
}

/** ATS-I04: Contains filler words */
function checkI04(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const allBullets = getAllVisibleBullets(visibleSections);

  for (const { bullet, sectionId, entryId } of allBullets) {
    const textLower = bullet.text.toLowerCase();
    const found = FILLER_WORDS.filter((fw) => textLower.includes(fw));
    if (found.length > 0) {
      issues.push({
        id: 'ATS-I04',
        severity: 'info',
        message: `Contains filler word${found.length > 1 ? 's' : ''}: ${found.join(', ')}`,
        detail: 'Filler words waste space. Replace with specific numbers or remove entirely.',
        sectionId,
        entryId,
        bulletId: bullet.id,
      });
    }
  }
  return issues;
}

/** ATS-I05: Contains banned buzzwords */
function checkI05(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  const allBullets = getAllVisibleBullets(visibleSections);

  for (const { bullet, sectionId, entryId } of allBullets) {
    const textLower = bullet.text.toLowerCase();
    const found = BUZZWORDS.filter((bw) => textLower.includes(bw));
    if (found.length > 0) {
      issues.push({
        id: 'ATS-I05',
        severity: 'info',
        message: `Contains buzzword${found.length > 1 ? 's' : ''}: ${found.join(', ')}`,
        detail: 'Buzzwords are overused and meaningless. Show results with specific examples instead.',
        sectionId,
        entryId,
        bulletId: bullet.id,
      });
    }
  }
  return issues;
}

/** ATS-I06: Entry missing organization or location */
function checkI06(visibleSections: ResumeSection[]): ATSIssue[] {
  const issues: ATSIssue[] = [];
  // Check experience and projects sections
  const relevantSections = visibleSections.filter(
    (s) => s.type === 'experience' || s.type === 'projects'
  );

  for (const section of relevantSections) {
    for (const entry of getVisibleEntries(section)) {
      if (!entry.organization?.trim() && !entry.location?.trim()) {
        issues.push({
          id: 'ATS-I06',
          severity: 'info',
          message: `Missing organization/location for "${entry.title}"`,
          detail: 'Including organization and location helps ATS parsers and recruiters understand your background.',
          sectionId: section.id,
          entryId: entry.id,
        });
      }
    }
  }
  return issues;
}

// ─── Main Function ──────────────────────────────────────────

/**
 * Compute the ATS heuristic score for a resume.
 *
 * @param resume - The resume document to analyze
 * @param jdAnalysis - Optional JD analysis for JD-aware checks
 * @returns ATSHeuristicResult with score and categorized issues
 */
export function computeATSHeuristic(
  resume: ResumeDocument,
  jdAnalysis?: JDAnalysis | null
): ATSHeuristicResult {
  const visibleSections = getVisibleSections(resume);

  // Run all checks
  const allIssues: ATSIssue[] = [
    // Critical checks (ATS-C01 to ATS-C04)
    ...checkC01(resume),
    ...checkC02(visibleSections),
    ...checkC03(visibleSections),
    ...checkC04(visibleSections),
    // Warning checks (ATS-W01 to ATS-W10)
    ...checkW01(visibleSections),
    ...checkW02(resume, jdAnalysis),
    ...checkW03(visibleSections),
    ...checkW04(visibleSections),
    ...checkW05(visibleSections),
    ...checkW06(visibleSections),
    ...checkW07(visibleSections),
    ...checkW08(visibleSections),
    ...checkW09(visibleSections),
    ...checkW10(visibleSections),
    // Info checks (ATS-I01 to ATS-I06)
    ...checkI01(resume),
    ...checkI02(resume, visibleSections),
    ...checkI03(visibleSections),
    ...checkI04(visibleSections),
    ...checkI05(visibleSections),
    ...checkI06(visibleSections),
  ];

  // Compute score: start at 100, deduct per issue
  let score = 100;
  for (const issue of allIssues) {
    score -= DEDUCTIONS[issue.severity];
  }
  score = Math.max(0, score);

  // Group issues by sectionId
  const sectionIssues: Record<string, ATSIssue[]> = {};
  for (const issue of allIssues) {
    if (issue.sectionId) {
      if (!sectionIssues[issue.sectionId]) {
        sectionIssues[issue.sectionId] = [];
      }
      sectionIssues[issue.sectionId].push(issue);
    }
  }

  return {
    score,
    issues: allIssues,
    sectionIssues,
  };
}
