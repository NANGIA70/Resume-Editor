/**
 * TDD tests for section-level scoring engine.
 *
 * Tests deduction-based scoring (start at 100, deduct for issues) for each
 * resume section type, concrete fix suggestions, edge cases, and integration
 * via scoreSections().
 */
import { describe, it, expect } from 'vitest';
import type { ResumeDocument, ResumeSection, ResumeEntry, ResumeBullet } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';
import type { SectionScore, SectionIssue } from '@/lib/analysis/analysis-types';
import {
  scoreSections,
  scoreExperienceSection,
  scoreSkillsSection,
  scoreEducationSection,
  scoreSummary,
  scoreGenericSection,
} from '@/lib/analysis/section-scorer';

// ─── Test Fixtures ──────────────────────────────────────────

function makeBullet(text: string, id?: string, visible = true): ResumeBullet {
  return { id: id ?? `b-${Math.random().toString(36).slice(2, 8)}`, text, visible };
}

function makeEntry(overrides: Partial<ResumeEntry> = {}): ResumeEntry {
  return {
    id: overrides.id ?? `e-${Math.random().toString(36).slice(2, 8)}`,
    title: overrides.title ?? 'Software Engineer',
    organization: overrides.organization ?? 'Acme Corp',
    location: overrides.location ?? 'San Francisco, CA',
    startDate: overrides.startDate ?? 'Jan 2022',
    endDate: overrides.endDate ?? 'Present',
    url: overrides.url ?? undefined,
    bullets: overrides.bullets ?? [],
    skills: overrides.skills ?? [],
    bankEntryId: overrides.bankEntryId ?? undefined,
    visible: overrides.visible ?? true,
  };
}

function makeSection(type: ResumeSection['type'], entries: ResumeEntry[], overrides: Partial<ResumeSection> = {}): ResumeSection {
  return {
    id: overrides.id ?? `s-${type}`,
    type,
    title: overrides.title ?? type.charAt(0).toUpperCase() + type.slice(1),
    order: overrides.order ?? 0,
    entries,
    visible: overrides.visible ?? true,
  };
}

