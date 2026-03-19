/**
 * Dedup Service Tests
 *
 * Tests fuzzy matching for near-duplicate experience bank entries.
 * Uses fuzzball for string similarity scoring.
 */
import { describe, it, expect } from 'vitest';
import { detectDuplicates, matchBullets } from '@/lib/dedup/dedup-service';
import type { ExperienceBankEntry } from '@/types/experience-bank';

/* ---------- Fixtures ---------- */

function makeEntry(overrides: Partial<ExperienceBankEntry> = {}): ExperienceBankEntry {
  return {
    id: 'entry-1',
    category: 'job',
    title: 'Software Engineer',
    organization: 'Acme Corp',
    location: 'New York, NY',
    startDate: '2022-01',
    endDate: '2024-06',
    bullets: [
      { id: 'b1', text: 'Built REST APIs using Node.js and Express', skills: ['node.js'] },
      { id: 'b2', text: 'Led team of 5 engineers', skills: ['leadership'] },
    ],
    skills: ['typescript', 'node.js'],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    archived: false,
    ...overrides,
  };
}

const entryA = makeEntry({ id: 'entry-a' });

const entryB = makeEntry({
  id: 'entry-b',
  title: 'Software Engineer',
  organization: 'Acme Corporation',
  startDate: '2022-01',
  endDate: '2024-06',
  bullets: [
    { id: 'b3', text: 'Developed REST APIs with Node and Express.js', skills: ['node.js'] },
    { id: 'b4', text: 'Managed a team of five engineers', skills: ['leadership'] },
    { id: 'b5', text: 'Deployed microservices on AWS', skills: ['aws'] },
  ],
});

const entryC = makeEntry({
  id: 'entry-c',
  category: 'project',
  title: 'Personal Portfolio Website',
  organization: 'Self',
  startDate: '2023-06',
  endDate: '2023-12',
  bullets: [
    { id: 'b6', text: 'Designed and built a React portfolio site', skills: ['react'] },
  ],
  skills: ['react', 'css'],
});

const entryD = makeEntry({
  id: 'entry-d',
  category: 'education',
  title: 'BS Computer Science',
  organization: 'MIT',
  startDate: '2018-09',
  endDate: '2022-05',
  bullets: [],
  skills: [],
});

/* ---------- Tests ---------- */

describe('detectDuplicates', () => {
  it('returns a duplicate pair when entries have similar title and org (>= 80)', () => {
    const pairs = detectDuplicates([entryA, entryB]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].entryScore).toBeGreaterThanOrEqual(80);
    expect(pairs[0].entryA.id).toBe('entry-a');
    expect(pairs[0].entryB.id).toBe('entry-b');
  });

  it('returns 0 pairs when entries are completely different', () => {
    const pairs = detectDuplicates([entryA, entryC]);
    expect(pairs).toHaveLength(0);
  });

  it('pre-groups by category (job entries not compared with project entries)', () => {
    // entryA is job, entryC is project — should never be compared even if titles matched
    const jobEntry = makeEntry({ id: 'job-1', title: 'Developer' });
    const projectEntry = makeEntry({
      id: 'proj-1',
      category: 'project',
      title: 'Developer',
      organization: jobEntry.organization,
    });
    const pairs = detectDuplicates([jobEntry, projectEntry]);
    expect(pairs).toHaveLength(0);
  });

  it('handles empty arrays gracefully', () => {
    expect(detectDuplicates([])).toEqual([]);
  });

  it('handles single-entry arrays gracefully', () => {
    expect(detectDuplicates([entryA])).toEqual([]);
  });

  it('returns score near 100 for entries with identical text', () => {
    const clone = makeEntry({ id: 'entry-clone' });
    const pairs = detectDuplicates([entryA, clone]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].entryScore).toBeGreaterThanOrEqual(95);
  });
});

describe('matchBullets', () => {
  it('pairs similar bullets with score >= 70', () => {
    const matches = matchBullets(entryA.bullets, entryB.bullets);
    // "Built REST APIs using Node.js and Express" vs "Developed REST APIs with Node and Express.js"
    // "Led team of 5 engineers" vs "Managed a team of five engineers"
    expect(matches.length).toBeGreaterThanOrEqual(1);
    for (const m of matches) {
      expect(m.score).toBeGreaterThanOrEqual(70);
    }
  });

  it('leaves unmatched bullets unpaired', () => {
    const matches = matchBullets(entryA.bullets, entryB.bullets);
    // entryB has 3 bullets, entryA has 2 — "Deployed microservices on AWS" should not match anything
    const matchedBIds = matches.map((m) => m.bulletB.id);
    expect(matchedBIds).not.toContain('b5');
  });

  it('returns empty array when no bullets exceed threshold', () => {
    const unrelatedBullets = [
      { id: 'x1', text: 'Painted watercolor landscapes', skills: ['art'] },
    ];
    const matches = matchBullets(entryA.bullets, unrelatedBullets);
    expect(matches).toEqual([]);
  });
});
