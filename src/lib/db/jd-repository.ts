/**
 * Job description data access layer.
 *
 * Provides CRUD operations for job descriptions using Drizzle ORM.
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
   * Find all job descriptions, optionally filtered by archived status.
   * By default, returns only non-archived JDs.
   */
  async findAll(filters?: FindAllFilters): Promise<JobDescription[]> {
    const db = getDb();
    const conditions = [];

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
   * Find a single job description by ID. Returns null if not found.
   */
  async findById(id: string): Promise<JobDescription | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(jobDescriptions)
      .where(eq(jobDescriptions.id, id));

    if (rows.length === 0) return null;
    return deserializeRow(rows[0]);
  },

  /**
   * Create a new job description. Generates ID and timestamps.
   */
  async create(input: {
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
    };

    await db.insert(jobDescriptions).values(row);

    return deserializeRow(row);
  },

  /**
   * Update an existing job description.
   * If content or keywords change, analysis is invalidated (set to null).
   * Returns the updated JD or null if not found.
   */
  async update(
    id: string,
    updates: UpdateJobDescriptionInput
  ): Promise<JobDescription | null> {
    const db = getDb();

    const existing = await this.findById(id);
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
      // Invalidate if keywords changed
      const existingKeywords = JSON.stringify(existing.keywords);
      const newKeywords = JSON.stringify(updates.keywords);
      if (existingKeywords !== newKeywords) {
        invalidateAnalysis = true;
      }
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

    return this.findById(id);
  },

  /**
   * Soft-delete a JD by setting archived=true.
   */
  async archive(id: string): Promise<JobDescription | null> {
    const db = getDb();

    const existing = await this.findById(id);
    if (!existing) return null;

    const now = new Date().toISOString();

    await db
      .update(jobDescriptions)
      .set({ archived: true, updatedAt: now })
      .where(eq(jobDescriptions.id, id));

    return this.findById(id);
  },

  /**
   * Store a Claude analysis result and extracted keywords for a JD.
   * Used after AI analysis completes.
   */
  async updateAnalysis(
    id: string,
    analysis: JDAnalysis,
    keywords: string[]
  ): Promise<JobDescription | null> {
    const db = getDb();

    const existing = await this.findById(id);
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

    return this.findById(id);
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