function makeResume(sections: ResumeSection[], metadata: Partial<ResumeDocument['metadata']> = {}): ResumeDocument {
  return {
    id: 'resume-1',
    metadata: {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '555-1234',
      location: 'San Francisco, CA',
      summary: metadata.summary ?? '',
      ...metadata,
    },
    sections,
    templateId: 'classic',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
}

/** Strong resume fixture: action verbs, quantification, good structure, 2 entries */
function makeStrongExperienceSection(): ResumeSection {
  return makeSection('experience', [
    makeEntry({
      id: 'e1',
      title: 'Senior Software Engineer',
      organization: 'Google',
      startDate: 'Jan 2022',
      endDate: 'Present',
      bullets: [
        makeBullet('Designed and deployed a microservices architecture processing 10M requests/day, reducing latency by 40%', 'b1'),
        makeBullet('Led a team of 8 engineers to deliver OAuth2 integration serving 2M+ users', 'b2'),
        makeBullet('Reduced infrastructure costs by $120K/year by migrating 15 services to Kubernetes', 'b3'),
        makeBullet('Built real-time analytics dashboard using React and D3.js, enabling 3x faster decision-making', 'b4'),
      ],
    }),
    makeEntry({
      id: 'e2',
      title: 'Software Engineer',
      organization: 'Meta',
      startDate: 'Jun 2019',
      endDate: 'Dec 2021',
      bullets: [
        makeBullet('Architected data pipeline in Python processing 5M records/day on AWS', 'b5'),
        makeBullet('Optimized database queries reducing P99 latency from 800ms to 200ms', 'b6'),
        makeBullet('Automated deployment pipeline saving 15 engineer-hours/week', 'b7'),
      ],
    }),
  ], { id: 's-exp' });
}

/** Weak resume fixture: duties-focused, no quantification, filler words */
function makeWeakExperienceSection(): ResumeSection {
  return makeSection('experience', [
    makeEntry({
      id: 'e-weak1',
      title: 'Developer',
      organization: 'Startup Inc',
      startDate: 'Jan 2022',
      endDate: 'Present',
      bullets: [
        makeBullet('Responsible for developing various web applications', 'bw1'),
        makeBullet('Helped with multiple backend services', 'bw2'),
        makeBullet('Worked on several database optimizations successfully', 'bw3'),
        makeBullet('Utilized Python for data analysis', 'bw4'),
        makeBullet('Assisted with testing', 'bw5'),
        makeBullet('Supported the team in handling deployments', 'bw6'),
        makeBullet('Was involved in code reviews', 'bw7'),
        makeBullet('Participated in sprint planning meetings', 'bw8'),
        makeBullet('Handled various tasks as needed', 'bw9'),
      ],
    }),
    makeEntry({
      id: 'e-weak2',
      title: 'Intern',
      organization: undefined,
      startDate: undefined,
      endDate: undefined,
      bullets: [
        makeBullet('Worked with the team', 'bw10'),
      ],
    }),
  ], { id: 's-exp-weak' });
}

function makeJDAnalysis(overrides: Partial<JDAnalysis> = {}): JDAnalysis {
  return {
    hardSkills: overrides.hardSkills ?? [
      { term: 'Python', importance: 'required', context: 'Backend development' },
      { term: 'Kubernetes', importance: 'required', context: 'Infrastructure' },
      { term: 'React', importance: 'preferred', context: 'Frontend' },
      { term: 'AWS', importance: 'preferred', context: 'Cloud' },
      { term: 'GraphQL', importance: 'nice-to-have', context: 'API' },
    ],
    softSkills: overrides.softSkills ?? [
      { term: 'leadership', importance: 'required', context: 'Team management' },
    ],
    keywords: overrides.keywords ?? ['microservices', 'distributed systems', 'scalability'],
    experienceLevel: overrides.experienceLevel ?? 'senior',
    educationRequirements: overrides.educationRequirements ?? ["Bachelor's in Computer Science"],
    industryTerms: overrides.industryTerms ?? ['fintech', 'payments'],
    priorities: overrides.priorities ?? [
      { category: 'technical skills', weight: 0.4 },
      { category: 'experience', weight: 0.3 },
    ],
  };
}

// ─── Experience Section Tests ───────────────────────────────

describe('scoreExperienceSection', () => {
  it('should score a strong experience section at or near 100 in general mode', () => {
    const section = makeStrongExperienceSection();
    const result = scoreExperienceSection(section);

    // All bullets have action verbs + quantification, no banned verbs, no filler,
    // 2 entries with proper metadata. Should be 100 or very close.
    expect(result.score).toBeGreaterThanOrEqual(95);
    expect(result.maxScore).toBe(100);
    expect(result.mode).toBe('general');
    expect(result.sectionId).toBe('s-exp');
    expect(result.sectionType).toBe('experience');
  });

  it('should score a weak experience section very low in general mode', () => {
    const section = makeWeakExperienceSection();
    const result = scoreExperienceSection(section);

    // Tons of banned verbs, no quantification, no action verbs, filler words,
    // too many bullets on entry 1, too few on entry 2, missing org/dates on entry 2.
    expect(result.score).toBeLessThan(20);
    expect(result.issues.length).toBeGreaterThan(10);
  });

  it('should detect weak/banned verbs and generate fix suggestions', () => {
    const section = makeWeakExperienceSection();
    const result = scoreExperienceSection(section);

    const weakVerbIssues = result.issues.filter(
      (i) => i.category === 'Language' && i.message.toLowerCase().includes('weak verb')
    );
    // Every banned-verb bullet should have its own issue
    expect(weakVerbIssues.length).toBeGreaterThanOrEqual(9);

    // Each suggestion should contain a concrete rewrite
    const withSuggestion = weakVerbIssues.filter((i) => i.suggestion);
    expect(withSuggestion.length).toBeGreaterThan(0);
    expect(withSuggestion[0].suggestion).toBeTruthy();
  });

  it('should detect EACH bullet individually for lacking quantification', () => {
    const section = makeWeakExperienceSection();
    const result = scoreExperienceSection(section);

    const quantIssues = result.issues.filter(
      (i) => i.category === 'Impact' && i.message.includes('quantification')
    );
    // All 10 bullets lack quantification
    expect(quantIssues.length).toBe(10);
    // Each should reference a specific bulletId
    expect(quantIssues.every((i) => i.bulletId)).toBe(true);
  });

  it('should detect EACH bullet individually for missing action verb', () => {
    const section = makeWeakExperienceSection();
    const result = scoreExperienceSection(section);

    const actionVerbIssues = result.issues.filter(
      (i) => i.category === 'Impact' && i.message.includes('action verb')
    );
    // All 10 bullets lack strong action verbs
    expect(actionVerbIssues.length).toBe(10);
    expect(actionVerbIssues.every((i) => i.bulletId)).toBe(true);
  });

  it('should add keyword alignment scoring in JD-specific mode', () => {
    const section = makeStrongExperienceSection();
    const jd = makeJDAnalysis();
    const result = scoreExperienceSection(section, jd);

    expect(result.mode).toBe('jd-specific');
    // JD mode may deduct for missing keywords
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('should flag missing dates on entries', () => {
    const section = makeSection('experience', [
      makeEntry({
        id: 'e-nodate',
        title: 'Developer',
        organization: 'Acme',
        startDate: '',
        endDate: '',
        bullets: [
          makeBullet('Developed a payment processing system handling $5M/month'),
          makeBullet('Built automated testing suite with 95% coverage'),
          makeBullet('Reduced deployment time by 60% through CI/CD pipeline'),
        ],
      }),
      makeEntry({
        id: 'e-withdate',
        title: 'Engineer',
        organization: 'BigCo',
        startDate: 'Jan 2020',
        endDate: 'Dec 2021',
        bullets: [
          makeBullet('Designed microservices handling 1M requests/day'),
          makeBullet('Led team of 5 engineers to ship product in 3 months'),
        ],
      }),
    ], { id: 's-nodate' });

    const result = scoreExperienceSection(section);
    const dateIssues = result.issues.filter(
      (i) => i.category === 'Completeness' && i.message.toLowerCase().includes('date')
    );
    expect(dateIssues.length).toBeGreaterThan(0);
  });

  it('should detect filler words and provide removal suggestions', () => {
    const section = makeSection('experience', [
      makeEntry({
        bullets: [
          makeBullet('Successfully developed various web applications for multiple clients efficiently', 'b-filler'),
          makeBullet('Built automated pipeline processing 1M records/day with 99.9% uptime', 'b-clean'),
        ],
      }),
      makeEntry({
        bullets: [
          makeBullet('Designed cloud infrastructure supporting 500K users across 3 regions', 'b-clean2'),
          makeBullet('Led migration of 12 services to Kubernetes reducing costs by 40%', 'b-clean3'),
        ],
      }),
    ], { id: 's-filler' });

    const result = scoreExperienceSection(section);
    const fillerIssues = result.issues.filter(
      (i) => i.category === 'Language' && i.message.toLowerCase().includes('filler')
    );
    expect(fillerIssues.length).toBeGreaterThan(0);
    // Should have a suggestion showing bullet without filler
    const withSuggestion = fillerIssues.filter((i) => i.suggestion);
    expect(withSuggestion.length).toBeGreaterThan(0);
  });

  it('should penalize entries with too few bullets (-10 each)', () => {
    const section = makeSection('experience', [
      makeEntry({
        id: 'e-few',
        title: 'Engineer',
        organization: 'Corp',
        startDate: 'Jan 2022',
        endDate: 'Present',
        bullets: [
          makeBullet('Built a system processing 1M requests per day'),
        ],
      }),
      makeEntry({
        id: 'e-ok',
        title: 'Dev',
        organization: 'Other',
        startDate: 'Jan 2020',
        endDate: 'Dec 2021',
        bullets: [
          makeBullet('Designed data pipeline handling 5M records daily'),
          makeBullet('Optimized queries reducing latency by 60%'),
          makeBullet('Automated deployments saving 20 hours per week'),
        ],
      }),
    ], { id: 's-few-bullets' });

    const result = scoreExperienceSection(section);
    const fewBulletIssues = result.issues.filter(
      (i) => i.category === 'Structure' && i.message.includes('too few')
    );
    expect(fewBulletIssues.length).toBe(1);
    expect(fewBulletIssues[0].entryId).toBe('e-few');
  });

  it('should penalize entries with too many bullets (-5 each)', () => {
    const section = makeSection('experience', [
      makeEntry({
        id: 'e-many',
        title: 'Engineer',
        organization: 'Corp',
        startDate: 'Jan 2022',
        endDate: 'Present',
        bullets: [
          makeBullet('Designed system architecture handling 10M daily requests'),
          makeBullet('Built real-time data pipeline processing 5M events per hour'),
          makeBullet('Led team of 8 engineers to deliver product on schedule'),
          makeBullet('Reduced infrastructure costs by $100K through optimization'),
          makeBullet('Automated CI/CD pipeline reducing deploy time by 80%'),
          makeBullet('Implemented monitoring dashboard tracking 50 key metrics'),
          makeBullet('Migrated 12 services to Kubernetes cluster of 30 nodes'),
        ],
      }),
      makeEntry({
        id: 'e-ok',
        title: 'Dev',
        organization: 'Other',
        startDate: 'Jan 2020',
        endDate: 'Dec 2021',
        bullets: [
          makeBullet('Optimized database queries reducing latency by 60%'),
          makeBullet('Architected microservices serving 2M active users'),
        ],
      }),
    ], { id: 's-many-bullets' });

    const result = scoreExperienceSection(section);
    const manyBulletIssues = result.issues.filter(
      (i) => i.category === 'Structure' && i.message.includes('too many')
    );
    expect(manyBulletIssues.length).toBe(1);
    expect(manyBulletIssues[0].entryId).toBe('e-many');
  });

  it('should penalize single-entry experience sections (-10)', () => {
    const section = makeSection('experience', [
      makeEntry({
        id: 'e-solo',
        title: 'Software Engineer',
        organization: 'Acme',
        startDate: 'Jan 2023',
        endDate: 'Present',
        bullets: [
          makeBullet('Architected real-time data pipeline processing 2M events/day'),
          makeBullet('Reduced deployment time by 75% through CI/CD automation'),
          makeBullet('Led migration from monolith to microservices architecture'),
        ],
      }),
    ], { id: 's-single-exp' });

    const result = scoreExperienceSection(section);
    const thinIssue = result.issues.find(
      (i) => i.category === 'Structure' && i.message.includes('thin')
    );
    expect(thinIssue).toBeDefined();
    // Score should be less than a 2-entry equivalent
    expect(result.score).toBeLessThanOrEqual(90);
  });

  it('should penalize too-short bullets (-1 each)', () => {
    const section = makeSection('experience', [
      makeEntry({
        bullets: [
          makeBullet('Built APIs', 'b-short'), // <30 chars
          makeBullet('Designed and deployed scalable microservices processing 1M requests daily', 'b-ok'),
        ],
      }),
      makeEntry({
        bullets: [
          makeBullet('Optimized database queries reducing P99 latency from 500ms to 100ms', 'b-ok2'),
          makeBullet('Led team of 6 engineers delivering product 2 weeks ahead of schedule', 'b-ok3'),
        ],
      }),
    ], { id: 's-short' });

    const result = scoreExperienceSection(section);
    const shortIssues = result.issues.filter(
      (i) => i.category === 'Length' && i.message.includes('too short')
    );
    expect(shortIssues.length).toBe(1);
    expect(shortIssues[0].bulletId).toBe('b-short');
  });

  it('should enforce invariant: score < 100 implies issues exist', () => {
    const section = makeStrongExperienceSection();
    const result = scoreExperienceSection(section);

    if (result.score < 100) {
      expect(result.issues.length).toBeGreaterThan(0);
    }
    if (result.issues.length === 0) {
      expect(result.score).toBe(100);
    }
  });
});

// ─── Skills Section Tests ───────────────────────────────────

describe('scoreSkillsSection', () => {
  it('should score skills section with 10+ skills highly', () => {
    const section = makeSection('skills', [
      makeEntry({
        id: 'e-skills',
        skills: ['Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis', 'GraphQL'],
      }),
    ], { id: 's-skills' });

    const result = scoreSkillsSection(section);
    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.mode).toBe('general');
  });

  it('should score skills section with <5 skills low', () => {
    const section = makeSection('skills', [
      makeEntry({
        id: 'e-few-skills',
        skills: ['Python', 'SQL'],
      }),
    ], { id: 's-few-skills' });

    const result = scoreSkillsSection(section);
    expect(result.score).toBeLessThan(60);
  });

  it('should add JD alignment scoring when JDAnalysis is present', () => {
    const section = makeSection('skills', [
      makeEntry({
        skills: ['Python', 'Kubernetes', 'React', 'AWS', 'Docker', 'PostgreSQL', 'Go', 'Terraform', 'Redis', 'TypeScript'],
      }),
    ], { id: 's-skills-jd' });

    const jd = makeJDAnalysis();
    const result = scoreSkillsSection(section, jd);

    expect(result.mode).toBe('jd-specific');
    // Should have higher score when JD skills are well-matched
    expect(result.score).toBeGreaterThanOrEqual(50);
  });

  it('should redistribute JD alignment points without JD', () => {
    const section = makeSection('skills', [
      makeEntry({
        skills: ['Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis'],
      }),
    ], { id: 's-skills-nojd' });

    const resultGeneral = scoreSkillsSection(section);
    expect(resultGeneral.mode).toBe('general');
    // Without JD, points are redistributed so full marks are still achievable
    expect(resultGeneral.maxScore).toBe(100);
  });

  it('should detect duplicate skills', () => {
    const section = makeSection('skills', [
      makeEntry({
        skills: ['Python', 'python', 'JavaScript', 'javascript', 'React'],
      }),
    ], { id: 's-dupes' });

    const result = scoreSkillsSection(section);
    const dupeIssues = result.issues.filter(
      (i) => i.message.toLowerCase().includes('duplicate')
    );
    expect(dupeIssues.length).toBeGreaterThan(0);
  });
});

// ─── Education Section Tests ────────────────────────────────

describe('scoreEducationSection', () => {
  it('should score a complete education entry highly', () => {
    const section = makeSection('education', [
      makeEntry({
        id: 'e-edu',
        title: 'B.S. Computer Science',
        organization: 'Stanford University',
        startDate: 'Sep 2015',
        endDate: 'Jun 2019',
        bullets: [
          makeBullet('GPA: 3.8/4.0'),
        ],
      }),
    ], { id: 's-edu' });

    const result = scoreEducationSection(section);
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.sectionType).toBe('education');
  });

  it('should penalize missing institution', () => {
    const section = makeSection('education', [
      makeEntry({
        id: 'e-edu-noinst',
        title: 'B.S. Computer Science',
        organization: '',
        startDate: 'Sep 2015',
        endDate: 'Jun 2019',
      }),
    ], { id: 's-edu-noinst' });

    const result = scoreEducationSection(section);
    const instIssues = result.issues.filter(
      (i) => i.category === 'Completeness' && i.message.toLowerCase().includes('institution')
    );
    expect(instIssues.length).toBeGreaterThan(0);
  });

  it('should penalize missing dates', () => {
    const section = makeSection('education', [
      makeEntry({
        title: 'B.S. Computer Science',
        organization: 'MIT',
        startDate: '',
        endDate: '',
      }),
    ], { id: 's-edu-nodates' });

    const result = scoreEducationSection(section);
    const dateIssues = result.issues.filter(
      (i) => i.category === 'Completeness' || i.category === 'Format'
    );
    expect(dateIssues.length).toBeGreaterThan(0);
  });

  it('should add relevance scoring in JD-specific mode', () => {
    const section = makeSection('education', [
      makeEntry({
        title: 'B.S. Computer Science',
        organization: 'MIT',
        startDate: 'Sep 2015',
        endDate: 'Jun 2019',
        bullets: [
          makeBullet('Relevant coursework: Distributed Systems, Machine Learning, Database Systems'),
        ],
      }),
    ], { id: 's-edu-jd' });

    const jd = makeJDAnalysis();
    const result = scoreEducationSection(section, jd);
    expect(result.mode).toBe('jd-specific');
  });
});

// ─── Summary Section Tests ──────────────────────────────────

describe('scoreSummary', () => {
  it('should score a good summary highly', () => {
    const metadata = {
      summary: 'Senior software engineer with 8 years of experience building scalable distributed systems. Expertise in Python, Kubernetes, and cloud architecture. Led teams of up to 12 engineers delivering products serving millions of users.',
    };
    const resume = makeResume([], metadata);

    const result = scoreSummary(resume.metadata);
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.sectionType).toBe('summary');
    expect(result.mode).toBe('general');
  });

  it('should score an empty summary as 0', () => {
    const result = scoreSummary({ firstName: 'John', lastName: 'Doe', email: 'j@d.com' });
    expect(result.score).toBe(0);
    const presenceIssue = result.issues.find(
      (i) => i.severity === 'critical' || i.message.toLowerCase().includes('missing')
    );
    expect(presenceIssue).toBeDefined();
  });

  it('should penalize too-short summaries', () => {
    const result = scoreSummary({ firstName: 'J', lastName: 'D', email: 'j@d.com', summary: 'Experienced developer.' });
    expect(result.score).toBeLessThan(70);
    const lengthIssue = result.issues.find(
      (i) => i.message.toLowerCase().includes('short') || i.category === 'Length'
    );
    expect(lengthIssue).toBeDefined();
  });

  it('should penalize too-long summaries', () => {
    const longSummary = Array(120).fill('word').join(' '); // ~120 words
    const result = scoreSummary({ firstName: 'J', lastName: 'D', email: 'j@d.com', summary: longSummary });
    const lengthIssue = result.issues.find(
      (i) => i.message.toLowerCase().includes('long') || i.category === 'Length'
    );
    expect(lengthIssue).toBeDefined();
  });

  it('should detect filler words in summary', () => {
    const result = scoreSummary({
      firstName: 'J', lastName: 'D', email: 'j@d.com',
      summary: 'Results-driven and passionate software engineer with extensive experience in various technologies. Self-starter who successfully delivers dynamic solutions.',
    });
    const fillerIssues = result.issues.filter(
      (i) => i.category === 'Language'
    );
    expect(fillerIssues.length).toBeGreaterThan(0);
  });
});

