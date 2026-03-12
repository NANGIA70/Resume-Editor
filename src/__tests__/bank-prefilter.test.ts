/**
 * Tests for keyword-based experience bank pre-filtering.
 *
 * Verifies that bank entries are ranked by JD keyword relevance,
 * zero-match entries are excluded, and edge cases are handled.
 */
import { describe, it, expect } from 'vitest';
import type { ExperienceBankEntry } from '@/types/experience-bank';
import {
  scoreEntryRelevance,
  preFilterByKeyword,
} from '@/lib/ai/bank-prefilter';

// --- Test Fixtures ---

function makeEntry(
  overrides: Partial<ExperienceBankEntry> & { id: string; title: string }
): ExperienceBankEntry {
  return {
    category: 'job',
    organization: undefined,
    location: undefined,
    startDate: undefined,
    endDate: undefined,
    url: undefined,
    description: undefined,
    bullets: [],
    skills: [],
    relevanceContext: undefined,
    sourceResumeId: undefined,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archived: false,
    ...overrides,
  };
}

const mlEngineerEntry = makeEntry({
  id: 'entry-ml',
  title: 'Machine Learning Engineer',
  organization: 'DeepTech Inc',
  description: 'Built production ML pipelines for recommendation systems',
  skills: ['Python', 'TensorFlow', 'machine learning', 'distributed systems'],
  bullets: [
    {
      id: 'b1',
      text: 'Designed and deployed deep learning models for real-time inference',
      skills: ['deep learning', 'inference'],
    },
    {
      id: 'b2',
      text: 'Optimized data pipelines processing 10TB daily using Apache Spark',
      skills: ['Apache Spark', 'data pipelines'],
    },
  ],
  relevanceContext: 'Senior ML role with focus on scalable infrastructure',
});

const frontendDevEntry = makeEntry({
  id: 'entry-fe',
  title: 'Frontend Developer',
  organization: 'WebCorp',
  description: 'Built responsive web applications using React and TypeScript',
  skills: ['React', 'TypeScript', 'CSS', 'JavaScript'],
  bullets: [
    {
      id: 'b3',
      text: 'Developed component library used across 5 product teams',
      skills: ['React', 'component library'],
    },
  ],
});

const dataAnalystEntry = makeEntry({
  id: 'entry-da',
  title: 'Data Analyst',
  organization: 'Analytics Co',
  description: 'Performed statistical analysis and built dashboards',
  skills: ['Python', 'SQL', 'Tableau'],
  bullets: [
    {
      id: 'b4',
      text: 'Created automated reporting pipelines using Python and SQL',
      skills: ['Python', 'SQL'],
    },
  ],
});

const projectManagerEntry = makeEntry({
  id: 'entry-pm',
  title: 'Project Manager',
  organization: 'BigCorp',
  description: 'Led cross-functional teams to deliver enterprise software',
  skills: ['Agile', 'Scrum', 'JIRA'],
  bullets: [
    {
      id: 'b5',
      text: 'Managed 12-person team delivering $5M healthcare platform',
      skills: ['team management', 'healthcare'],
    },
  ],
});

const emptyEntry = makeEntry({
  id: 'entry-empty',
  title: 'Intern',
  // No description, skills, bullets, or relevanceContext
});

const allEntries = [
  mlEngineerEntry,
  frontendDevEntry,
  dataAnalystEntry,
  projectManagerEntry,
  emptyEntry,
];

// --- scoreEntryRelevance tests ---

