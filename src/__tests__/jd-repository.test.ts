/**
 * Job Description Repository Tests
 *
 * Tests CRUD operations, cache invalidation, and Zod validation
 * against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 * All repository methods now require userId as first parameter.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb, getRawDb } from '@/lib/db/index';
import { jdRepository } from '@/lib/db/jd-repository';
import {
  jobDescriptionSchema,
  createJobDescriptionSchema,
  updateJobDescriptionSchema,
} from '@/lib/db/jd-schema';
import type { JDAnalysis } from '@/types/job-description';

const TEST_USER = 'test-user-1';

/** Helper to create a valid JD input */
function makeJdInput(overrides?: Record<string, unknown>) {
  return {
    label: 'Senior SWE at Stripe',
    content:
      'We are looking for a senior software engineer with 5+ years of experience in TypeScript, React, and Node.js. Experience with distributed systems and AWS is preferred.',
    companyName: 'Stripe',
    roleTitle: 'Senior Software Engineer',
    url: 'https://stripe.com/jobs/123',
    ...overrides,
  };
}

/** A mock JDAnalysis object for testing */
const mockAnalysis: JDAnalysis = {
  hardSkills: [
    { term: 'TypeScript', importance: 'required', context: 'Core language' },
    { term: 'React', importance: 'required', context: 'Frontend framework' },
    { term: 'Node.js', importance: 'required', context: 'Backend runtime' },
    { term: 'AWS', importance: 'preferred', context: 'Cloud provider' },
  ],
  softSkills: [
    { term: 'Leadership', importance: 'preferred', context: 'Team management' },
  ],
  keywords: ['distributed systems', 'senior', 'software engineer'],
  experienceLevel: 'senior',
  educationRequirements: ["Bachelor's in CS or equivalent"],
  industryTerms: ['fintech', 'payments'],
  priorities: [
    { category: 'technical skills', weight: 0.4 },
    { category: 'experience', weight: 0.35 },
    { category: 'education', weight: 0.25 },
  ],
};