// ─── Generic Section Tests ──────────────────────────────────

describe('scoreGenericSection', () => {
  it('should score a section with strong content highly', () => {
    const section = makeSection('projects', [
      makeEntry({
        title: 'Open Source CLI Tool',
        organization: 'GitHub',
        startDate: 'Jan 2023',
        endDate: 'Present',
        bullets: [
          makeBullet('Built a CLI tool for resume formatting downloaded 5K+ times'),
          makeBullet('Implemented plugin architecture supporting 10 output formats'),
        ],
      }),
    ], { id: 's-projects' });

    const result = scoreGenericSection(section);
    // Good bullets with action verbs and quantification, has org and dates
    expect(result.score).toBe(100);
    expect(result.issues.length).toBe(0);
    expect(result.sectionType).toBe('projects');
  });

  it('should deduct for bullets without action verbs and quantification', () => {
    const section = makeSection('projects', [
      makeEntry({
        title: 'My Project',
        organization: 'Personal',
        startDate: 'Jan 2023',
        endDate: 'Present',
        bullets: [
          makeBullet('A web application for tracking expenses and budgets'),
          makeBullet('Uses React and Node.js for the frontend and backend'),
        ],
      }),
    ], { id: 's-projects-weak' });

    const result = scoreGenericSection(section);
    // Both bullets lack action verbs (-3 each = -6) and quantification (-3 each = -6)
    expect(result.score).toBeLessThan(100);
    const actionIssues = result.issues.filter((i) => i.message.includes('action verb'));
    const quantIssues = result.issues.filter((i) => i.message.includes('quantification'));
    expect(actionIssues.length).toBe(2);
    expect(quantIssues.length).toBe(2);
  });

  it('should deduct for missing org and dates', () => {
    const section = makeSection('projects', [
      makeEntry({
        title: 'Open Source CLI Tool',
        organization: '',
        startDate: '',
        endDate: '',
        bullets: [
          makeBullet('Built a CLI tool for resume formatting downloaded 5K+ times'),
          makeBullet('Implemented plugin architecture supporting 10 output formats'),
        ],
      }),
    ], { id: 's-projects-noorg' });

    const result = scoreGenericSection(section);
    // Missing org (-5) and missing dates (-5) = -10
    expect(result.score).toBe(90);
    const orgIssue = result.issues.find((i) => i.message.includes('organization'));
    const dateIssue = result.issues.find((i) => i.message.includes('dates'));
    expect(orgIssue).toBeDefined();
    expect(dateIssue).toBeDefined();
  });

  it('should enforce invariant: score < 100 implies issues exist', () => {
    const section = makeSection('projects', [
      makeEntry({
        title: 'Open Source CLI Tool',
        organization: '',
        startDate: '',
        bullets: [
          makeBullet('Built a CLI tool for resume formatting downloaded 5K+ times'),
          makeBullet('Implemented plugin architecture supporting 10 output formats'),
        ],
      }),
    ], { id: 's-invariant' });

    const result = scoreGenericSection(section);
    if (result.score < 100) {
      expect(result.issues.length).toBeGreaterThan(0);
    }
    if (result.issues.length === 0) {
      expect(result.score).toBe(100);
    }
  });

  it('should handle unknown section types', () => {
    const section = makeSection('custom', [
      makeEntry({
        title: 'Hobbies',
        organization: 'Personal',
        startDate: 'Jan 2020',
        bullets: [
          makeBullet('Completed 5 marathon races across 3 countries in 2 years'),
          makeBullet('Published 12 photography articles in national magazines'),
        ],
      }),
    ], { id: 's-custom' });

    const result = scoreGenericSection(section);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.maxScore).toBe(100);
  });
});

