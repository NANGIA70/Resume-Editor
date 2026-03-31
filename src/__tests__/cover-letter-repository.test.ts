/**
 * Cover Letter Repository Tests
 *
 * Tests CRUD operations for cover letters against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb } from '@/lib/db/index';
import { coverLetterRepository } from '@/lib/db/cover-letter-repository';
import type { CreateCoverLetterInput } from '@/lib/db/cover-letter-schema';

const TEST_USER = 'test-user-1';
const OTHER_USER = 'test-user-2';

function makeInput(overrides?: Partial<CreateCoverLetterInput>): CreateCoverLetterInput {
  return {
    resumeId: 'resume-1',
    format: 'table',
    content: JSON.stringify({ intro: 'Hello', rows: [] }),
    name: 'Cover Letter - Acme',
    ...overrides,
  };
}

describe('coverLetterRepository', () => {
  beforeEach(() => {
    initDb(':memory:');
  });

  afterEach(() => {
    closeDb();
  });

  describe('create', () => {
    it('inserts a cover letter and returns it with id and timestamps', async () => {
      const result = await coverLetterRepository.create(TEST_USER, makeInput());

      expect(result.id).toBeDefined();
      expect(result.userId).toBe(TEST_USER);
      expect(result.resumeId).toBe('resume-1');
      expect(result.format).toBe('table');
      expect(result.name).toBe('Cover Letter - Acme');
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
    });

    it('stores jdId and latexContent when provided', async () => {
      const result = await coverLetterRepository.create(TEST_USER, makeInput({
        jdId: 'jd-1',
        latexContent: '\\documentclass{article}',
      }));

      expect(result.jdId).toBe('jd-1');
      expect(result.latexContent).toBe('\\documentclass{article}');
    });
  });

  describe('findAll', () => {
    it('returns all cover letters for a user ordered by updatedAt desc', async () => {
      await coverLetterRepository.create(TEST_USER, makeInput({ name: 'Older' }));
      await new Promise((r) => setTimeout(r, 10));
      await coverLetterRepository.create(TEST_USER, makeInput({ name: 'Newer' }));

      const results = await coverLetterRepository.findAll(TEST_USER);

      expect(results).toHaveLength(2);
      expect(results[0].name).toBe('Newer');
      expect(results[1].name).toBe('Older');
    });

    it('does not return cover letters belonging to other users', async () => {
      await coverLetterRepository.create(TEST_USER, makeInput({ name: 'Mine' }));
      await coverLetterRepository.create(OTHER_USER, makeInput({ name: 'Theirs' }));

      const results = await coverLetterRepository.findAll(TEST_USER);

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Mine');
    });
  });

  describe('findByResumeId', () => {
    it('returns cover letters for a specific resume', async () => {
      await coverLetterRepository.create(TEST_USER, makeInput({ resumeId: 'r1', name: 'CL 1' }));
      await coverLetterRepository.create(TEST_USER, makeInput({ resumeId: 'r2', name: 'CL 2' }));

      const results = await coverLetterRepository.findByResumeId(TEST_USER, 'r1');

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('CL 1');
    });
  });

  describe('findById', () => {
    it('returns a single cover letter by id', async () => {
      const created = await coverLetterRepository.create(TEST_USER, makeInput());
      const found = await coverLetterRepository.findById(TEST_USER, created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
    });

    it('returns null if not found', async () => {
      const found = await coverLetterRepository.findById(TEST_USER, 'nonexistent');
      expect(found).toBeNull();
    });

    it('returns null if belongs to another user', async () => {
      const created = await coverLetterRepository.create(OTHER_USER, makeInput());
      const found = await coverLetterRepository.findById(TEST_USER, created.id);
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('updates content and name', async () => {
      const created = await coverLetterRepository.create(TEST_USER, makeInput());
      await new Promise((r) => setTimeout(r, 10));

      const updated = await coverLetterRepository.update(TEST_USER, created.id, {
        name: 'Updated Name',
        content: '{"body": "Updated"}',
      });

      expect(updated).not.toBeNull();
      expect(updated!.name).toBe('Updated Name');
      expect(updated!.content).toBe('{"body": "Updated"}');
      expect(updated!.updatedAt).not.toBe(created.updatedAt);
    });

    it('returns null for non-existent id', async () => {
      const result = await coverLetterRepository.update(TEST_USER, 'nonexistent', { name: 'X' });
      expect(result).toBeNull();
    });
  });

  describe('remove', () => {
    it('hard-deletes a cover letter and returns true', async () => {
      const created = await coverLetterRepository.create(TEST_USER, makeInput());
      const result = await coverLetterRepository.remove(TEST_USER, created.id);

      expect(result).toBe(true);

      const found = await coverLetterRepository.findById(TEST_USER, created.id);
      expect(found).toBeNull();
    });

    it('returns false for non-existent id', async () => {
      const result = await coverLetterRepository.remove(TEST_USER, 'nonexistent');
      expect(result).toBe(false);
    });

    it('returns false when trying to delete another user cover letter', async () => {
      const created = await coverLetterRepository.create(OTHER_USER, makeInput());
      const result = await coverLetterRepository.remove(TEST_USER, created.id);
      expect(result).toBe(false);
    });
  });
});
