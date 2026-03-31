/**
 * Resume Repository Tests
 *
 * Tests CRUD operations against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 * All repository methods require userId as first parameter.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb } from '@/lib/db/index';
import { resumeRepository } from '@/lib/db/resume-repository';
import { createResumeSchema } from '@/lib/db/resume-schema';
import type { CreateResumeInput } from '@/lib/db/resume-schema';

const TEST_USER = 'test-user-1';
const OTHER_USER = 'test-user-2';

function makeResume(overrides?: Partial<CreateResumeInput>): CreateResumeInput {
  return {
    name: 'My Resume',
    documentJson: JSON.stringify({ id: 'doc-1', sections: [] }),
    ...overrides,
  };
}

describe('resumeRepository', () => {
  beforeEach(() => {
    initDb(':memory:');
  });

  afterEach(() => {
    closeDb();
  });

  describe('create', () => {
    it('inserts a resume and returns it with id, createdAt, updatedAt set', async () => {
      const input = makeResume();
      const result = await resumeRepository.create(TEST_USER, input);

      expect(result.id).toBeDefined();
      expect(result.id.length).toBeGreaterThan(0);
      expect(result.name).toBe('My Resume');
      expect(result.documentJson).toBe(input.documentJson);
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.userId).toBe(TEST_USER);
    });

    it('generates unique IDs for different resumes', async () => {
      const r1 = await resumeRepository.create(TEST_USER, makeResume({ name: 'Resume 1' }));
      const r2 = await resumeRepository.create(TEST_USER, makeResume({ name: 'Resume 2' }));

      expect(r1.id).not.toBe(r2.id);
    });

    it('stores atsScore and templateId when provided', async () => {
      const result = await resumeRepository.create(TEST_USER, makeResume({
        atsScore: 85,
        templateId: 'tmpl-1',
      }));

      expect(result.atsScore).toBe(85);
      expect(result.templateId).toBe('tmpl-1');
    });
  });

  describe('findAll', () => {
    it('returns all resumes for a user ordered by updatedAt desc', async () => {
      await resumeRepository.create(TEST_USER, makeResume({ name: 'Older' }));
      // Small delay to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 10));
      await resumeRepository.create(TEST_USER, makeResume({ name: 'Newer' }));

      const results = await resumeRepository.findAll(TEST_USER);

      expect(results).toHaveLength(2);
      expect(results[0].name).toBe('Newer');
      expect(results[1].name).toBe('Older');
    });

    it('does not return resumes belonging to other users', async () => {
      await resumeRepository.create(TEST_USER, makeResume({ name: 'My Resume' }));
      await resumeRepository.create(OTHER_USER, makeResume({ name: 'Other Resume' }));

      const results = await resumeRepository.findAll(TEST_USER);

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('My Resume');
    });
  });

  describe('findById', () => {
    it('returns a single resume by id', async () => {
      const created = await resumeRepository.create(TEST_USER, makeResume());
      const found = await resumeRepository.findById(TEST_USER, created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.name).toBe('My Resume');
    });

    it('returns null if not found', async () => {
      const found = await resumeRepository.findById(TEST_USER, 'nonexistent-id');
      expect(found).toBeNull();
    });

    it('returns null if resume belongs to another user', async () => {
      const created = await resumeRepository.create(OTHER_USER, makeResume());
      const found = await resumeRepository.findById(TEST_USER, created.id);
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('modifies fields and updates updatedAt timestamp', async () => {
      const created = await resumeRepository.create(TEST_USER, makeResume());

      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await resumeRepository.update(TEST_USER, created.id, {
        name: 'Updated Resume',
      });

      expect(updated).not.toBeNull();
      expect(updated!.name).toBe('Updated Resume');
      expect(updated!.updatedAt).not.toBe(created.updatedAt);
    });

    it('returns null for non-existent id', async () => {
      const result = await resumeRepository.update(TEST_USER, 'nonexistent', { name: 'Test' });
      expect(result).toBeNull();
    });

    it('returns null when trying to update another user resume', async () => {
      const created = await resumeRepository.create(OTHER_USER, makeResume());
      const result = await resumeRepository.update(TEST_USER, created.id, { name: 'Hack' });
      expect(result).toBeNull();
    });

    it('preserves unchanged fields', async () => {
      const created = await resumeRepository.create(TEST_USER, makeResume({
        atsScore: 90,
        templateId: 'tmpl-1',
      }));
      const updated = await resumeRepository.update(TEST_USER, created.id, {
        name: 'New Name',
      });

      expect(updated!.atsScore).toBe(90);
      expect(updated!.templateId).toBe('tmpl-1');
      expect(updated!.documentJson).toBe(created.documentJson);
    });
  });

  describe('remove', () => {
    it('hard-deletes a resume and returns true', async () => {
      const created = await resumeRepository.create(TEST_USER, makeResume());
      const result = await resumeRepository.remove(TEST_USER, created.id);

      expect(result).toBe(true);

      // Verify it is gone
      const found = await resumeRepository.findById(TEST_USER, created.id);
      expect(found).toBeNull();
    });

    it('returns false for non-existent id', async () => {
      const result = await resumeRepository.remove(TEST_USER, 'nonexistent');
      expect(result).toBe(false);
    });

    it('returns false when trying to delete another user resume', async () => {
      const created = await resumeRepository.create(OTHER_USER, makeResume());
      const result = await resumeRepository.remove(TEST_USER, created.id);
      expect(result).toBe(false);
    });
  });

  describe('duplicate', () => {
    it('creates a copy with " (Copy)" suffix on name', async () => {
      const created = await resumeRepository.create(TEST_USER, makeResume({
        name: 'Original',
        atsScore: 80,
      }));
      const dup = await resumeRepository.duplicate(TEST_USER, created.id);

      expect(dup).not.toBeNull();
      expect(dup!.id).not.toBe(created.id);
      expect(dup!.name).toBe('Original (Copy)');
      expect(dup!.documentJson).toBe(created.documentJson);
      expect(dup!.atsScore).toBe(80);
    });

    it('returns null for non-existent id', async () => {
      const result = await resumeRepository.duplicate(TEST_USER, 'nonexistent');
      expect(result).toBeNull();
    });

    it('returns null when trying to duplicate another user resume', async () => {
      const created = await resumeRepository.create(OTHER_USER, makeResume());
      const result = await resumeRepository.duplicate(TEST_USER, created.id);
      expect(result).toBeNull();
    });
  });

  describe('lineage: findChildren', () => {
    it('returns only direct children of a parent', async () => {
      const parent = await resumeRepository.create(TEST_USER, makeResume({ name: 'Parent' }));
      await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Child 1' }),
        parentResumeId: parent.id,
      });
      await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Child 2' }),
        parentResumeId: parent.id,
      });
      // Another root resume (not a child)
      await resumeRepository.create(TEST_USER, makeResume({ name: 'Other Root' }));

      const children = await resumeRepository.findChildren(TEST_USER, parent.id);

      expect(children).toHaveLength(2);
      expect(children.map((c) => c.name)).toContain('Child 1');
      expect(children.map((c) => c.name)).toContain('Child 2');
    });

    it('returns empty array for resumes with no children', async () => {
      const leaf = await resumeRepository.create(TEST_USER, makeResume({ name: 'Leaf' }));
      const children = await resumeRepository.findChildren(TEST_USER, leaf.id);
      expect(children).toEqual([]);
    });
  });

  describe('lineage: hasChildren', () => {
    it('returns true when children exist', async () => {
      const parent = await resumeRepository.create(TEST_USER, makeResume({ name: 'Parent' }));
      await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Child' }),
        parentResumeId: parent.id,
      });

      expect(await resumeRepository.hasChildren(TEST_USER, parent.id)).toBe(true);
    });

    it('returns false when no children exist', async () => {
      const leaf = await resumeRepository.create(TEST_USER, makeResume({ name: 'Leaf' }));
      expect(await resumeRepository.hasChildren(TEST_USER, leaf.id)).toBe(false);
    });
  });

  describe('lineage: findRootAncestor', () => {
    it('walks up to root (parentResumeId=null)', async () => {
      const root = await resumeRepository.create(TEST_USER, makeResume({ name: 'Root' }));
      const child = await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Child' }),
        parentResumeId: root.id,
      });
      const grandchild = await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Grandchild' }),
        parentResumeId: child.id,
      });

      const ancestor = await resumeRepository.findRootAncestor(TEST_USER, grandchild.id);
      expect(ancestor).not.toBeNull();
      expect(ancestor!.id).toBe(root.id);
    });

    it('returns the resume itself if it has no parent', async () => {
      const root = await resumeRepository.create(TEST_USER, makeResume({ name: 'Root' }));
      const ancestor = await resumeRepository.findRootAncestor(TEST_USER, root.id);
      expect(ancestor!.id).toBe(root.id);
    });
  });

  describe('lineage: cloneForTailoring', () => {
    it('creates child with correct parentResumeId and sourceJdId', async () => {
      const parent = await resumeRepository.create(TEST_USER, makeResume({
        name: 'Base Resume',
        atsScore: 75,
        templateId: 'classic',
      }));

      const child = await resumeRepository.cloneForTailoring(
        TEST_USER,
        parent.id,
        'jd-123',
        'Base Resume -- Acme SWE'
      );

      expect(child).not.toBeNull();
      expect(child!.parentResumeId).toBe(parent.id);
      expect(child!.sourceJdId).toBe('jd-123');
      expect(child!.name).toBe('Base Resume -- Acme SWE');
      expect(child!.documentJson).toBe(parent.documentJson);
      expect(child!.id).not.toBe(parent.id);
    });

    it('returns null if parent not found', async () => {
      const result = await resumeRepository.cloneForTailoring(
        TEST_USER,
        'nonexistent',
        'jd-1',
        'Child'
      );
      expect(result).toBeNull();
    });
  });

  describe('lineage: delete protection', () => {
    it('remove returns false when resume has children', async () => {
      const parent = await resumeRepository.create(TEST_USER, makeResume({ name: 'Parent' }));
      await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Child' }),
        parentResumeId: parent.id,
      });

      const result = await resumeRepository.remove(TEST_USER, parent.id);
      expect(result).toBe(false);

      // Parent still exists
      const found = await resumeRepository.findById(TEST_USER, parent.id);
      expect(found).not.toBeNull();
    });

    it('remove succeeds for leaf resumes (no children)', async () => {
      const leaf = await resumeRepository.create(TEST_USER, makeResume({ name: 'Leaf' }));
      const result = await resumeRepository.remove(TEST_USER, leaf.id);
      expect(result).toBe(true);
    });
  });

  describe('lineage: ResumeRow interface', () => {
    it('create stores and returns parentResumeId, sourceJdId, archivedAt', async () => {
      const parent = await resumeRepository.create(TEST_USER, makeResume({ name: 'Parent' }));
      const child = await resumeRepository.create(TEST_USER, {
        ...makeResume({ name: 'Child' }),
        parentResumeId: parent.id,
        sourceJdId: 'jd-abc',
      });

      expect(child.parentResumeId).toBe(parent.id);
      expect(child.sourceJdId).toBe('jd-abc');
      expect(child.archivedAt).toBeNull();
    });

    it('update can set archivedAt', async () => {
      const resume = await resumeRepository.create(TEST_USER, makeResume({ name: 'Test' }));
      const now = new Date().toISOString();
      const updated = await resumeRepository.update(TEST_USER, resume.id, {
        archivedAt: now,
      });

      expect(updated).not.toBeNull();
      expect(updated!.archivedAt).toBe(now);
    });
  });

  describe('Zod validation', () => {
    it('createResumeSchema rejects missing name', () => {
      const result = createResumeSchema.safeParse({
        documentJson: '{}',
      });
      expect(result.success).toBe(false);
    });

    it('createResumeSchema rejects empty name', () => {
      const result = createResumeSchema.safeParse({
        name: '',
        documentJson: '{}',
      });
      expect(result.success).toBe(false);
    });

    it('createResumeSchema rejects name longer than 200 chars', () => {
      const result = createResumeSchema.safeParse({
        name: 'a'.repeat(201),
        documentJson: '{}',
      });
      expect(result.success).toBe(false);
    });

    it('createResumeSchema accepts a valid resume', () => {
      const result = createResumeSchema.safeParse({
        name: 'My Resume',
        documentJson: JSON.stringify({ id: 'x', sections: [] }),
      });
      expect(result.success).toBe(true);
    });

    it('createResumeSchema accepts optional atsScore and templateId', () => {
      const result = createResumeSchema.safeParse({
        name: 'My Resume',
        documentJson: '{}',
        atsScore: 85,
        templateId: 'tmpl-1',
      });
      expect(result.success).toBe(true);
    });

    it('createResumeSchema rejects atsScore outside 0-100', () => {
      const r1 = createResumeSchema.safeParse({
        name: 'My Resume',
        documentJson: '{}',
        atsScore: 101,
      });
      expect(r1.success).toBe(false);

      const r2 = createResumeSchema.safeParse({
        name: 'My Resume',
        documentJson: '{}',
        atsScore: -1,
      });
      expect(r2.success).toBe(false);
    });
  });
});
