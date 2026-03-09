/**
 * Drizzle ORM schema for the experience bank SQLite database.
 */
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const experienceBank = sqliteTable('experience_bank', {
  id: text('id').primaryKey(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  organization: text('organization'),
  location: text('location'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  url: text('url'),
  description: text('description'),
  bullets: text('bullets', { mode: 'json' }).$type<
    Array<{ id: string; text: string; skills: string[] }>
  >(),
  skills: text('skills', { mode: 'json' }).$type<string[]>(),
  relevanceContext: text('relevance_context'),
  sourceResumeId: text('source_resume_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});
