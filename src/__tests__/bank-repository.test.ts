/**
 * Experience Bank Repository Tests
 *
 * Tests CRUD operations against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb, getRawDb } from '@/lib/db/index';
import { bankRepository } from '@/lib/db/bank-repository';
import { createBankEntrySchema, experienceBankEntrySchema } from '@/lib/db/bank-schema';
import type { CreateBankEntryInput } from '@/lib/db/bank-schema';

// SQL to create the experience_bank table (matches Drizzle schema)
const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS experience_bank (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    organization TEXT,
    location TEXT,
    start_date TEXT,
    end_date TEXT,
    url TEXT,
    description TEXT,
    bullets TEXT,
    skills TEXT,
    relevance_context TEXT,
    source_resume_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0
  )
`;

function makeEntry(overrides?: Partial<CreateBankEntryInput>): CreateBankEntryInput {
  return {
    category: 'job',
    title: 'Software Engineer',
    organization: 'Acme Corp',
    location: 'New York, NY',
    startDate: '2022-01',
    endDate: '2024-06',
    bullets: [
      { id: 'b1', text: 'Built REST APIs', skills: ['node.js', 'express'] },
      { id: 'b2', text: 'Led team of 5', skills: ['leadership'] },
    ],
    skills: ['typescript', 'node.js', 'react'],
    archived: false,
    ...overrides,
  };
}

describe('bankRepository', () => {
  beforeEach(() => {
    // Fresh in-memory database for each test
    initDb(':memory:');
    const rawDb = getRawDb();
    rawDb!.exec(CREATE_TABLE_SQL);
  });

  afterEach(() => {
    closeDb();
  });

  describe('create', () => {
    it('inserts an entry and returns it with id, createdAt, updatedAt set', async () => {
      const input = makeEntry();
      const result = await bankRepository.create(input);

      expect(result.id).toBeDefined();
      expect(result.id.length).toBeGreaterThan(0);
      expect(result.title).toBe('Software Engineer');
      expect(result.category).toBe('job');
      expect(result.organization).toBe('Acme Corp');
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.archived).toBe(false);
    });

    it('generates unique IDs for different entries', async () => {
      const entry1 = await bankRepository.create(makeEntry({ title: 'Entry 1' }));
      const entry2 = await bankRepository.create(makeEntry({ title: 'Entry 2' }));

      expect(entry1.id).not.toBe(entry2.id);
    });
  });

  describe('findAll', () => {
    it('returns all non-archived entries', async () => {
      await bankRepository.create(makeEntry({ title: 'Entry 1' }));
      await bankRepository.create(makeEntry({ title: 'Entry 2' }));
      await bankRepository.create(makeEntry({ title: 'Archived', archived: true }));

      const results = await bankRepository.findAll();

      expect(results).toHaveLength(2);
      expect(results.map((r) => r.title)).toContain('Entry 1');
      expect(results.map((r) => r.title)).toContain('Entry 2');
      expect(results.map((r) => r.title)).not.toContain('Archived');
    });

    it('filters by category', async () => {
      await bankRepository.create(makeEntry({ category: 'job', title: 'Job Entry' }));
      await bankRepository.create(
        makeEntry({ category: 'project', title: 'Project Entry' })
      );
      await bankRepository.create(
        makeEntry({ category: 'education', title: 'Edu Entry' })
      );

      const results = await bankRepository.findAll({ category: 'job' });

      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('Job Entry');
    });

    it('returns archived entries when archived=true', async () => {
      await bankRepository.create(makeEntry({ title: 'Active' }));
      await bankRepository.create(makeEntry({ title: 'Archived', archived: true }));

      const results = await bankRepository.findAll({ archived: true });

      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('Archived');
    });
  });

  describe('findById', () => {
    it('returns a single entry by id', async () => {
      const created = await bankRepository.create(makeEntry());
      const found = await bankRepository.findById(created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.title).toBe('Software Engineer');
    });

    it('returns null if not found', async () => {
      const found = await bankRepository.findById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('modifies fields and updates updatedAt timestamp', async () => {
      const created = await bankRepository.create(makeEntry());

      // Small delay to ensure different timestamp
      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await bankRepository.update(created.id, {
        title: 'Senior Software Engineer',
        organization: 'New Corp',
      });

      expect(updated).not.toBeNull();
      expect(updated!.title).toBe('Senior Software Engineer');
      expect(updated!.organization).toBe('New Corp');
      expect(updated!.updatedAt).not.toBe(created.updatedAt);
    });

    it('returns null for non-existent id', async () => {
      const result = await bankRepository.update('nonexistent', { title: 'Test' });
      expect(result).toBeNull();
    });

    it('preserves unchanged fields', async () => {
      const created = await bankRepository.create(makeEntry());
      const updated = await bankRepository.update(created.id, {
        title: 'New Title',
      });

      expect(updated!.organization).toBe('Acme Corp');
      expect(updated!.location).toBe('New York, NY');
      expect(updated!.category).toBe('job');
    });
  });

  describe('archive', () => {
    it('sets archived=true without hard deleting', async () => {
      const created = await bankRepository.create(makeEntry());
      const archived = await bankRepository.archive(created.id);

      expect(archived).not.toBeNull();
      expect(archived!.archived).toBe(true);

      // Verify it still exists in the database
      const found = await bankRepository.findById(created.id);
      expect(found).not.toBeNull();
      expect(found!.archived).toBe(true);

      // But it should not appear in default findAll
      const all = await bankRepository.findAll();
      expect(all.find((e) => e.id === created.id)).toBeUndefined();
    });
  });

  describe('bulkCreate', () => {
    it('inserts multiple entries atomically and returns all created entries', async () => {
      const entries: CreateBankEntryInput[] = [
        makeEntry({ title: 'Entry 1', category: 'job' }),
        makeEntry({ title: 'Entry 2', category: 'project' }),
        makeEntry({ title: 'Entry 3', category: 'education' }),
      ];

      const results = await bankRepository.bulkCreate(entries);

      expect(results).toHaveLength(3);
      expect(results[0].title).toBe('Entry 1');
      expect(results[1].title).toBe('Entry 2');
      expect(results[2].title).toBe('Entry 3');

      // Verify all are in the database
      const all = await bankRepository.findAll();
      expect(all).toHaveLength(3);
    });

    it('generates unique IDs for each entry', async () => {
      const entries = [
        makeEntry({ title: 'Entry 1' }),
        makeEntry({ title: 'Entry 2' }),
      ];

      const results = await bankRepository.bulkCreate(entries);
      expect(results[0].id).not.toBe(results[1].id);
    });
  });

  describe('JSON round-trip', () => {
    it('bullets and skills arrays survive insert/select', async () => {
      const bullets = [
        { id: 'b1', text: 'Built REST APIs', skills: ['node.js', 'express'] },
        { id: 'b2', text: 'Led team of 5', skills: ['leadership', 'management'] },
      ];
      const skills = ['typescript', 'node.js', 'react', 'aws'];

      const created = await bankRepository.create(
        makeEntry({ bullets, skills })
      );
      const found = await bankRepository.findById(created.id);

      expect(found!.bullets).toEqual(bullets);
      expect(found!.skills).toEqual(skills);
    });

    it('handles empty arrays', async () => {
      const created = await bankRepository.create(
        makeEntry({ bullets: [], skills: [] })
      );
      const found = await bankRepository.findById(created.id);

      expect(found!.bullets).toEqual([]);
      expect(found!.skills).toEqual([]);
    });
  });

  describe('Zod validation', () => {
    it('createBankEntrySchema rejects missing title', () => {
      const result = createBankEntrySchema.safeParse({
        category: 'job',
        // title missing
        bullets: [],
        skills: [],
      });

      expect(result.success).toBe(false);
    });

    it('createBankEntrySchema accepts a valid entry', () => {
      const result = createBankEntrySchema.safeParse({
        category: 'job',
        title: 'Software Engineer',
        organization: 'Acme Corp',
        bullets: [{ id: 'b1', text: 'Did work', skills: ['js'] }],
        skills: ['typescript'],
      });

      expect(result.success).toBe(true);
    });

    it('experienceBankEntrySchema validates all fields correctly', () => {
      const entry = {
        id: 'test-id',
        category: 'project',
        title: 'My Project',
        organization: 'Personal',
        location: 'Remote',
        startDate: '2023-01',
        endDate: '2024-01',
        url: 'https://example.com',
        description: 'A cool project',
        bullets: [{ id: 'b1', text: 'Feature 1', skills: ['react'] }],
        skills: ['react', 'typescript'],
        relevanceContext: 'Good for frontend roles',
        sourceResumeId: 'resume-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        archived: false,
      };

      const result = experienceBankEntrySchema.safeParse(entry);
      expect(result.success).toBe(true);
    });

    it('experienceBankEntrySchema rejects invalid category', () => {
      const entry = {
        id: 'test-id',
        category: 'invalid-category',
        title: 'Test',
        bullets: [],
        skills: [],
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        archived: false,
      };

      const result = experienceBankEntrySchema.safeParse(entry);
      expect(result.success).toBe(false);
    });
  });
});
