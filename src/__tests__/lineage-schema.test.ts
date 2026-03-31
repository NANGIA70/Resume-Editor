/**
 * Lineage Schema Tests
 *
 * Validates that the schema migration applied correctly:
 * - resumes table has parentResumeId, sourceJdId, archivedAt columns
 * - cover_letters table exists and accepts inserts
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb, getDb } from '@/lib/db/index';
import { resumes, coverLetters } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

describe('lineage schema migration', () => {
  beforeEach(() => {
    initDb(':memory:');
  });

  afterEach(() => {
    closeDb();
  });

  it('resumes table accepts parentResumeId, sourceJdId, archivedAt columns', async () => {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    await db.insert(resumes).values({
      id,
      userId: 'user-1',
      name: 'Tailored Resume',
      documentJson: '{}',
      parentResumeId: 'parent-123',
      sourceJdId: 'jd-456',
      archivedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const rows = await db
      .select()
      .from(resumes)
      .where(eq(resumes.id, id));

    expect(rows).toHaveLength(1);
    expect(rows[0].parentResumeId).toBe('parent-123');
    expect(rows[0].sourceJdId).toBe('jd-456');
    expect(rows[0].archivedAt).toBe(now);
  });

  it('resumes table allows null for lineage columns (root resume)', async () => {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    await db.insert(resumes).values({
      id,
      userId: 'user-1',
      name: 'Base Resume',
      documentJson: '{}',
      createdAt: now,
      updatedAt: now,
    });

    const rows = await db
      .select()
      .from(resumes)
      .where(eq(resumes.id, id));

    expect(rows).toHaveLength(1);
    expect(rows[0].parentResumeId).toBeNull();
    expect(rows[0].sourceJdId).toBeNull();
    expect(rows[0].archivedAt).toBeNull();
  });

  it('cover_letters table exists and accepts inserts with all required fields', async () => {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    await db.insert(coverLetters).values({
      id,
      userId: 'user-1',
      resumeId: 'resume-123',
      jdId: 'jd-456',
      format: 'table',
      content: JSON.stringify({ intro: 'Hello', rows: [] }),
      latexContent: '\\documentclass{article}',
      name: 'Cover Letter - Acme',
      createdAt: now,
      updatedAt: now,
    });

    const rows = await db
      .select()
      .from(coverLetters)
      .where(eq(coverLetters.id, id));

    expect(rows).toHaveLength(1);
    expect(rows[0].userId).toBe('user-1');
    expect(rows[0].resumeId).toBe('resume-123');
    expect(rows[0].format).toBe('table');
    expect(rows[0].name).toBe('Cover Letter - Acme');
  });

  it('cover_letters table allows null jdId and latexContent', async () => {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    await db.insert(coverLetters).values({
      id,
      userId: 'user-1',
      resumeId: 'resume-123',
      format: 'prose',
      content: '{"body": "Dear..."}',
      name: 'Cover Letter Draft',
      createdAt: now,
      updatedAt: now,
    });

    const rows = await db
      .select()
      .from(coverLetters)
      .where(eq(coverLetters.id, id));

    expect(rows).toHaveLength(1);
    expect(rows[0].jdId).toBeNull();
    expect(rows[0].latexContent).toBeNull();
  });
});
