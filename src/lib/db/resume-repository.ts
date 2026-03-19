/**
 * Resume data access layer.
 *
 * Provides CRUD operations for resumes using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 */
import { eq, and, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { resumes } from './schema';
import type { CreateResumeInput, UpdateResumeInput } from './resume-schema';

export interface ResumeRow {
  id: string;
  userId: string;
  name: string;
  documentJson: string;
  atsScore: number | null;
  templateId: string | null;
  createdAt: string;
  updatedAt: string;
}

export const resumeRepository = {
  /**
   * Find all resumes for a user, ordered by updatedAt descending.
   */
  async findAll(userId: string): Promise<ResumeRow[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(desc(resumes.updatedAt));

    return rows as ResumeRow[];
  },

  /**
   * Find a single resume by ID, scoped to user.
   * Returns null if not found or belongs to different user.
   */
  async findById(userId: string, id: string): Promise<ResumeRow | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, userId)));

    if (rows.length === 0) return null;
    return rows[0] as ResumeRow;
  },

  /**
   * Create a new resume for a user. Generates ID and timestamps.
   */
  async create(userId: string, input: CreateResumeInput): Promise<ResumeRow> {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    const row: ResumeRow = {
      id,
      userId,
      name: input.name,
      documentJson: input.documentJson,
      atsScore: input.atsScore ?? null,
      templateId: input.templateId ?? null,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(resumes).values(row);

    return row;
  },

  /**
   * Update an existing resume, scoped to user.
   * Returns the updated resume or null if not found / not owned.
   */
  async update(
    userId: string,
    id: string,
    updates: UpdateResumeInput
  ): Promise<ResumeRow | null> {
    const db = getDb();

    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();

    const updateData: Record<string, unknown> = { updatedAt: now };

    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.documentJson !== undefined) updateData.documentJson = updates.documentJson;
    if (updates.atsScore !== undefined) updateData.atsScore = updates.atsScore;
    if (updates.templateId !== undefined) updateData.templateId = updates.templateId;

    await db
      .update(resumes)
      .set(updateData)
      .where(eq(resumes.id, id));

    return this.findById(userId, id);
  },

  /**
   * Hard-delete a resume, scoped to user.
   * Returns true if deleted, false if not found / not owned.
   */
  async remove(userId: string, id: string): Promise<boolean> {
    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return false;

    const db = getDb();
    await db
      .delete(resumes)
      .where(eq(resumes.id, id));

    return true;
  },

  /**
   * Duplicate a resume for a user. Creates a copy with " (Copy)" suffix on name.
   * Returns null if source not found / not owned.
   */
  async duplicate(userId: string, id: string): Promise<ResumeRow | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    return this.create(userId, {
      name: existing.name + ' (Copy)',
      documentJson: existing.documentJson,
      atsScore: existing.atsScore ?? undefined,
      templateId: existing.templateId ?? undefined,
    });
  },
};
