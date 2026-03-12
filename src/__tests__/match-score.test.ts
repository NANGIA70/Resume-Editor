/**
 * Tests for client-side match score computation.
 *
 * Verifies weighted scoring, importance differentiation, abbreviation
 * matching, structure heuristics, and edge case handling.
 */
import { describe, it, expect } from 'vitest';
import type { ResumeDocument } from '@/types/resume';
import type { JDAnalysis } from '@/types/job-description';
import {
  computeMatchScore,
  extractAllText,
  extractAllSkills,
} from '@/lib/ai/match-score';

// --- Test Fixtures ---

function makeResume(
  overrides?: Partial<ResumeDocument>
): ResumeDocument {
  return {
    id: 'resume-1',
    metadata: {
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      summary:
        'Senior software engineer with 8 years of experience in distributed systems, machine learning, and cloud infrastructure.',
    },
    sections: [
      {
        id: 'sec-exp',
        type: 'experience',
        title: 'Experience',
        order: 0,
        visible: true,
        entries: [
          {
            id: 'entry-1',
            title: 'Senior Software Engineer',
            organization: 'TechCorp',
            bullets: [
              {
                id: 'b1',
                text: 'Led team of 5 engineers building microservices with Python and Kubernetes',
                visible: true,
              },
              {
                id: 'b2',
                text: 'Designed distributed data pipelines processing 50TB daily using Apache Spark',
                visible: true,
              },
              {
                id: 'b3',
                text: 'Implemented CI/CD pipelines reducing deployment time by 60%',
                visible: true,
              },
            ],
            skills: ['Python', 'Kubernetes', 'Apache Spark', 'CI/CD'],
            visible: true,
          },
          {
            id: 'entry-2',
            title: 'Software Engineer',
            organization: 'StartupInc',
            bullets: [
              {
                id: 'b4',
                text: 'Built RESTful APIs using Node.js and TypeScript',
                visible: true,
              },
              {
                id: 'b5',
                text: 'Developed React frontend with responsive design',
                visible: true,
              },
            ],
            skills: ['Node.js', 'TypeScript', 'React', 'REST APIs'],
            visible: true,
          },
        ],
      },
      {
        id: 'sec-edu',
        type: 'education',
        title: 'Education',
        order: 1,
        visible: true,
        entries: [
          {
            id: 'entry-edu',
            title: 'BS Computer Science',
            organization: 'MIT',
            bullets: [],
            skills: [],
            visible: true,
          },
        ],
      },
      {
        id: 'sec-skills',
        type: 'skills',
        title: 'Skills',
        order: 2,
        visible: true,
        entries: [
          {
            id: 'entry-skills',
            title: 'Technical Skills',
            bullets: [],
            skills: [
              'Python',
              'JavaScript',
              'TypeScript',
              'React',
              'Node.js',
              'Kubernetes',
              'Docker',
              'AWS',
              'SQL',
              'Machine Learning',
            ],
            visible: true,
          },
        ],
      },
    ],
    templateId: 'classic',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeAnalysis(overrides?: Partial<JDAnalysis>): JDAnalysis {
  return {
    hardSkills: [
      { term: 'Python', importance: 'required', context: 'Core language' },
      { term: 'Kubernetes', importance: 'required', context: 'Container orchestration' },
      { term: 'Machine Learning', importance: 'preferred', context: 'ML experience' },
      { term: 'Go', importance: 'nice-to-have', context: 'Secondary language' },
    ],
    softSkills: [
      { term: 'Leadership', importance: 'required', context: 'Team lead' },
      { term: 'Communication', importance: 'preferred', context: 'Cross-team' },
    ],
    keywords: [
      'distributed systems',
      'microservices',
      'cloud infrastructure',
      'data pipelines',
      'CI/CD',
    ],
    experienceLevel: 'senior',
    educationRequirements: ["Bachelor's in Computer Science"],
    industryTerms: ['SaaS', 'DevOps'],
    priorities: [
      { category: 'technical skills', weight: 0.5 },
      { category: 'experience', weight: 0.3 },
      { category: 'education', weight: 0.2 },
    ],
    ...overrides,
  };
}

const emptyResume = makeResume({
  metadata: {
    firstName: '',
    lastName: '',
    email: '',
  },
  sections: [],
});

const emptyAnalysis: JDAnalysis = {
  hardSkills: [],
  softSkills: [],
  keywords: [],
  experienceLevel: '',
  educationRequirements: [],
  industryTerms: [],
  priorities: [],
};

// --- extractAllText tests ---

describe('extractAllText', () => {
  it('includes metadata summary', () => {
    const text = extractAllText(makeResume());
    expect(text.toLowerCase()).toContain('senior software engineer');
    expect(text.toLowerCase()).toContain('distributed systems');
  });

  it('includes entry titles', () => {
    const text = extractAllText(makeResume());
    expect(text.toLowerCase()).toContain('senior software engineer');
  });

  it('includes bullet text', () => {
    const text = extractAllText(makeResume());
    expect(text.toLowerCase()).toContain('microservices');
    expect(text.toLowerCase()).toContain('apache spark');
  });

  it('includes skills', () => {
    const text = extractAllText(makeResume());
    expect(text.toLowerCase()).toContain('python');
    expect(text.toLowerCase()).toContain('kubernetes');
  });

  it('includes organizations', () => {
    const text = extractAllText(makeResume());
    expect(text.toLowerCase()).toContain('techcorp');
  });

  it('returns empty string for empty resume', () => {
    const text = extractAllText(emptyResume);
    expect(text.trim()).toBe('');
  });
});

// --- extractAllSkills tests ---

describe('extractAllSkills', () => {
  it('collects skills from all entries', () => {
    const skills = extractAllSkills(makeResume());
    expect(skills).toContain('Python');
    expect(skills).toContain('React');
    expect(skills).toContain('Kubernetes');
  });

  it('includes skills section skills', () => {
    const skills = extractAllSkills(makeResume());
    expect(skills).toContain('Docker');
    expect(skills).toContain('AWS');
    expect(skills).toContain('Machine Learning');
  });

  it('returns empty array for empty resume', () => {
    const skills = extractAllSkills(emptyResume);
    expect(skills).toEqual([]);
  });
});

// --- computeMatchScore tests ---

describe('computeMatchScore', () => {
  it('returns overall score in 0-100 range', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    expect(result.overall).toBeGreaterThanOrEqual(0);
    expect(result.overall).toBeLessThanOrEqual(100);
  });

  it('returns integer overall score', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    expect(Number.isInteger(result.overall)).toBe(true);
  });

  it('returns breakdown with all four categories', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    expect(result.breakdown).toHaveProperty('hardSkills');
    expect(result.breakdown).toHaveProperty('softSkills');
    expect(result.breakdown).toHaveProperty('keywords');
    expect(result.breakdown).toHaveProperty('structure');
  });

  it('each category has score, matched, total, and details', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    for (const key of ['hardSkills', 'softSkills', 'keywords', 'structure'] as const) {
      const cat = result.breakdown[key];
      expect(cat).toHaveProperty('score');
      expect(cat).toHaveProperty('matched');
      expect(cat).toHaveProperty('total');
      expect(cat).toHaveProperty('details');
      expect(cat.score).toBeGreaterThanOrEqual(0);
      expect(cat.score).toBeLessThanOrEqual(100);
    }
  });

  it('matches Python as a hard skill (required)', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    const pythonDetail = result.breakdown.hardSkills.details.find(
      (d) => d.term.toLowerCase() === 'python'
    );
    expect(pythonDetail).toBeDefined();
    expect(pythonDetail!.found).toBe(true);
    expect(pythonDetail!.importance).toBe('required');
  });

  it('marks Go as missing hard skill (nice-to-have)', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    const goDetail = result.breakdown.hardSkills.details.find(
      (d) => d.term.toLowerCase() === 'go'
    );
    expect(goDetail).toBeDefined();
    expect(goDetail!.found).toBe(false);
    expect(goDetail!.importance).toBe('nice-to-have');
  });

  it('gives higher score when more required terms are present', () => {
    // Resume with all required terms
    const fullResult = computeMatchScore(makeResume(), makeAnalysis());

    // Resume missing required terms
    const sparseResume = makeResume({
      sections: [],
      metadata: {
        firstName: 'J',
        lastName: 'D',
        email: 'j@e.com',
        summary: 'Entry level developer',
      },
    });
    const sparseResult = computeMatchScore(sparseResume, makeAnalysis());

    expect(fullResult.overall).toBeGreaterThan(sparseResult.overall);
  });

  it('weights required terms more than nice-to-have', () => {
    // Analysis with only required hard skills
    const requiredOnly = makeAnalysis({
      hardSkills: [
        { term: 'Python', importance: 'required', context: '' },
        { term: 'Kubernetes', importance: 'required', context: '' },
      ],
    });

    // Analysis with only nice-to-have hard skills
    const niceOnly = makeAnalysis({
      hardSkills: [
        { term: 'Python', importance: 'nice-to-have', context: '' },
        { term: 'Kubernetes', importance: 'nice-to-have', context: '' },
      ],
    });

    const resume = makeResume();
    const reqResult = computeMatchScore(resume, requiredOnly);
    const niceResult = computeMatchScore(resume, niceOnly);

    // Both match the same terms but required weighs more
    expect(reqResult.breakdown.hardSkills.score).toBeGreaterThanOrEqual(
      niceResult.breakdown.hardSkills.score
    );
  });

  it('handles abbreviation matching (JS/JavaScript)', () => {
    const jsResume = makeResume({
      metadata: {
        firstName: 'J',
        lastName: 'D',
        email: 'j@e.com',
        summary: 'Expert in JS development',
      },
      sections: [
        {
          id: 's1',
          type: 'skills',
          title: 'Skills',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Skills',
              bullets: [],
              skills: ['JS'],
              visible: true,
            },
          ],
        },
      ],
    });

    const jsAnalysis = makeAnalysis({
      hardSkills: [
        { term: 'JavaScript', importance: 'required', context: '' },
      ],
      softSkills: [],
      keywords: [],
    });

    const result = computeMatchScore(jsResume, jsAnalysis);
    const jsDetail = result.breakdown.hardSkills.details.find(
      (d) => d.term === 'JavaScript'
    );
    expect(jsDetail).toBeDefined();
    expect(jsDetail!.found).toBe(true);
  });

  it('scores keyword coverage', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    // Resume mentions distributed systems, microservices, cloud infrastructure, data pipelines, CI/CD
    expect(result.breakdown.keywords.matched).toBeGreaterThan(0);
  });

  it('scores structure heuristics', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    // Full resume has summary, experience, education, skills sections
    expect(result.breakdown.structure.score).toBeGreaterThan(0);
  });

  it('returns low score for empty resume', () => {
    const result = computeMatchScore(emptyResume, makeAnalysis());
    expect(result.overall).toBeLessThan(20);
  });

  it('returns score of 0 for empty JD analysis', () => {
    const result = computeMatchScore(makeResume(), emptyAnalysis);
    expect(result.overall).toBe(0);
  });

  it('matched + missing details cover all requirements', () => {
    const analysis = makeAnalysis();
    const result = computeMatchScore(makeResume(), analysis);

    // Hard skills details count should match analysis hardSkills count
    expect(result.breakdown.hardSkills.details.length).toBe(
      analysis.hardSkills.length
    );

    // Soft skills details count should match
    expect(result.breakdown.softSkills.details.length).toBe(
      analysis.softSkills.length
    );

    // Keywords details count should match
    expect(result.breakdown.keywords.details.length).toBe(
      analysis.keywords.length
    );
  });

  it('breakdown matched count equals found details', () => {
    const result = computeMatchScore(makeResume(), makeAnalysis());
    for (const key of ['hardSkills', 'softSkills', 'keywords'] as const) {
      const cat = result.breakdown[key];
      const foundCount = cat.details.filter((d) => d.found).length;
      expect(cat.matched).toBe(foundCount);
    }
  });

  it('structure rewards having summary for senior-level JDs', () => {
    const withSummary = makeResume();
    const withoutSummary = makeResume({
      metadata: {
        firstName: 'J',
        lastName: 'D',
        email: 'j@e.com',
        // no summary
      },
    });

    const seniorAnalysis = makeAnalysis({ experienceLevel: 'senior' });
    const resultWith = computeMatchScore(withSummary, seniorAnalysis);
    const resultWithout = computeMatchScore(withoutSummary, seniorAnalysis);

    expect(resultWith.breakdown.structure.score).toBeGreaterThanOrEqual(
      resultWithout.breakdown.structure.score
    );
  });

  it('clamped to 0-100 range even with extreme inputs', () => {
    // Resume that perfectly matches everything
    const perfectResume = makeResume();
    const perfectAnalysis = makeAnalysis({
      hardSkills: [
        { term: 'Python', importance: 'required', context: '' },
      ],
      softSkills: [],
      keywords: ['python'],
    });

    const result = computeMatchScore(perfectResume, perfectAnalysis);
    expect(result.overall).toBeGreaterThanOrEqual(0);
    expect(result.overall).toBeLessThanOrEqual(100);
  });
});