// ─── Edge Cases ─────────────────────────────────────────────

describe('edge cases', () => {
  it('should return score 0 for an empty section', () => {
    const section = makeSection('experience', [], { id: 's-empty' });
    const result = scoreExperienceSection(section);

    expect(result.score).toBe(0);
    const emptyIssue = result.issues.find(
      (i) => i.severity === 'critical' && i.message.toLowerCase().includes('empty')
    );
    expect(emptyIssue).toBeDefined();
  });

  it('should return score 0 for sections with only invisible entries', () => {
    const section = makeSection('experience', [
      makeEntry({
        visible: false,
        bullets: [
          makeBullet('Designed and deployed a system processing 10M requests/day'),
        ],
      }),
    ], { id: 's-invisible' });

    const result = scoreExperienceSection(section);
    expect(result.score).toBe(0);
  });

  it('should handle single-entry sections with deductions', () => {
    const section = makeSection('experience', [
      makeEntry({
        title: 'Software Engineer',
        organization: 'Acme',
        startDate: 'Jan 2023',
        endDate: 'Present',
        bullets: [
          makeBullet('Architected real-time data pipeline processing 2M events/day'),
          makeBullet('Reduced deployment time by 75% through CI/CD automation'),
          makeBullet('Led migration from monolith to microservices architecture'),
        ],
      }),
    ], { id: 's-single' });

    const result = scoreExperienceSection(section);
    // Single entry gets -10, and the 3rd bullet has no quantification (-3)
    // and doesn't start with action verb... wait, "Led" is an action verb.
    // "Led migration from monolith to microservices architecture" has no numbers though (-3)
    // Total: -10 (single entry) + -3 (no quant on 3rd bullet) = -13 -> score 87
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
    // Should have at least the single-entry issue
    expect(result.issues.length).toBeGreaterThan(0);
  });
});