describe('scoreEntryRelevance', () => {
  it('returns 0 for no keyword matches', () => {
    const score = scoreEntryRelevance(projectManagerEntry, [
      'kubernetes',
      'docker',
      'golang',
    ]);
    expect(score).toBe(0);
  });

  it('returns correct ratio for partial matches', () => {
    // "python" appears in skills, "sql" appears in skills and bullet
    // "kubernetes" does not appear
    const score = scoreEntryRelevance(dataAnalystEntry, [
      'python',
      'sql',
      'kubernetes',
    ]);
    expect(score).toBeCloseTo(2 / 3, 5);
  });

  it('returns 1 when all keywords match', () => {
    const score = scoreEntryRelevance(frontendDevEntry, [
      'react',
      'typescript',
    ]);
    expect(score).toBe(1);
  });

  it('is case-insensitive', () => {
    const score = scoreEntryRelevance(frontendDevEntry, [
      'REACT',
      'TYPESCRIPT',
    ]);
    expect(score).toBe(1);
  });

  it('matches multi-word keywords as substrings', () => {
    // "machine learning" appears in skills array and description
    const score = scoreEntryRelevance(mlEngineerEntry, ['machine learning']);
    expect(score).toBe(1);
  });

  it('matches keywords in title', () => {
    const score = scoreEntryRelevance(mlEngineerEntry, [
      'machine learning engineer',
    ]);
    expect(score).toBe(1);
  });

  it('matches keywords in organization', () => {
    const score = scoreEntryRelevance(mlEngineerEntry, ['deeptech']);
    expect(score).toBe(1);
  });

  it('matches keywords in bullet text', () => {
    const score = scoreEntryRelevance(mlEngineerEntry, ['apache spark']);
    expect(score).toBe(1);
  });

  it('matches keywords in bullet skills', () => {
    const score = scoreEntryRelevance(mlEngineerEntry, ['deep learning']);
    expect(score).toBe(1);
  });

  it('matches keywords in relevanceContext', () => {
    const score = scoreEntryRelevance(mlEngineerEntry, [
      'scalable infrastructure',
    ]);
    expect(score).toBe(1);
  });

  it('does not inflate score for duplicate keywords', () => {
    // Even though "python" appears in multiple places in dataAnalystEntry
    const score = scoreEntryRelevance(dataAnalystEntry, [
      'python',
      'python',
      'python',
    ]);
    // Deduplicated keywords = ["python"], so 1/1 = 1
    expect(score).toBe(1);
  });

  it('returns 0 for empty keywords array', () => {
    const score = scoreEntryRelevance(mlEngineerEntry, []);
    expect(score).toBe(0);
  });

  it('handles entry with no searchable content', () => {
    const score = scoreEntryRelevance(emptyEntry, ['python', 'react']);
    expect(score).toBe(0);
  });
});

// --- preFilterByKeyword tests ---

describe('preFilterByKeyword', () => {
  const mlKeywords = [
    'python',
    'machine learning',
    'tensorflow',
    'deep learning',
    'distributed systems',
    'data pipelines',
  ];

  it('ranks entries with more keyword overlap higher', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords);
    // ML engineer should be first (most keyword overlap)
    expect(result[0].id).toBe('entry-ml');
  });

  it('excludes entries with zero keyword matches', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords);
    // Project manager and empty intern have no ML keyword overlap
    const ids = result.map((e) => e.id);
    expect(ids).not.toContain('entry-pm');
    expect(ids).not.toContain('entry-empty');
  });

  it('includes entries with partial overlap', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords);
    const ids = result.map((e) => e.id);
    // Data analyst has "python" and "data pipelines" overlap
    expect(ids).toContain('entry-da');
  });

  it('respects topK limit', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords, 2);
    expect(result.length).toBeLessThanOrEqual(2);
  });

  it('returns fewer than topK when bank has fewer matching entries', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords, 100);
    // Only entries with matches are returned; not all 5
    expect(result.length).toBeLessThan(allEntries.length);
    result.forEach((entry) => {
      const score = scoreEntryRelevance(entry, mlKeywords);
      expect(score).toBeGreaterThan(0);
    });
  });

  it('returns empty array for empty bank', () => {
    const result = preFilterByKeyword([], mlKeywords);
    expect(result).toEqual([]);
  });

  it('returns empty array for empty keywords', () => {
    const result = preFilterByKeyword(allEntries, []);
    expect(result).toEqual([]);
  });

  it('defaults topK to 15', () => {
    // Create 20 entries that all match
    const manyEntries = Array.from({ length: 20 }, (_, i) =>
      makeEntry({
        id: `entry-${i}`,
        title: `Python Developer ${i}`,
        skills: ['python'],
      })
    );
    const result = preFilterByKeyword(manyEntries, ['python']);
    expect(result.length).toBe(15);
  });

  it('returns entries sorted by score descending', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords);
    for (let i = 1; i < result.length; i++) {
      const prevScore = scoreEntryRelevance(result[i - 1], mlKeywords);
      const currScore = scoreEntryRelevance(result[i], mlKeywords);
      expect(prevScore).toBeGreaterThanOrEqual(currScore);
    }
  });

  it('returns ExperienceBankEntry objects (not scores)', () => {
    const result = preFilterByKeyword(allEntries, mlKeywords);
    result.forEach((entry) => {
      expect(entry).toHaveProperty('id');
      expect(entry).toHaveProperty('title');
      expect(entry).toHaveProperty('category');
      expect(entry).toHaveProperty('bullets');
      expect(entry).toHaveProperty('skills');
    });
  });
});
