/**
 * Application Repository Tests
 *
 * Tests CRUD operations, status transitions, and timeline events
 * against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 * All repository methods require userId as first parameter.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb } from '@/lib/db/index';
import { applicationRepository } from '@/lib/db/application-repository';
import {
  createApplicationSchema,
  updateStatusSchema,
} from '@/lib/db/application-schema';
import type { CreateApplicationInput } from '@/lib/db/application-schema';

const TEST_USER = 'test-user-1';
const OTHER_USER = 'test-user-2';

function makeApp(
  overrides?: Partial<CreateApplicationInput>
): CreateApplicationInput {
  return {
    companyName: 'Acme Corp',
    roleTitle: 'Software Engineer',
    ...overrides,
  };
}

describe('applicationRepository', () => {
  beforeEach(() => {
    initDb(':memory:');
  });

  afterEach(() => {
    closeDb();
  });

  describe('create', () => {
    it('inserts an application and returns it with id, timestamps set', async () => {
      const input = makeApp();
      const result = await applicationRepository.create(TEST_USER, input);

      expect(result.id).toBeDefined();
      expect(result.id.length).toBeGreaterThan(0);
      expect(result.companyName).toBe('Acme Corp');
      expect(result.roleTitle).toBe('Software Engineer');
      expect(result.status).toBe('saved');
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.userId).toBe(TEST_USER);
    });

    it('generates unique IDs for different applications', async () => {
      const a1 = await applicationRepository.create(
        TEST_USER,
        makeApp({ companyName: 'Company A' })
      );
      const a2 = await applicationRepository.create(
        TEST_USER,
        makeApp({ companyName: 'Company B' })
      );

      expect(a1.id).not.toBe(a2.id);
    });

    it('stores resumeId and jdId when provided', async () => {
      const result = await applicationRepository.create(
        TEST_USER,
        makeApp({ resumeId: 'res-1', jdId: 'jd-1' })
      );

      expect(result.resumeId).toBe('res-1');
      expect(result.jdId).toBe('jd-1');
    });

    it('stores nulls for optional resumeId/jdId when not provided', async () => {
      const result = await applicationRepository.create(TEST_USER, makeApp());

      expect(result.resumeId).toBeNull();
      expect(result.jdId).toBeNull();
    });

    it('creates an initial application event with fromStatus null', async () => {
      const app = await applicationRepository.create(TEST_USER, makeApp());
      const events = await applicationRepository.getEvents(TEST_USER, app.id);

      expect(events).toHaveLength(1);
      expect(events[0].fromStatus).toBeNull();
      expect(events[0].toStatus).toBe('saved');
      expect(events[0].applicationId).toBe(app.id);
    });
  });

  describe('findAllByUser', () => {
    it('returns only applications belonging to the given userId, ordered by updatedAt desc', async () => {
      await applicationRepository.create(
        TEST_USER,
        makeApp({ companyName: 'Older' })
      );
      // Small delay to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 10));
      await applicationRepository.create(
        TEST_USER,
        makeApp({ companyName: 'Newer' })
      );

      const results = await applicationRepository.findAllByUser(TEST_USER);

      expect(results).toHaveLength(2);
      expect(results[0].companyName).toBe('Newer');
      expect(results[1].companyName).toBe('Older');
    });

    it('does not return applications belonging to other users', async () => {
      await applicationRepository.create(
        TEST_USER,
        makeApp({ companyName: 'My App' })
      );
      await applicationRepository.create(
        OTHER_USER,
        makeApp({ companyName: 'Other App' })
      );

      const results = await applicationRepository.findAllByUser(TEST_USER);

      expect(results).toHaveLength(1);
      expect(results[0].companyName).toBe('My App');
    });
  });

  describe('findById', () => {
    it('returns a single application by id', async () => {
      const created = await applicationRepository.create(TEST_USER, makeApp());
      const found = await applicationRepository.findById(TEST_USER, created.id);

      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.companyName).toBe('Acme Corp');
    });

    it('returns null if not found', async () => {
      const found = await applicationRepository.findById(
        TEST_USER,
        'nonexistent-id'
      );
      expect(found).toBeNull();
    });

    it('returns null if application belongs to different user (userId scoping)', async () => {
      const created = await applicationRepository.create(
        OTHER_USER,
        makeApp()
      );
      const found = await applicationRepository.findById(
        TEST_USER,
        created.id
      );
      expect(found).toBeNull();
    });
  });

  describe('update', () => {
    it('modifies companyName, roleTitle, notes fields and sets updatedAt', async () => {
      const created = await applicationRepository.create(TEST_USER, makeApp());

      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await applicationRepository.update(
        TEST_USER,
        created.id,
        {
          companyName: 'New Company',
          roleTitle: 'Senior Engineer',
          notes: 'Great opportunity',
        }
      );

      expect(updated).not.toBeNull();
      expect(updated!.companyName).toBe('New Company');
      expect(updated!.roleTitle).toBe('Senior Engineer');
      expect(updated!.notes).toBe('Great opportunity');
      expect(updated!.updatedAt).not.toBe(created.updatedAt);
    });

    it('returns null for non-existent id', async () => {
      const result = await applicationRepository.update(
        TEST_USER,
        'nonexistent',
        { companyName: 'Test' }
      );
      expect(result).toBeNull();
    });

    it('returns null when trying to update another user application', async () => {
      const created = await applicationRepository.create(
        OTHER_USER,
        makeApp()
      );
      const result = await applicationRepository.update(
        TEST_USER,
        created.id,
        { companyName: 'Hack' }
      );
      expect(result).toBeNull();
    });

    it('preserves unchanged fields', async () => {
      const created = await applicationRepository.create(
        TEST_USER,
        makeApp({ matchScore: 85, resumeId: 'res-1' })
      );
      const updated = await applicationRepository.update(
        TEST_USER,
        created.id,
        { companyName: 'New Name' }
      );

      expect(updated!.matchScore).toBe(85);
      expect(updated!.resumeId).toBe('res-1');
      expect(updated!.roleTitle).toBe('Software Engineer');
    });
  });

  describe('updateStatus', () => {
    it('changes status, updates sortOrder, creates an applicationEvent', async () => {
      const created = await applicationRepository.create(TEST_USER, makeApp());

      await new Promise((resolve) => setTimeout(resolve, 10));

      const updated = await applicationRepository.updateStatus(
        TEST_USER,
        created.id,
        'applied',
        1
      );

      expect(updated).not.toBeNull();
      expect(updated!.status).toBe('applied');
      expect(updated!.sortOrder).toBe(1);
      expect(updated!.updatedAt).not.toBe(created.updatedAt);

      // Check that a timeline event was created
      const events = await applicationRepository.getEvents(
        TEST_USER,
        created.id
      );
      // Initial creation event + status change event
      expect(events).toHaveLength(2);
      expect(events[1].fromStatus).toBe('saved');
      expect(events[1].toStatus).toBe('applied');
    });

    it('returns null for non-existent or wrong-user application', async () => {
      const result = await applicationRepository.updateStatus(
        TEST_USER,
        'nonexistent',
        'applied',
        0
      );
      expect(result).toBeNull();

      const created = await applicationRepository.create(
        OTHER_USER,
        makeApp()
      );
      const result2 = await applicationRepository.updateStatus(
        TEST_USER,
        created.id,
        'applied',
        0
      );
      expect(result2).toBeNull();
    });
  });

  describe('remove', () => {
    it('hard-deletes the application and returns true', async () => {
      const created = await applicationRepository.create(TEST_USER, makeApp());
      const result = await applicationRepository.remove(
        TEST_USER,
        created.id
      );

      expect(result).toBe(true);

      // Verify it is gone
      const found = await applicationRepository.findById(
        TEST_USER,
        created.id
      );
      expect(found).toBeNull();
    });

    it('returns false for non-existent id', async () => {
      const result = await applicationRepository.remove(
        TEST_USER,
        'nonexistent'
      );
      expect(result).toBe(false);
    });

    it('returns false for wrong user', async () => {
      const created = await applicationRepository.create(
        OTHER_USER,
        makeApp()
      );
      const result = await applicationRepository.remove(
        TEST_USER,
        created.id
      );
      expect(result).toBe(false);
    });

    it('also deletes associated timeline events', async () => {
      const created = await applicationRepository.create(TEST_USER, makeApp());
      // Create a status change to add another event
      await applicationRepository.updateStatus(
        TEST_USER,
        created.id,
        'applied',
        0
      );

      await applicationRepository.remove(TEST_USER, created.id);

      // Events should be gone too (we can try getEvents on the deleted app)
      const events = await applicationRepository.getEvents(
        TEST_USER,
        created.id
      );
      expect(events).toHaveLength(0);
    });
  });

  describe('getEvents', () => {
    it('returns all timeline events ordered by occurredAt ascending', async () => {
      const app = await applicationRepository.create(TEST_USER, makeApp());

      await new Promise((resolve) => setTimeout(resolve, 10));
      await applicationRepository.updateStatus(
        TEST_USER,
        app.id,
        'applied',
        0
      );

      await new Promise((resolve) => setTimeout(resolve, 10));
      await applicationRepository.updateStatus(
        TEST_USER,
        app.id,
        'phone_screen',
        0
      );

      const events = await applicationRepository.getEvents(
        TEST_USER,
        app.id
      );

      expect(events).toHaveLength(3);
      // Should be in ascending order
      expect(events[0].toStatus).toBe('saved');
      expect(events[1].toStatus).toBe('applied');
      expect(events[2].toStatus).toBe('phone_screen');
    });

    it('returns empty array for non-existent application', async () => {
      const events = await applicationRepository.getEvents(
        TEST_USER,
        'nonexistent'
      );
      expect(events).toHaveLength(0);
    });
  });

  describe('updateEventDate', () => {
    it('changes the occurredAt of a timeline event', async () => {
      const app = await applicationRepository.create(TEST_USER, makeApp());
      const events = await applicationRepository.getEvents(
        TEST_USER,
        app.id
      );
      const eventId = events[0].id;

      const newDate = '2026-01-15T12:00:00.000Z';
      const updated = await applicationRepository.updateEventDate(
        TEST_USER,
        app.id,
        eventId,
        newDate
      );

      expect(updated).not.toBeNull();
      expect(updated!.occurredAt).toBe(newDate);
    });

    it('returns null for non-existent event', async () => {
      const app = await applicationRepository.create(TEST_USER, makeApp());
      const result = await applicationRepository.updateEventDate(
        TEST_USER,
        app.id,
        'nonexistent-event',
        '2026-01-15T12:00:00.000Z'
      );
      expect(result).toBeNull();
    });
  });

  describe('Zod validation', () => {
    it('createApplicationSchema rejects missing companyName', () => {
      const result = createApplicationSchema.safeParse({
        roleTitle: 'Engineer',
      });
      expect(result.success).toBe(false);
    });

    it('createApplicationSchema rejects empty companyName', () => {
      const result = createApplicationSchema.safeParse({
        companyName: '',
        roleTitle: 'Engineer',
      });
      expect(result.success).toBe(false);
    });

    it('createApplicationSchema rejects companyName longer than 200 chars', () => {
      const result = createApplicationSchema.safeParse({
        companyName: 'a'.repeat(201),
        roleTitle: 'Engineer',
      });
      expect(result.success).toBe(false);
    });

    it('createApplicationSchema accepts a valid application', () => {
      const result = createApplicationSchema.safeParse({
        companyName: 'Acme Corp',
        roleTitle: 'Software Engineer',
      });
      expect(result.success).toBe(true);
    });

    it('createApplicationSchema accepts optional fields', () => {
      const result = createApplicationSchema.safeParse({
        companyName: 'Acme Corp',
        roleTitle: 'Software Engineer',
        resumeId: 'res-1',
        jdId: 'jd-1',
        matchScore: 85,
        notes: 'Great opportunity',
      });
      expect(result.success).toBe(true);
    });

    it('createApplicationSchema rejects matchScore outside 0-100', () => {
      const r1 = createApplicationSchema.safeParse({
        companyName: 'Acme',
        roleTitle: 'Engineer',
        matchScore: 101,
      });
      expect(r1.success).toBe(false);

      const r2 = createApplicationSchema.safeParse({
        companyName: 'Acme',
        roleTitle: 'Engineer',
        matchScore: -1,
      });
      expect(r2.success).toBe(false);
    });

    it('updateStatusSchema validates status (enum of 6 values) and sortOrder (integer >= 0)', () => {
      const valid = updateStatusSchema.safeParse({
        status: 'applied',
        sortOrder: 0,
      });
      expect(valid.success).toBe(true);

      const invalidStatus = updateStatusSchema.safeParse({
        status: 'invalid_status',
        sortOrder: 0,
      });
      expect(invalidStatus.success).toBe(false);

      const negativeSortOrder = updateStatusSchema.safeParse({
        status: 'applied',
        sortOrder: -1,
      });
      expect(negativeSortOrder.success).toBe(false);
    });
  });
});