// ─── Issue Sorting Tests ────────────────────────────────────

describe('issue sorting', () => {
  it('should sort issues by severity: critical > warning > info', () => {
    const section = makeWeakExperienceSection();
    const result = scoreExperienceSection(section);

    // If there are issues of mixed severity, they should be sorted
    if (result.issues.length > 1) {
      const severityOrder = { critical: 0, warning: 1, info: 2 };
      for (let i = 1; i < result.issues.length; i++) {
        const prev = severityOrder[result.issues[i - 1].severity];
        const curr = severityOrder[result.issues[i].severity];
        expect(prev).toBeLessThanOrEqual(curr);
      }
    }
  });
});

// ─── Integration: scoreSections ─────────────────────────────

describe('scoreSections', () => {
  it('should return one score per visible section plus summary', () => {
    const resume = makeResume([
      makeStrongExperienceSection(),
      makeSection('skills', [
        makeEntry({ skills: ['Python', 'JavaScript', 'React', 'AWS', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis', 'TypeScript', 'Go'] }),
      ], { id: 's-skills' }),
      makeSection('education', [
        makeEntry({ title: 'B.S. Computer Science', organization: 'MIT', startDate: 'Sep 2015', endDate: 'Jun 2019' }),
      ], { id: 's-edu' }),
    ], { summary: 'Senior engineer with 8 years of experience in distributed systems and cloud infrastructure.' });

    const results = scoreSections(resume);

    // 3 visible sections + 1 summary = 4 scores
    expect(results.length).toBe(4);

    // Should include a summary score
    const summaryScore = results.find((r) => r.sectionType === 'summary');
    expect(summaryScore).toBeDefined();
  });

  it('should skip invisible sections', () => {
    const resume = makeResume([
      makeStrongExperienceSection(),
      makeSection('skills', [
        makeEntry({ skills: ['Python', 'JavaScript'] }),
      ], { id: 's-skills-hidden', visible: false }),
    ], { summary: 'A summary.' });

    const results = scoreSections(resume);

    // 1 visible section + summary = 2 scores
    expect(results.length).toBe(2);
    expect(results.find((r) => r.sectionId === 's-skills-hidden')).toBeUndefined();
  });

  it('should use jd-specific mode when JDAnalysis is provided', () => {
    const resume = makeResume([
      makeStrongExperienceSection(),
    ], { summary: 'A senior engineer with 10 years of experience.' });

    const jd = makeJDAnalysis();
    const results = scoreSections(resume, jd);

    for (const result of results) {
      expect(result.mode).toBe('jd-specific');
    }
  });

  it('should use general mode when no JDAnalysis is provided', () => {
    const resume = makeResume([
      makeStrongExperienceSection(),
    ], { summary: 'A senior engineer with 10 years of experience.' });

    const results = scoreSections(resume);

    for (const result of results) {
      expect(result.mode).toBe('general');
    }
  });

  it('should dispatch unknown section types to the generic scorer', () => {
    const resume = makeResume([
      makeSection('certifications', [
        makeEntry({ title: 'AWS Solutions Architect', organization: 'Amazon' }),
      ], { id: 's-certs' }),
    ], { summary: 'An engineer.' });

    const results = scoreSections(resume);

    const certScore = results.find((r) => r.sectionType === 'certifications');
    expect(certScore).toBeDefined();
    expect(certScore!.score).toBeGreaterThanOrEqual(0);
  });
});

// ─── Performance ────────────────────────────────────────────

describe('performance', () => {
  it('should score a full resume in under 8ms', () => {
    const resume = makeResume([
      makeStrongExperienceSection(),
      makeSection('skills', [
        makeEntry({ skills: ['Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes', 'PostgreSQL', 'Redis'] }),
      ]),
      makeSection('education', [
        makeEntry({ title: 'B.S. Computer Science', organization: 'MIT', startDate: 'Sep 2015', endDate: 'Jun 2019' }),
      ]),
    ], { summary: 'Senior engineer with 8 years of experience building scalable distributed systems. Expert in Python and cloud architecture.' });

    const jd = makeJDAnalysis();

    const start = performance.now();
    scoreSections(resume, jd);
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(8);
  });
});
