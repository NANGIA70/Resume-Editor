/**
 * Experience bank data access layer.
 *
 * Provides CRUD operations for experience bank entries using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 */
import { eq, and, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { experienceBank } from './schema';
import type { ExperienceBankEntry } from '@/types/experience-bank';
import type { CreateBankEntryInput, UpdateBankEntryInput } from './bank-schema';

interface FindAllFilters {
  category?: string;
  archived?: boolean;
}

export const bankRepository = {
  /**
   * Find all experience bank entries for a user, optionally filtered by category and archived status.
   * By default, returns only non-archived entries.
   */
  async findAll(userId: string, filters?: FindAllFilters): Promise<ExperienceBankEntry[]> {
    const db = getDb();
    const conditions = [eq(experienceBank.userId, userId)];

    // Default: only non-archived entries unless explicitly requesting archived
    if (filters?.archived === true) {
      conditions.push(eq(experienceBank.archived, true));
    } else if (filters?.archived !== true) {
      conditions.push(eq(experienceBank.archived, false));
    }

    if (filters?.category) {
      conditions.push(eq(experienceBank.category, filters.category));
    }

    const whereClause =
      conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select()
      .from(experienceBank)
      .where(whereClause);

    return rows.map(deserializeRow);
  },

  /**
   * Find a single experience bank entry by ID, scoped to user.
   * Returns null if not found or belongs to different user.
   */
  async findById(userId: string, id: string): Promise<ExperienceBankEntry | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(experienceBank)
      .where(and(eq(experienceBank.id, id), eq(experienceBank.userId, userId)));

    if (rows.length === 0) return null;
    return deserializeRow(rows[0]);
  },

  /**
   * Create a new experience bank entry for a user. Generates ID and timestamps.
   */
  async create(userId: string, entry: CreateBankEntryInput): Promise<ExperienceBankEntry> {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    const row = {
      id,
      category: entry.category,
      title: entry.title,
      organization: entry.organization ?? null,
      location: entry.location ?? null,
      startDate: entry.startDate ?? null,
      endDate: entry.endDate ?? null,
      url: entry.url ?? null,
      description: entry.description ?? null,
      bullets: entry.bullets as Array<{
        id: string;
        text: string;
        skills: string[];
      }>,
      skills: entry.skills as string[],
      relevanceContext: entry.relevanceContext ?? null,
      sourceResumeId: entry.sourceResumeId ?? null,
      createdAt: now,
      updatedAt: now,
      archived: entry.archived ?? false,
      userId,
    };

    await db.insert(experienceBank).values(row);

    return deserializeRow(row);
  },

  /**
   * Update an existing experience bank entry, scoped to user.
   * Returns the updated entry or null if not found / not owned.
   */
  async update(
    userId: string,
    id: string,
    updates: UpdateBankEntryInput
  ): Promise<ExperienceBankEntry | null> {
    const db = getDb();

    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();

    const updateData: Record<string, unknown> = { updatedAt: now };

    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.title !== undefined) updateData.title = updates.title;
    if (updates.organization !== undefined)
      updateData.organization = updates.organization;
    if (updates.location !== undefined) updateData.location = updates.location;
    if (updates.startDate !== undefined)
      updateData.startDate = updates.startDate;
    if (updates.endDate !== undefined) updateData.endDate = updates.endDate;
    if (updates.url !== undefined) updateData.url = updates.url;
    if (updates.description !== undefined)
      updateData.description = updates.description;
    if (updates.bullets !== undefined) updateData.bullets = updates.bullets;
    if (updates.skills !== undefined) updateData.skills = updates.skills;
    if (updates.relevanceContext !== undefined)
      updateData.relevanceContext = updates.relevanceContext;
    if (updates.sourceResumeId !== undefined)
      updateData.sourceResumeId = updates.sourceResumeId;
    if (updates.archived !== undefined) updateData.archived = updates.archived;

    await db
      .update(experienceBank)
      .set(updateData)
      .where(eq(experienceBank.id, id));

    return this.findById(userId, id);
  },

  /**
   * Soft-delete an entry by setting archived=true, scoped to user.
   */
  async archive(userId: string, id: string): Promise<ExperienceBankEntry | null> {
    return this.update(userId, id, { archived: true });
  },

  /**
   * Bulk-create multiple entries atomically within a transaction, for a user.
   */
  async bulkCreate(
    userId: string,
    entries: CreateBankEntryInput[]
  ): Promise<ExperienceBankEntry[]> {
    const db = getDb();
    const now = new Date().toISOString();

    const rows = entries.map((entry) => ({
      id: nanoid(),
      category: entry.category,
      title: entry.title,
      organization: entry.organization ?? null,
      location: entry.location ?? null,
      startDate: entry.startDate ?? null,
      endDate: entry.endDate ?? null,
      url: entry.url ?? null,
      description: entry.description ?? null,
      bullets: entry.bullets as Array<{
        id: string;
        text: string;
        skills: string[];
      }>,
      skills: entry.skills as string[],
      relevanceContext: entry.relevanceContext ?? null,
      sourceResumeId: entry.sourceResumeId ?? null,
      createdAt: now,
      updatedAt: now,
      archived: entry.archived ?? false,
      userId,
    }));

    // Use raw SQLite transaction for atomicity (better-sqlite3 is synchronous)
    const rawDb = (await import('./index')).getRawDb();
    if (!rawDb) throw new Error('Database not initialized');

    const insertStmt = rawDb.prepare(`
      INSERT INTO experience_bank (
        id, category, title, organization, location, start_date, end_date,
        url, description, bullets, skills, relevance_context, source_resume_id,
        created_at, updated_at, archived, user_id
      ) VALUES (
        @id, @category, @title, @organization, @location, @startDate, @endDate,
        @url, @description, @bullets, @skills, @relevanceContext, @sourceResumeId,
        @createdAt, @updatedAt, @archived, @userId
      )
    `);

    const insertAll = rawDb.transaction((items: typeof rows) => {
      for (const row of items) {
        insertStmt.run({
          ...row,
          bullets: JSON.stringify(row.bullets),
          skills: JSON.stringify(row.skills),
          archived: row.archived ? 1 : 0,
        });
      }
    });

    insertAll(rows);

    return rows.map(deserializeRow);
  },
};

/**
 * Deserialize a database row into an ExperienceBankEntry.
 * Handles JSON column parsing and nullable field mapping.
 */
function deserializeRow(row: Record<string, unknown>): ExperienceBankEntry {
  return {
    id: row.id as string,
    category: row.category as ExperienceBankEntry['category'],
    title: row.title as string,
    organization: (row.organization as string) || undefined,
    location: (row.location as string) || undefined,
    startDate: (row.startDate as string) || undefined,
    endDate: (row.endDate as string) || undefined,
    url: (row.url as string) || undefined,
    description: (row.description as string) || undefined,
    bullets: (row.bullets as ExperienceBankEntry['bullets']) || [],
    skills: (row.skills as string[]) || [],
    relevanceContext: (row.relevanceContext as string) || undefined,
    sourceResumeId: (row.sourceResumeId as string) || undefined,
    createdAt: row.createdAt as string,
    updatedAt: row.updatedAt as string,
    archived: row.archived as boolean,
  };
}
