/**
 * Resume data access layer.
 *
 * Provides CRUD operations for resumes using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 */
import { eq, and, desc, isNotNull, isNull, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { resumes, applications } from './schema';
import type { CreateResumeInput, UpdateResumeInput } from './resume-schema';

export interface ResumeRow {
  id: string;
  userId: string;
  name: string;
  documentJson: string;
  atsScore: number | null;
  templateId: string | null;
  parentResumeId: string | null;
  sourceJdId: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const resumeRepository = {
  /**
   * Find all resumes for a user, ordered by updatedAt descending.
   * Runs lazy auto-archive check for stale children on each fetch.
   */
  async findAll(userId: string): Promise<ResumeRow[]> {
    // Lazy auto-archive: mark stale children linked to rejected apps (30+ days)
    await this.autoArchiveStale(userId);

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
      parentResumeId: input.parentResumeId ?? null,
      sourceJdId: input.sourceJdId ?? null,
      archivedAt: input.archivedAt ?? null,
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
    if (updates.archivedAt !== undefined) updateData.archivedAt = updates.archivedAt;

    await db
      .update(resumes)
      .set(updateData)
      .where(eq(resumes.id, id));

    return this.findById(userId, id);
  },

  /**
   * Hard-delete a resume, scoped to user.
   * Returns true if deleted, false if not found / not owned.
   * Delete is blocked when resume has children (returns false).
   */
  async remove(userId: string, id: string): Promise<boolean> {
    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return false;

    // Block delete if resume has children
    if (await this.hasChildren(userId, id)) return false;

    const db = getDb();
    await db
      .delete(resumes)
      .where(eq(resumes.id, id));

    return true;
  },

  /**
   * Find direct children of a resume, scoped to user.
   */
  async findChildren(userId: string, parentId: string): Promise<ResumeRow[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.userId, userId), eq(resumes.parentResumeId, parentId)))
      .orderBy(desc(resumes.updatedAt));

    return rows as ResumeRow[];
  },

  /**
   * Check if a resume has any children, scoped to user.
   */
  async hasChildren(userId: string, id: string): Promise<boolean> {
    const children = await this.findChildren(userId, id);
    return children.length > 0;
  },

  /**
   * Walk up the parent chain to find the root ancestor (parentResumeId=null).
   * Returns the resume itself if it has no parent.
   */
  async findRootAncestor(userId: string, id: string): Promise<ResumeRow | null> {
    let current = await this.findById(userId, id);
    while (current?.parentResumeId) {
      current = await this.findById(userId, current.parentResumeId);
    }
    return current;
  },

  /**
   * Clone a resume as a child for tailoring.
   * Sets parentResumeId and sourceJdId on the new child.
   * Returns null if parent not found.
   */
  async cloneForTailoring(
    userId: string,
    parentId: string,
    jdId: string,
    childName: string
  ): Promise<ResumeRow | null> {
    const parent = await this.findById(userId, parentId);
    if (!parent) return null;

    return this.create(userId, {
      name: childName,
      documentJson: parent.documentJson,
      atsScore: parent.atsScore ?? undefined,
      templateId: parent.templateId ?? undefined,
      parentResumeId: parentId,
      sourceJdId: jdId,
    });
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

  /**
   * Archive a resume (set archivedAt to now), scoped to user.
   */
  async archive(userId: string, id: string): Promise<ResumeRow | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    return this.update(userId, id, { archivedAt: new Date().toISOString() });
  },

  /**
   * Unarchive a resume (clear archivedAt), scoped to user.
   */
  async unarchive(userId: string, id: string): Promise<ResumeRow | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    return this.update(userId, id, { archivedAt: null });
  },

  /**
   * Auto-archive stale children linked to rejected applications (30+ days old).
   * Scoped to 'rejected' status only (no 'withdrawn' status in schema).
   * This is a lazy check called from findAll().
   */
  async autoArchiveStale(userId: string): Promise<void> {
    const db = getDb();
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    // Find child resumes that:
    // 1. Have a parent (parentResumeId IS NOT NULL)
    // 2. Are NOT already archived (archivedAt IS NULL)
    // 3. Are linked to an application with status='rejected' that was updated > 30 days ago
    try {
      const staleChildren = await db
        .select({ resumeId: resumes.id })
        .from(resumes)
        .innerJoin(applications, eq(applications.resumeId, resumes.id))
        .where(
          and(
            eq(resumes.userId, userId),
            isNotNull(resumes.parentResumeId),
            isNull(resumes.archivedAt),
            eq(applications.status, 'rejected'),
            sql`${applications.updatedAt} < ${thirtyDaysAgo}`
          )
        );

      if (staleChildren.length === 0) return;

      const archiveTime = now.toISOString();
      for (const { resumeId } of staleChildren) {
        await db
          .update(resumes)
          .set({ archivedAt: archiveTime, updatedAt: archiveTime })
          .where(eq(resumes.id, resumeId));
      }
    } catch (error) {
      // Auto-archive is non-critical; log and continue
      console.error('[resume-repository] autoArchiveStale error:', error);
    }
  },
};
