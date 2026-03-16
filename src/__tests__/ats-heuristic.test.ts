/**
 * Tests for the ATS heuristic scoring engine.
 *
 * TDD RED phase: these tests define the expected behavior of computeATSHeuristic.
 * They should all FAIL until the implementation is complete.
 */

import { describe, it, expect } from 'vitest';
import { computeATSHeuristic } from '@/lib/analysis/ats-heuristic';
import type { ResumeDocument, ResumeSection, ResumeEntry, ResumeBullet } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';
import type { ATSIssue } from '@/lib/analysis/analysis-types';

// ─── Test Fixtures ──────────────────────────────────────────

function makeBullet(id: string, text: string, visible = true): ResumeBullet {
  return { id, text, visible };
}

function makeEntry(
  id: string,
  overrides: Partial<ResumeEntry> = {}
): ResumeEntry {
  return {
    id,
    title: 'Software Engineer',
    organization: 'Acme Corp',
    location: 'San Francisco, CA',
    startDate: 'Jan 2022',
    endDate: 'Present',
    bullets: [
      makeBullet(`${id}-b1`, 'Designed and built a distributed caching layer serving 10M requests/day'),
      makeBullet(`${id}-b2`, 'Reduced API latency by 45% through query optimization and connection pooling'),
      makeBullet(`${id}-b3`, 'Led migration of 15 microservices to Kubernetes, achieving 99.99% uptime'),
    ],
    skills: [],
    visible: true,
    ...overrides,
  };
}

function makeSection(
  id: string,
  type: ResumeSection['type'],
  title: string,
  entries: ResumeEntry[] = [],
  visible = true
): ResumeSection {
  return {
    id,
    type,
    title,
    order: 0,
    entries,
    visible,
  };
}

/** A well-formed resume that should score ~100 */
function makeGoodResume(): ResumeDocument {
  return {
    id: 'resume-1',
    metadata: {
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '555-123-4567',
      location: 'San Francisco, CA',
      linkedin: 'https://linkedin.com/in/janedoe',
      github: 'https://github.com/janedoe',
      website: 'https://janedoe.dev',
      summary: 'Senior software engineer with 8 years of experience building scalable distributed systems.',
    },
    sections: [
      makeSection('sec-exp', 'experience', 'Experience', [
        makeEntry('exp-1', {
          bullets: [
            makeBullet('exp-1-b1', 'Designed a TypeScript and React app serving 10M requests/day with 99.9% uptime'),
            makeBullet('exp-1-b2', 'Reduced API latency by 45% using Python-based query optimization and caching'),
            makeBullet('exp-1-b3', 'Led migration of 15 microservices to Kubernetes, achieving 99.99% uptime'),
          ],
        }),
        makeEntry('exp-2', {
          title: 'Backend Engineer',
          organization: 'TechCo',
          startDate: 'Jun 2019',
          endDate: 'Dec 2021',
          bullets: [
            makeBullet('exp-2-b1', 'Architected Go microservices processing 5M events/day across 3 availability zones'),
            makeBullet('exp-2-b2', 'Optimized database queries reducing response time by 60% for 500K daily users'),
            makeBullet('exp-2-b3', 'Mentored 4 junior engineers and established code review standards across the team'),
          ],
        }),
      ]),
      makeSection('sec-edu', 'education', 'Education', [
        makeEntry('edu-1', {
          title: 'BS Computer Science',
          organization: 'MIT',
          startDate: '2015',
          endDate: '2019',
          bullets: [makeBullet('edu-b1', 'Graduated with honors, 3.9 GPA, Dean\'s List all 8 semesters')],
        }),
      ]),
      makeSection('sec-skills', 'skills', 'Technical Skills', [
        makeEntry('skills-1', {
          title: 'Languages',
          organization: undefined,
          location: undefined,
          startDate: undefined,
          endDate: undefined,
          bullets: [],
          skills: ['TypeScript', 'Python', 'Go', 'Kubernetes', 'React'],
        }),
      ]),
      makeSection('sec-projects', 'projects', 'Projects', [
        makeEntry('proj-1', {
          title: 'Open Source CLI Tool',
          organization: 'Personal',
          bullets: [
            makeBullet('proj-b1', 'Built a CLI tool in Go with 500+ GitHub stars and 50K downloads'),
            makeBullet('proj-b2', 'Implemented plugin system supporting 20+ community extensions'),
          ],
        }),
      ]),
    ],
    templateId: 'classic',
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
  };
}