describe('jdRepository', () => {
  beforeEach(() => {
    initDb(':memory:');
  });

  afterEach(() => {
    closeDb();
  });

  describe('create', () => {
    it('inserts a JD and returns it with id, timestamps, null analysis/keywords', async () => {
      const input = makeJdInput();
      const result = await jdRepository.create(TEST_USER, input);

      expect(result.id).toBeDefined();
      expect(result.id.length).toBeGreaterThan(0);
      expect(result.label).toBe('Senior SWE at Stripe');
      expect(result.content).toContain('senior software engineer');
      expect(result.companyName).toBe('Stripe');
      expect(result.roleTitle).toBe('Senior Software Engineer');
      expect(result.url).toBe('https://stripe.com/jobs/123');
      expect(result.keywords).toBeNull();
      expect(result.analysis).toBeNull();
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.archived).toBe(false);
    });

    it('generates unique IDs for different JDs', async () => {
      const jd1 = await jdRepository.create(TEST_USER, makeJdInput({ label: 'JD 1' }));
      const jd2 = await jdRepository.create(TEST_USER, makeJdInput({ label: 'JD 2' }));
      expect(jd1.id).not.toBe(jd2.id);
    });

    it('handles optional fields being omitted', async () => {
      const result = await jdRepository.create(TEST_USER, {
        label: 'Minimal JD',
        content: 'A job description with enough content to be valid.',
      });

      expect(result.companyName).toBeNull();
      expect(result.roleTitle).toBeNull();
      expect(result.url).toBeNull();
    });
  });

  describe('findAll', () => {
    it('returns all non-archived JDs by default', async () => {
      await jdRepository.create(TEST_USER, makeJdInput({ label: 'JD 1' }));
      await jdRepository.create(TEST_USER, makeJdInput({ label: 'JD 2' }));
      await jdRepository.create(TEST_USER, makeJdInput({ label: 'Archived JD', archived: true }));

      const results = await jdRepository.findAll(TEST_USER);

      expect(results).toHaveLength(2);
      expect(results.map((r) => r.label)).toContain('JD 1');
      expect(results.map((r) => r.label)).toContain('JD 2');
      expect(results.map((r) => r.label)).not.toContain('Archived JD');
    });

    it('returns only archived JDs when archived=true', async () => {
      await jdRepository.create(TEST_USER, makeJdInput({ label: 'Active' }));
      await jdRepository.create(TEST_USER, makeJdInput({ label: 'Archived', archived: true }));

      const results = await jdRepository.findAll(TEST_USER, { archived: true });

      expect(results).toHaveLength(1);
      expect(results[0].label).toBe('Archived');
    });
  });

  describe('findById', () => {
    it('returns a single JD by id', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());
      const found = await jdRepository.findById(TEST_USER, created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.label).toBe('Senior SWE at Stripe');
    });

    it('returns null if not found', async () => {
      const found = await jdRepository.findById(TEST_USER, 'nonexistent-id');
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('modifies fields and updates updatedAt timestamp', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());
      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await jdRepository.update(TEST_USER, created.id, {
        label: 'Updated Label',
        companyName: 'New Company',
      });

      expect(updated).not.toBeNull();
      expect(updated!.label).toBe('Updated Label');
      expect(updated!.companyName).toBe('New Company');
      expect(updated!.updatedAt).not.toBe(created.updatedAt);
    });

    it('returns null for non-existent id', async () => {
      const result = await jdRepository.update(TEST_USER, 'nonexistent', { label: 'Test' });
      expect(result).toBeNull();
    });

    it('preserves unchanged fields', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());
      const updated = await jdRepository.update(TEST_USER, created.id, {
        label: 'New Label',
      });

      expect(updated!.content).toBe(created.content);
      expect(updated!.companyName).toBe('Stripe');
      expect(updated!.roleTitle).toBe('Senior Software Engineer');
    });

    it('invalidates analysis when content changes', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());

      // Store analysis first
      await jdRepository.updateAnalysis(TEST_USER, created.id, mockAnalysis, ['TypeScript', 'React']);
      const withAnalysis = await jdRepository.findById(TEST_USER, created.id);
      expect(withAnalysis!.analysis).not.toBeNull();

      // Update content -> should invalidate analysis
      const updated = await jdRepository.update(TEST_USER, created.id, {
        content: 'Completely different job description with new requirements for Python and Django.',
      });

      expect(updated!.analysis).toBeNull();
    });

    it('does NOT invalidate analysis when keywords change (user keyword edits are intentional overrides)', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());

      // Store analysis first
      await jdRepository.updateAnalysis(TEST_USER, created.id, mockAnalysis, ['TypeScript', 'React']);
      const withAnalysis = await jdRepository.findById(TEST_USER, created.id);
      expect(withAnalysis!.analysis).not.toBeNull();

      // Update keywords -> should NOT invalidate analysis (user keyword edits are overrides)
      const updated = await jdRepository.update(TEST_USER, created.id, {
        keywords: ['Python', 'Django', 'PostgreSQL'],
      });

      expect(updated!.analysis).not.toBeNull();
      expect(updated!.keywords).toEqual(['Python', 'Django', 'PostgreSQL']);
    });

    it('does NOT invalidate analysis when only label changes', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());

      // Store analysis first
      await jdRepository.updateAnalysis(TEST_USER, created.id, mockAnalysis, ['TypeScript', 'React']);

      // Update only label -> should NOT invalidate analysis
      const updated = await jdRepository.update(TEST_USER, created.id, {
        label: 'Renamed JD',
      });

      expect(updated!.analysis).not.toBeNull();
      expect(updated!.analysis!.hardSkills).toHaveLength(4);
    });
  });

  describe('archive', () => {
    it('sets archived=true without hard deleting', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());
      const archived = await jdRepository.archive(TEST_USER, created.id);

      expect(archived).not.toBeNull();
      expect(archived!.archived).toBe(true);

      // Should still exist
      const found = await jdRepository.findById(TEST_USER, created.id);
      expect(found).not.toBeNull();
      expect(found!.archived).toBe(true);

      // Should not appear in default findAll
      const all = await jdRepository.findAll(TEST_USER);
      expect(all.find((e) => e.id === created.id)).toBeUndefined();
    });

    it('returns null for non-existent id', async () => {
      const result = await jdRepository.archive(TEST_USER, 'nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('updateAnalysis', () => {
    it('stores analysis and keywords', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());

      const keywords = ['TypeScript', 'React', 'Node.js', 'AWS'];
      const result = await jdRepository.updateAnalysis(TEST_USER, created.id, mockAnalysis, keywords);

      expect(result).not.toBeNull();
      expect(result!.analysis).not.toBeNull();
      expect(result!.analysis!.hardSkills).toHaveLength(4);
      expect(result!.analysis!.hardSkills[0].term).toBe('TypeScript');
      expect(result!.keywords).toEqual(keywords);
    });

    it('returns null for non-existent id', async () => {
      const result = await jdRepository.updateAnalysis(TEST_USER, 'nonexistent', mockAnalysis, []);
      expect(result).toBeNull();
    });

    it('analysis and keywords survive round-trip (JSON serialization)', async () => {
      const created = await jdRepository.create(TEST_USER, makeJdInput());
      const keywords = ['TypeScript', 'distributed systems'];

      await jdRepository.updateAnalysis(TEST_USER, created.id, mockAnalysis, keywords);
      const found = await jdRepository.findById(TEST_USER, created.id);

      expect(found!.analysis).toEqual(mockAnalysis);
      expect(found!.keywords).toEqual(keywords);
    });
  });

  describe('Zod validation', () => {
    it('createJobDescriptionSchema rejects missing label', () => {
      const result = createJobDescriptionSchema.safeParse({
        content: 'A job description with enough content.',
      });
      expect(result.success).toBe(false);
    });

    it('createJobDescriptionSchema rejects content shorter than 10 chars', () => {
      const result = createJobDescriptionSchema.safeParse({
        label: 'Test JD',
        content: 'Short',
      });
      expect(result.success).toBe(false);
    });

    it('createJobDescriptionSchema accepts valid input', () => {
      const result = createJobDescriptionSchema.safeParse({
        label: 'Senior SWE at Stripe',
        content: 'Looking for an experienced software engineer with strong TypeScript skills.',
      });
      expect(result.success).toBe(true);
    });

    it('createJobDescriptionSchema rejects label longer than 200 chars', () => {
      const result = createJobDescriptionSchema.safeParse({
        label: 'A'.repeat(201),
        content: 'A job description with enough content to be valid.',
      });
      expect(result.success).toBe(false);
    });

    it('jobDescriptionSchema validates a full JD object', () => {
      const fullJd = {
        id: 'jd-1',
        label: 'Test JD',
        content: 'A valid job description with enough characters.',
        keywords: ['TypeScript', 'React'],
        analysis: mockAnalysis,
        companyName: 'Acme Corp',
        roleTitle: 'SWE',
        url: 'https://example.com/job',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        archived: false,
      };
      const result = jobDescriptionSchema.safeParse(fullJd);
      expect(result.success).toBe(true);
    });

    it('updateJobDescriptionSchema accepts partial updates', () => {
      const result = updateJobDescriptionSchema.safeParse({
        label: 'Updated Label',
      });
      expect(result.success).toBe(true);
    });

    it('updateJobDescriptionSchema rejects content shorter than 10 chars', () => {
      const result = updateJobDescriptionSchema.safeParse({
        content: 'Short',
      });
      expect(result.success).toBe(false);
    });
  });
});
