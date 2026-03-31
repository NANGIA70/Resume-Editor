/**
 * Cover letter data access layer.
 *
 * Provides CRUD operations for cover letters using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 */
import { eq, and, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { coverLetters } from './schema';
import type { CreateCoverLetterInput, UpdateCoverLetterInput } from './cover-letter-schema';
import type { CoverLetterRow } from '@/types/lineage';

export const coverLetterRepository = {
  /**
   * Create a new cover letter for a user. Generates ID and timestamps.
   */
  async create(userId: string, input: CreateCoverLetterInput): Promise<CoverLetterRow> {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    const row = {
      id,
      userId,
      resumeId: input.resumeId,
      jdId: input.jdId ?? null,
      format: input.format,
      content: input.content,
      latexContent: input.latexContent ?? null,
      name: input.name,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(coverLetters).values(row);

    return row as CoverLetterRow;
  },

  /**
   * Find all cover letters for a user, ordered by updatedAt descending.
   */
  async findAll(userId: string): Promise<CoverLetterRow[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(coverLetters)
      .where(eq(coverLetters.userId, userId))
      .orderBy(desc(coverLetters.updatedAt));

    return rows as CoverLetterRow[];
  },

  /**
   * Find cover letters for a specific resume, scoped to user.
   */
  async findByResumeId(userId: string, resumeId: string): Promise<CoverLetterRow[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(coverLetters)
      .where(and(eq(coverLetters.userId, userId), eq(coverLetters.resumeId, resumeId)))
      .orderBy(desc(coverLetters.updatedAt));

    return rows as CoverLetterRow[];
  },

  /**
   * Find a single cover letter by ID, scoped to user.
   * Returns null if not found or belongs to different user.
   */
  async findById(userId: string, id: string): Promise<CoverLetterRow | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(coverLetters)
      .where(and(eq(coverLetters.id, id), eq(coverLetters.userId, userId)));

    if (rows.length === 0) return null;
    return rows[0] as CoverLetterRow;
  },

  /**
   * Update an existing cover letter, scoped to user.
   * Returns the updated cover letter or null if not found / not owned.
   */
  async update(
    userId: string,
    id: string,
    updates: UpdateCoverLetterInput
  ): Promise<CoverLetterRow | null> {
    const db = getDb();

    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updateData: Record<string, unknown> = { updatedAt: now };

    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.content !== undefined) updateData.content = updates.content;
    if (updates.latexContent !== undefined) updateData.latexContent = updates.latexContent;

    await db
      .update(coverLetters)
      .set(updateData)
      .where(eq(coverLetters.id, id));

    return this.findById(userId, id);
  },

  /**
   * Hard-delete a cover letter, scoped to user.
   * Returns true if deleted, false if not found / not owned.
   */
  async remove(userId: string, id: string): Promise<boolean> {
    const existing = await this.findById(userId, id);
    if (!existing) return false;

    const db = getDb();
    await db
      .delete(coverLetters)
      .where(eq(coverLetters.id, id));

    return true;
  },
};