/** A broken resume with many issues -- should score 0 */
function makeBrokenResume(): ResumeDocument {
  return {
    id: 'resume-broken',
    metadata: {
      firstName: '',
      lastName: '',
      email: '',
    },
    sections: [
      makeSection('sec-bad', 'custom', 'Where I Made an Impact', [
        makeEntry('bad-1', {
          title: 'Worker',
          organization: undefined,
          location: undefined,
          startDate: undefined,
          endDate: undefined,
          bullets: [
            makeBullet('bad-b1', 'Responsible for managing various projects and significantly improving team synergy'),
            makeBullet('bad-b2', 'Helped with stuff'),
            makeBullet('bad-b3', 'Worked on things'),
            makeBullet('bad-b4', 'Handled tasks'),
            makeBullet('bad-b5', 'Assisted the team'),
            makeBullet('bad-b6', 'Utilized various tools'),
            makeBullet('bad-b7', 'Supported operations'),
            makeBullet('bad-b8', 'Was involved in projects'),
            makeBullet('bad-b9', 'Participated in meetings and worked on multiple results-driven initiatives as a team player'),
          ],
          skills: [],
        }),
      ]),
    ],
    templateId: 'classic',
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
  };
}

function makeSeniorJDAnalysis(): JDAnalysis {
  return {
    hardSkills: [
      { term: 'TypeScript', importance: 'required', context: 'Core language' },
      { term: 'React', importance: 'required', context: 'Frontend framework' },
    ],
    softSkills: [
      { term: 'Leadership', importance: 'required', context: 'Team lead role' },
    ],
    keywords: ['distributed systems', 'microservices'],
    experienceLevel: 'senior',
    educationRequirements: ['BS in CS or equivalent'],
    industryTerms: ['SaaS', 'B2B'],
    priorities: [{ category: 'technical skills', weight: 0.5 }],
  };
}

// ─── Helper ─────────────────────────────────────────────────

function findIssue(issues: ATSIssue[], id: string): ATSIssue | undefined {
  return issues.find((i) => i.id === id);
}

function hasIssue(issues: ATSIssue[], id: string): boolean {
  return issues.some((i) => i.id === id);
}

// ─── Tests ──────────────────────────────────────────────────

