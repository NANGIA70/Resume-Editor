/**
 * Application data access layer.
 *
 * Provides CRUD operations for applications and timeline events using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 */
import { eq, and, desc, asc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { applications, applicationEvents } from './schema';
import type { CreateApplicationInput, UpdateApplicationInput } from './application-schema';

export interface ApplicationRow {
  id: string;
  userId: string;
  companyName: string;
  roleTitle: string;
  status: string;
  resumeId: string | null;
  jdId: string | null;
  matchScore: number | null;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationEventRow {
  id: string;
  applicationId: string;
  fromStatus: string | null;
  toStatus: string;
  eventType: string;
  label: string | null;
  occurredAt: string;
  createdAt: string;
}

export const applicationRepository = {
  /**
   * Find all applications for a user, ordered by updatedAt descending.
   */
  async findAllByUser(userId: string): Promise<ApplicationRow[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId))
      .orderBy(desc(applications.updatedAt));

    return rows as ApplicationRow[];
  },

  /**
   * Find a single application by ID, scoped to user.
   * Returns null if not found or belongs to different user.
   */
  async findById(userId: string, id: string): Promise<ApplicationRow | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, userId)));

    if (rows.length === 0) return null;
    return rows[0] as ApplicationRow;
  },

  /**
   * Create a new application for a user. Generates ID and timestamps.
   * Also inserts an initial application event (fromStatus: null, toStatus: input.status).
   */
  async create(userId: string, input: CreateApplicationInput): Promise<ApplicationRow> {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();

    const row: ApplicationRow = {
      id,
      userId,
      companyName: input.companyName,
      roleTitle: input.roleTitle,
      status: input.status ?? 'saved',
      resumeId: input.resumeId ?? null,
      jdId: input.jdId ?? null,
      matchScore: input.matchScore ?? null,
      notes: input.notes ?? null,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(applications).values(row);

    // Create initial timeline event
    const eventRow: ApplicationEventRow = {
      id: nanoid(),
      applicationId: id,
      fromStatus: null,
      toStatus: row.status,
      eventType: 'status_change',
      label: null,
      occurredAt: now,
      createdAt: now,
    };

    await db.insert(applicationEvents).values(eventRow);

    return row;
  },

  /**
   * Update an existing application, scoped to user.
   * Returns the updated application or null if not found / not owned.
   */
  async update(
    userId: string,
    id: string,
    updates: UpdateApplicationInput
  ): Promise<ApplicationRow | null> {
    const db = getDb();

    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();

    const updateData: Record<string, unknown> = { updatedAt: now };

    if (updates.companyName !== undefined) updateData.companyName = updates.companyName;
    if (updates.roleTitle !== undefined) updateData.roleTitle = updates.roleTitle;
    if (updates.notes !== undefined) updateData.notes = updates.notes;
    if (updates.matchScore !== undefined) updateData.matchScore = updates.matchScore;
    if (updates.resumeId !== undefined) updateData.resumeId = updates.resumeId;
    if (updates.jdId !== undefined) updateData.jdId = updates.jdId;

    await db
      .update(applications)
      .set(updateData)
      .where(eq(applications.id, id));

    return this.findById(userId, id);
  },

  /**
   * Update status and sortOrder for an application, creating a timeline event.
   * Returns the updated application or null if not found / not owned.
   */
  async updateStatus(
    userId: string,
    id: string,
    newStatus: string,
    sortOrder: number
  ): Promise<ApplicationRow | null> {
    const db = getDb();

    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();

    await db
      .update(applications)
      .set({
        status: newStatus,
        sortOrder,
        updatedAt: now,
      })
      .where(eq(applications.id, id));

    // Only create timeline event if status actually changed (skip for reorders)
    if (existing.status !== newStatus) {
      const eventRow: ApplicationEventRow = {
        id: nanoid(),
        applicationId: id,
        fromStatus: existing.status,
        toStatus: newStatus,
        eventType: 'status_change',
        label: null,
        occurredAt: now,
        createdAt: now,
      };

      await db.insert(applicationEvents).values(eventRow);
    }

    return this.findById(userId, id);
  },

  /**
   * Hard-delete an application and its events, scoped to user.
   * Returns true if deleted, false if not found / not owned.
   */
  async remove(userId: string, id: string): Promise<boolean> {
    // Check existence AND ownership
    const existing = await this.findById(userId, id);
    if (!existing) return false;

    const db = getDb();

    // Delete events first (no FK cascade in SQLite by default)
    await db
      .delete(applicationEvents)
      .where(eq(applicationEvents.applicationId, id));

    await db
      .delete(applications)
      .where(eq(applications.id, id));

    return true;
  },

  /**
   * Get all timeline events for an application, ordered by occurredAt ascending.
   * Validates application belongs to user first.
   */
  async getEvents(
    userId: string,
    applicationId: string
  ): Promise<ApplicationEventRow[]> {
    const db = getDb();

    // Validate ownership (if the app exists)
    const app = await this.findById(userId, applicationId);
    if (!app) return [];

    const rows = await db
      .select()
      .from(applicationEvents)
      .where(eq(applicationEvents.applicationId, applicationId))
      .orderBy(asc(applicationEvents.occurredAt));

    return rows as ApplicationEventRow[];
  },

  /**
   * Create a custom timeline event (e.g. interview round or note).
   * Validates the application belongs to the user.
   */
  async createEvent(
    userId: string,
    applicationId: string,
    input: {
      eventType: string;
      label: string;
      occurredAt: string;
    }
  ): Promise<ApplicationEventRow | null> {
    const db = getDb();

    // Validate ownership
    const app = await this.findById(userId, applicationId);
    if (!app) return null;

    const now = new Date().toISOString();
    const eventRow: ApplicationEventRow = {
      id: nanoid(),
      applicationId,
      fromStatus: null,
      toStatus: app.status,
      eventType: input.eventType,
      label: input.label,
      occurredAt: input.occurredAt,
      createdAt: now,
    };

    await db.insert(applicationEvents).values(eventRow);

    return eventRow;
  },

  /**
   * Update the occurredAt of a specific timeline event.
   * Validates the application belongs to the user.
   */
  async updateEventDate(
    userId: string,
    applicationId: string,
    eventId: string,
    occurredAt: string
  ): Promise<ApplicationEventRow | null> {
    const db = getDb();

    // Validate ownership
    const app = await this.findById(userId, applicationId);
    if (!app) return null;

    // Check event exists and belongs to this application
    const events = await db
      .select()
      .from(applicationEvents)
      .where(
        and(
          eq(applicationEvents.id, eventId),
          eq(applicationEvents.applicationId, applicationId)
        )
      );

    if (events.length === 0) return null;

    await db
      .update(applicationEvents)
      .set({ occurredAt })
      .where(eq(applicationEvents.id, eventId));

    // Return the updated event
    const updated = await db
      .select()
      .from(applicationEvents)
      .where(eq(applicationEvents.id, eventId));

    return updated[0] as ApplicationEventRow;
  },
};
