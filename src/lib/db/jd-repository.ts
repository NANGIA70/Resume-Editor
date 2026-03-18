/**
 * Job description data access layer.
 *
 * Provides CRUD operations for job descriptions using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 * Implements analysis cache invalidation when content or keywords change.
 */
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { jobDescriptions } from './schema';
import type { JobDescription, JDAnalysis } from '@/types/job-description';
import type { UpdateJobDescriptionInput } from './jd-schema';

interface FindAllFilters {
  archived?: boolean;
}

export const jdRepository = {
  /**
   * Find all job descriptions for a user, optionally filtered by archived status.
   * By default, returns only non-archived JDs.
   */
  async findAll(userId: string, filters?: FindAllFilters): Promise<JobDescription[]> {
    const db = getDb();
    const conditions = [eq(jobDescriptions.userId, userId)];

    if (filters?.archived === true) {
      conditions.push(eq(jobDescriptions.archived, true));
    } else {
      conditions.push(eq(jobDescriptions.archived, false));
    }

    const whereClause =
      conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select()
      .from(jobDescriptions)
      .where(whereClause);

    return rows.map(deserializeRow);
  },

  /**
   * Find a single job description by ID, scoped to user.
   * Returns null if not found or belongs to different user.
   */
  async findById(userId: string, id: string): Promise<JobDescription | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(jobDescriptions)
      .where(and(eq(jobDescriptions.id, id), eq(jobDescriptions.userId, userId)));

    if (rows.length === 0) return null;
    return deserializeRow(rows[0]);
  },

  /**
   * Create a new job description for a user. Generates ID and timestamps.
   */
  async create(userId: string, input: {
    label: string;
    content: string;
    companyName?: string | null;
    roleTitle?: string | null;
    url?: string | null;
    archived?: boolean;
  }): Promise<JobDescription> {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    const row = {
      id,
      label: input.label,
      content: input.content,
      keywords: null as string[] | null,
      analysis: null as JDAnalysis | null,
      companyName: input.companyName ?? null,
      roleTitle: input.roleTitle ?? null,
      url: input.url ?? null,
      createdAt: now,
      updatedAt: now,
      archived: input.archived ?? false,
      userId,
    };

    await db.insert(jobDescriptions).values(row);

    return deserializeRow(row);
  },

  /**
   * Update an existing job description, scoped to user.
   * If content or keywords change, analysis is invalidated (set to null).
   * Returns the updated JD or null if not found / not owned.
   */
  async update(
    userId: string,
    id: string,
    updates: UpdateJobDescriptionInput
  ): Promise<JobDescription | null> {
    const db = getDb();

    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const updateData: Record<string, unknown> = { updatedAt: now };

    // Track whether we need to invalidate analysis cache
    let invalidateAnalysis = false;

    if (updates.label !== undefined) updateData.label = updates.label;
    if (updates.content !== undefined) {
      updateData.content = updates.content;
      if (updates.content !== existing.content) {
        invalidateAnalysis = true;
      }
    }
    if (updates.keywords !== undefined) {
      updateData.keywords = updates.keywords;
      // Do NOT invalidate analysis on keyword edits -- analysis is based on JD content,
      // and user keyword edits are intentional overrides of the extracted keywords
    }
    if (updates.companyName !== undefined) updateData.companyName = updates.companyName;
    if (updates.roleTitle !== undefined) updateData.roleTitle = updates.roleTitle;
    if (updates.url !== undefined) updateData.url = updates.url;

    // Invalidate cached analysis if content or keywords changed
    if (invalidateAnalysis) {
      updateData.analysis = null;
    }

    await db
      .update(jobDescriptions)
      .set(updateData)
      .where(eq(jobDescriptions.id, id));

    return this.findById(userId, id);
  },

  /**
   * Soft-delete a JD by setting archived=true, scoped to user.
   */
  async archive(userId: string, id: string): Promise<JobDescription | null> {
    const db = getDb();

    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();

    await db
      .update(jobDescriptions)
      .set({ archived: true, updatedAt: now })
      .where(eq(jobDescriptions.id, id));

    return this.findById(userId, id);
  },

  /**
   * Store a Claude analysis result and extracted keywords for a JD, scoped to user.
   * Used after AI analysis completes.
   */
  async updateAnalysis(
    userId: string,
    id: string,
    analysis: JDAnalysis,
    keywords: string[]
  ): Promise<JobDescription | null> {
    const db = getDb();

    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();

    await db
      .update(jobDescriptions)
      .set({
        analysis,
        keywords,
        updatedAt: now,
      })
      .where(eq(jobDescriptions.id, id));

    return this.findById(userId, id);
  },
};

/**
 * Deserialize a database row into a JobDescription.
 */
function deserializeRow(row: Record<string, unknown>): JobDescription {
  return {
    id: row.id as string,
    label: row.label as string,
    content: row.content as string,
    keywords: (row.keywords as string[] | null) ?? null,
    analysis: (row.analysis as JDAnalysis | null) ?? null,
    companyName: (row.companyName as string | null) ?? null,
    roleTitle: (row.roleTitle as string | null) ?? null,
    url: (row.url as string | null) ?? null,
    createdAt: row.createdAt as string,
    updatedAt: row.updatedAt as string,
    archived: row.archived as boolean,
  };
}