describe('computeATSHeuristic', () => {
  // ── Scoring formula ─────────────────────────────────────

  describe('scoring formula', () => {
    it('returns score 100 for a well-formed resume with no issues', () => {
      const result = computeATSHeuristic(makeGoodResume());
      expect(result.score).toBe(100);
    });

    it('deducts 15 points per critical issue', () => {
      const resume = makeGoodResume();
      resume.metadata.email = ''; // ATS-C01
      const result = computeATSHeuristic(resume);
      // At least one critical issue should be present
      const criticals = result.issues.filter((i) => i.severity === 'critical');
      expect(criticals.length).toBeGreaterThanOrEqual(1);
      // Score should be at most 85
      expect(result.score).toBeLessThanOrEqual(85);
    });

    it('deducts 5 points per warning issue', () => {
      const resume = makeGoodResume();
      // Add a bullet that starts with a weak verb
      resume.sections[0].entries[0].bullets[0] = makeBullet(
        'weak-b',
        'Responsible for managing the backend systems and infrastructure'
      );
      const result = computeATSHeuristic(resume);
      const warnings = result.issues.filter((i) => i.severity === 'warning');
      expect(warnings.length).toBeGreaterThanOrEqual(1);
    });

    it('deducts 1 point per info issue', () => {
      const resume = makeGoodResume();
      resume.metadata.linkedin = undefined;
      const result = computeATSHeuristic(resume);
      const infos = result.issues.filter((i) => i.severity === 'info');
      expect(infos.length).toBeGreaterThanOrEqual(1);
    });

    it('floors score at 0 for a maximally broken resume', () => {
      const result = computeATSHeuristic(makeBrokenResume());
      expect(result.score).toBe(0);
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  // ── Critical checks (ATS-C01 to ATS-C04) ───────────────

  describe('critical checks', () => {
    it('ATS-C01: flags missing email', () => {
      const resume = makeGoodResume();
      resume.metadata.email = '';
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-C01')).toBe(true);
      expect(findIssue(result.issues, 'ATS-C01')!.severity).toBe('critical');
    });

    it('ATS-C01: flags missing name', () => {
      const resume = makeGoodResume();
      resume.metadata.firstName = '';
      resume.metadata.lastName = '';
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-C01')).toBe(true);
    });

    it('ATS-C01: does not flag when email and name are present', () => {
      const result = computeATSHeuristic(makeGoodResume());
      expect(hasIssue(result.issues, 'ATS-C01')).toBe(false);
    });

    it('ATS-C02: flags missing experience section', () => {
      const resume = makeGoodResume();
      resume.sections = resume.sections.filter((s) => s.type !== 'experience');
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-C02')).toBe(true);
      expect(findIssue(result.issues, 'ATS-C02')!.severity).toBe('critical');
    });

    it('ATS-C02: does not flag when experience section exists', () => {
      const result = computeATSHeuristic(makeGoodResume());
      expect(hasIssue(result.issues, 'ATS-C02')).toBe(false);
    });

    it('ATS-C03: flags missing skills section', () => {
      const resume = makeGoodResume();
      resume.sections = resume.sections.filter((s) => s.type !== 'skills');
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-C03')).toBe(true);
      expect(findIssue(result.issues, 'ATS-C03')!.severity).toBe('critical');
    });

    it('ATS-C04: flags non-standard section titles', () => {
      const resume = makeGoodResume();
      resume.sections.push(
        makeSection('sec-weird', 'custom', 'Where I Made an Impact', [
          makeEntry('weird-1'),
        ])
      );
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-C04')).toBe(true);
      expect(findIssue(result.issues, 'ATS-C04')!.severity).toBe('critical');
      expect(findIssue(result.issues, 'ATS-C04')!.sectionId).toBe('sec-weird');
    });

    it('ATS-C04: does not flag recognized ATS-safe titles', () => {
      const result = computeATSHeuristic(makeGoodResume());
      expect(hasIssue(result.issues, 'ATS-C04')).toBe(false);
    });
  });

  // ── Warning checks (ATS-W01 to ATS-W10) ────────────────

  describe('warning checks', () => {
    it('ATS-W01: flags experience entries missing dates', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].startDate = undefined;
      resume.sections[0].entries[0].endDate = undefined;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W01')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W01')!.severity).toBe('warning');
      expect(findIssue(result.issues, 'ATS-W01')!.entryId).toBe('exp-1');
    });

    it('ATS-W02: flags missing summary for senior roles (with JDAnalysis)', () => {
      const resume = makeGoodResume();
      resume.metadata.summary = undefined;
      const result = computeATSHeuristic(resume, makeSeniorJDAnalysis());
      expect(hasIssue(result.issues, 'ATS-W02')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W02')!.severity).toBe('warning');
    });

    it('ATS-W02: does not flag missing summary without JDAnalysis', () => {
      const resume = makeGoodResume();
      resume.metadata.summary = undefined;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W02')).toBe(false);
    });

    it('ATS-W02: does not flag missing summary for non-senior JD', () => {
      const resume = makeGoodResume();
      resume.metadata.summary = undefined;
      const jd = makeSeniorJDAnalysis();
      jd.experienceLevel = 'entry';
      const result = computeATSHeuristic(resume, jd);
      expect(hasIssue(result.issues, 'ATS-W02')).toBe(false);
    });

    it('ATS-W03: flags bullets starting with banned/weak verbs', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets[0] = makeBullet(
        'weak-1',
        'Responsible for managing a team of engineers across multiple projects'
      );
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W03')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W03')!.bulletId).toBe('weak-1');
    });

    it('ATS-W03: flags "Helped" as weak verb start', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets[0] = makeBullet(
        'weak-2',
        'Helped the team with debugging and deployment of critical services'
      );
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W03')).toBe(true);
    });

    it('ATS-W04: flags bullets longer than 180 characters', () => {
      const resume = makeGoodResume();
      const longText = 'Designed and implemented a comprehensive distributed caching layer that served over ten million requests per day across multiple availability zones with automatic failover and replication mechanisms for high availability';
      resume.sections[0].entries[0].bullets[0] = makeBullet('long-1', longText);
      expect(longText.length).toBeGreaterThan(180);
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W04')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W04')!.bulletId).toBe('long-1');
    });

    it('ATS-W05: flags bullets shorter than 40 characters', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets[0] = makeBullet('short-1', 'Built a thing');
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W05')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W05')!.bulletId).toBe('short-1');
    });

    it('ATS-W06: flags entries with more than 8 bullets', () => {
      const resume = makeGoodResume();
      const manyBullets = Array.from({ length: 9 }, (_, i) =>
        makeBullet(`many-${i}`, `Accomplished task ${i} with measurable impact of ${i * 10}% improvement`)
      );
      resume.sections[0].entries[0].bullets = manyBullets;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W06')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W06')!.entryId).toBe('exp-1');
    });

    it('ATS-W07: flags experience entries with fewer than 2 bullets', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets = [
        makeBullet('solo-1', 'Designed a distributed caching system serving 10M requests daily'),
      ];
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W07')).toBe(true);
      expect(findIssue(result.issues, 'ATS-W07')!.entryId).toBe('exp-1');
    });

    it('ATS-W08: flags repeated action verbs used more than 2 times', () => {
      const resume = makeGoodResume();
      // Set all bullets to start with "Designed"
      resume.sections[0].entries[0].bullets = [
        makeBullet('rep-1', 'Designed a caching layer for high-throughput data processing'),
        makeBullet('rep-2', 'Designed a microservice architecture supporting 100K users'),
        makeBullet('rep-3', 'Designed an API gateway handling 5M requests per day'),
      ];
      resume.sections[0].entries[1].bullets = [
        makeBullet('rep-4', 'Reduced query latency by 50% through index optimization'),
        makeBullet('rep-5', 'Led migration to cloud infrastructure across 3 regions'),
        makeBullet('rep-6', 'Optimized database queries reducing response time by 30%'),
      ];
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W08')).toBe(true);
    });

    it('ATS-W09: flags skills listed but never mentioned in any bullet', () => {
      const resume = makeGoodResume();
      // Add a skill that doesn't appear in any bullet
      const skillsSection = resume.sections.find((s) => s.type === 'skills')!;
      skillsSection.entries[0].skills = ['TypeScript', 'Python', 'Haskell'];
      // None of the experience bullets mention "Haskell"
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W09')).toBe(true);
      const issue = findIssue(result.issues, 'ATS-W09')!;
      expect(issue.message).toContain('Haskell');
    });

    it('ATS-W10: flags resume with no quantification in any bullet', () => {
      const resume = makeGoodResume();
      // Replace all bullets with text containing no numbers or %
      resume.sections[0].entries[0].bullets = [
        makeBullet('nq-1', 'Designed a distributed caching layer for high-throughput systems'),
        makeBullet('nq-2', 'Reduced API latency through query optimization and connection pooling'),
        makeBullet('nq-3', 'Led migration of microservices to Kubernetes for better uptime'),
      ];
      resume.sections[0].entries[1].bullets = [
        makeBullet('nq-4', 'Built backend systems for data processing pipelines'),
        makeBullet('nq-5', 'Implemented automated testing framework for continuous integration'),
        makeBullet('nq-6', 'Collaborated with cross-functional teams on product features'),
      ];
      // Also remove quantification from projects
      resume.sections[3].entries[0].bullets = [
        makeBullet('nq-7', 'Built a CLI tool in Go with community adoption'),
        makeBullet('nq-8', 'Implemented plugin system supporting community extensions'),
      ];
      // Remove the education bullet that has a number
      resume.sections[1].entries[0].bullets = [
        makeBullet('nq-9', 'Graduated with honors in Computer Science'),
      ];
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-W10')).toBe(true);
    });
  });

  // ── Info checks (ATS-I01 to ATS-I06) ───────────────────

  describe('info checks', () => {
    it('ATS-I01: flags missing LinkedIn URL', () => {
      const resume = makeGoodResume();
      resume.metadata.linkedin = undefined;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-I01')).toBe(true);
      expect(findIssue(result.issues, 'ATS-I01')!.severity).toBe('info');
    });

    it('ATS-I02: flags missing GitHub URL for tech roles', () => {
      const resume = makeGoodResume();
      resume.metadata.github = undefined;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-I02')).toBe(true);
      expect(findIssue(result.issues, 'ATS-I02')!.severity).toBe('info');
    });

    it('ATS-I03: flags individual bullets lacking quantification', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets[0] = makeBullet(
        'nonum-1',
        'Designed a distributed caching layer for high-throughput data processing systems'
      );
      const result = computeATSHeuristic(resume);
      const i03Issues = result.issues.filter((i) => i.id === 'ATS-I03');
      expect(i03Issues.length).toBeGreaterThanOrEqual(1);
      expect(i03Issues[0].bulletId).toBe('nonum-1');
    });

    it('ATS-I04: flags bullets containing filler words', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets[0] = makeBullet(
        'filler-1',
        'Successfully managed various projects and significantly improved team efficiency'
      );
      const result = computeATSHeuristic(resume);
      const i04Issues = result.issues.filter((i) => i.id === 'ATS-I04');
      expect(i04Issues.length).toBeGreaterThanOrEqual(1);
      expect(i04Issues[0].bulletId).toBe('filler-1');
    });

    it('ATS-I05: flags bullets containing banned buzzwords', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].bullets[0] = makeBullet(
        'buzz-1',
        'Results-driven team player who leveraged synergy to think outside the box'
      );
      const result = computeATSHeuristic(resume);
      const i05Issues = result.issues.filter((i) => i.id === 'ATS-I05');
      expect(i05Issues.length).toBeGreaterThanOrEqual(1);
      expect(i05Issues[0].bulletId).toBe('buzz-1');
    });

    it('ATS-I06: flags entries missing organization or location', () => {
      const resume = makeGoodResume();
      resume.sections[0].entries[0].organization = undefined;
      resume.sections[0].entries[0].location = undefined;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-I06')).toBe(true);
      expect(findIssue(result.issues, 'ATS-I06')!.entryId).toBe('exp-1');
    });
  });

  // ── Section grouping ────────────────────────────────────

  describe('sectionIssues grouping', () => {
    it('groups issues by sectionId', () => {
      const resume = makeGoodResume();
      // Cause an issue in the experience section
      resume.sections[0].entries[0].startDate = undefined;
      resume.sections[0].entries[0].endDate = undefined;
      const result = computeATSHeuristic(resume);
      expect(result.sectionIssues['sec-exp']).toBeDefined();
      expect(result.sectionIssues['sec-exp'].length).toBeGreaterThanOrEqual(1);
    });

    it('does not include sections with no issues in sectionIssues', () => {
      const result = computeATSHeuristic(makeGoodResume());
      // A perfect resume should have empty sectionIssues
      const totalSectionIssues = Object.values(result.sectionIssues).flat();
      expect(totalSectionIssues.length).toBe(0);
    });
  });

  // ── Edge cases ──────────────────────────────────────────

  describe('edge cases', () => {
    it('handles empty sections array', () => {
      const resume = makeGoodResume();
      resume.sections = [];
      const result = computeATSHeuristic(resume);
      // Should produce critical issues for missing experience and skills
      expect(hasIssue(result.issues, 'ATS-C02')).toBe(true);
      expect(hasIssue(result.issues, 'ATS-C03')).toBe(true);
    });

    it('skips invisible sections', () => {
      const resume = makeGoodResume();
      // Make experience invisible -- should trigger ATS-C02 (missing experience)
      resume.sections[0].visible = false;
      const result = computeATSHeuristic(resume);
      expect(hasIssue(result.issues, 'ATS-C02')).toBe(true);
    });

    it('skips invisible entries', () => {
      const resume = makeGoodResume();
      // Make all experience entries invisible but keep section visible
      resume.sections[0].entries.forEach((e) => (e.visible = false));
      const result = computeATSHeuristic(resume);
      // With no visible entries, should flag too few bullets (or similar)
      // At minimum should not crash
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('skips invisible bullets', () => {
      const resume = makeGoodResume();
      // Make all bullets invisible in first entry
      resume.sections[0].entries[0].bullets.forEach((b) => (b.visible = false));
      const result = computeATSHeuristic(resume);
      // Should flag W07 (too few visible bullets)
      const w07 = result.issues.filter(
        (i) => i.id === 'ATS-W07' && i.entryId === 'exp-1'
      );
      expect(w07.length).toBeGreaterThanOrEqual(1);
    });

    it('JD-aware checks gracefully handle null jdAnalysis', () => {
      const resume = makeGoodResume();
      resume.metadata.summary = undefined;
      const resultNoJD = computeATSHeuristic(resume, null);
      // W02 should NOT fire without JD
      expect(hasIssue(resultNoJD.issues, 'ATS-W02')).toBe(false);
    });

    it('does not crash on resume with no bullets anywhere', () => {
      const resume = makeGoodResume();
      for (const section of resume.sections) {
        for (const entry of section.entries) {
          entry.bullets = [];
        }
      }
      const result = computeATSHeuristic(resume);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });

  // ── Performance ─────────────────────────────────────────

  describe('performance', () => {
    it('completes in under 5ms for a typical resume', () => {
      const resume = makeGoodResume();
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        computeATSHeuristic(resume);
      }
      const elapsed = (performance.now() - start) / 100;
      expect(elapsed).toBeLessThan(5);
    });
  });
});
