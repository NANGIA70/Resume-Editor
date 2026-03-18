/**
 * Repository User Scoping Tests
 *
 * Verifies that repository methods filter by userId to prevent
 * cross-user data leakage. Also tests the backfill function
 * for migrating orphaned (pre-auth) data.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb } from '@/lib/db/index';
import { bankRepository } from '@/lib/db/bank-repository';
import { jdRepository } from '@/lib/db/jd-repository';
import { backfillOrphanedData } from '@/lib/db/backfill';
import type { CreateBankEntryInput } from '@/lib/db/bank-schema';

function makeBankEntry(overrides?: Partial<CreateBankEntryInput>): CreateBankEntryInput {
  return {
    category: 'job',
    title: 'Software Engineer',
    organization: 'Acme Corp',
    bullets: [
      { id: 'b1', text: 'Built REST APIs', skills: ['node.js', 'express'] },
    ],
    skills: ['typescript', 'node.js'],
    archived: false,
    ...overrides,
  };
}

function makeJdInput(overrides?: Record<string, unknown>) {
  return {
    label: 'Senior SWE at Stripe',
    content:
      'We are looking for a senior software engineer with 5+ years of experience in TypeScript and React.',
    companyName: 'Stripe',
    roleTitle: 'Senior Software Engineer',
    ...overrides,
  };
}

describe('Repository User Scoping', () => {
  beforeEach(() => {
    initDb(':memory:');
  });

  afterEach(() => {
    closeDb();
  });

  // --- bankRepository scoping ---

  describe('bankRepository.findAll scoped by userId', () => {
    it('returns only entries belonging to the specified user', async () => {
      await bankRepository.create('user-1', makeBankEntry({ title: 'User 1 Entry' }));
      await bankRepository.create('user-2', makeBankEntry({ title: 'User 2 Entry' }));

      const user1Entries = await bankRepository.findAll('user-1');
      expect(user1Entries).toHaveLength(1);
      expect(user1Entries[0].title).toBe('User 1 Entry');

      const user2Entries = await bankRepository.findAll('user-2');
      expect(user2Entries).toHaveLength(1);
      expect(user2Entries[0].title).toBe('User 2 Entry');
    });
  });

  describe('bankRepository.create stores userId', () => {
    it('stores the userId on the created entry', async () => {
      const entry = await bankRepository.create('user-1', makeBankEntry({ title: 'My Entry' }));
      expect(entry).toBeDefined();
      expect(entry.title).toBe('My Entry');

      // Verify it shows up in user-1's list
      const entries = await bankRepository.findAll('user-1');
      expect(entries).toHaveLength(1);

      // And NOT in user-2's list
      const otherEntries = await bankRepository.findAll('user-2');
      expect(otherEntries).toHaveLength(0);
    });
  });

  describe('bankRepository.findById enforces ownership', () => {
    it('returns null if entry belongs to a different user', async () => {
      const entry = await bankRepository.create('user-2', makeBankEntry({ title: 'User 2 Only' }));

      // user-1 should NOT be able to access user-2's entry
      const found = await bankRepository.findById('user-1', entry.id);
      expect(found).toBeNull();

      // user-2 CAN access their own entry
      const own = await bankRepository.findById('user-2', entry.id);
      expect(own).not.toBeNull();
      expect(own!.title).toBe('User 2 Only');
    });
  });

  // --- jdRepository scoping ---

  describe('jdRepository.findAll scoped by userId', () => {
    it('returns only JDs belonging to the specified user', async () => {
      await jdRepository.create('user-1', makeJdInput({ label: 'User 1 JD' }));
      await jdRepository.create('user-2', makeJdInput({ label: 'User 2 JD' }));

      const user1Jds = await jdRepository.findAll('user-1');
      expect(user1Jds).toHaveLength(1);
      expect(user1Jds[0].label).toBe('User 1 JD');

      const user2Jds = await jdRepository.findAll('user-2');
      expect(user2Jds).toHaveLength(1);
      expect(user2Jds[0].label).toBe('User 2 JD');
    });
  });

  describe('jdRepository.create stores userId', () => {
    it('stores the userId on the created JD', async () => {
      const jd = await jdRepository.create('user-1', makeJdInput({ label: 'My JD' }));
      expect(jd).toBeDefined();
      expect(jd.label).toBe('My JD');

      const jds = await jdRepository.findAll('user-1');
      expect(jds).toHaveLength(1);

      const otherJds = await jdRepository.findAll('user-2');
      expect(otherJds).toHaveLength(0);
    });
  });

  // --- Backfill ---

  describe('backfillOrphanedData', () => {
    it('sets userId on all rows where userId is null', async () => {
      // Create entries WITHOUT userId by inserting directly
      // These simulate pre-auth data
      const { getDb } = await import('@/lib/db/index');
      const { experienceBank, jobDescriptions } = await import('@/lib/db/schema');
      const db = getDb();

      // Insert bank entries without userId (simulating pre-auth data)
      await db.insert(experienceBank).values({
        id: 'orphan-bank-1',
        category: 'job',
        title: 'Orphaned Bank Entry 1',
        bullets: [],
        skills: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archived: false,
        userId: null,
      });

      await db.insert(experienceBank).values({
        id: 'orphan-bank-2',
        category: 'project',
        title: 'Orphaned Bank Entry 2',
        bullets: [],
        skills: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archived: false,
        userId: null,
      });

      // Insert JD without userId
      await db.insert(jobDescriptions).values({
        id: 'orphan-jd-1',
        label: 'Orphaned JD',
        content: 'A job description with no user assignment yet.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archived: false,
        userId: null,
      });

      // Run backfill
      const result = await backfillOrphanedData('user-1');

      expect(result.bankCount).toBe(2);
      expect(result.jdCount).toBe(1);

      // Verify all rows now have userId set
      const bankEntries = await bankRepository.findAll('user-1');
      expect(bankEntries).toHaveLength(2);

      const jds = await jdRepository.findAll('user-1');
      expect(jds).toHaveLength(1);
    });

    it('after backfill, no rows have null userId', async () => {
      const { getDb } = await import('@/lib/db/index');
      const { experienceBank, jobDescriptions } = await import('@/lib/db/schema');
      const { isNull } = await import('drizzle-orm');
      const db = getDb();

      // Insert orphaned data
      await db.insert(experienceBank).values({
        id: 'orphan-1',
        category: 'job',
        title: 'Orphan',
        bullets: [],
        skills: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archived: false,
        userId: null,
      });

      await db.insert(jobDescriptions).values({
        id: 'orphan-jd-1',
        label: 'Orphan JD',
        content: 'An orphaned job description.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archived: false,
        userId: null,
      });

      await backfillOrphanedData('user-1');

      // Check no null userId rows remain
      const nullBankRows = await db
        .select()
        .from(experienceBank)
        .where(isNull(experienceBank.userId));
      expect(nullBankRows).toHaveLength(0);

      const nullJdRows = await db
        .select()
        .from(jobDescriptions)
        .where(isNull(jobDescriptions.userId));
      expect(nullJdRows).toHaveLength(0);
    });
  });
});
