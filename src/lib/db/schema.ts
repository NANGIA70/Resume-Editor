/**
 * Drizzle ORM schema for the SQLite database.
 *
 * Defines tables for the experience bank and job descriptions.
 */
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import type { JDAnalysis } from '@/types/job-description';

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

export const jobDescriptions = sqliteTable('job_descriptions', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  content: text('content').notNull(),
  keywords: text('keywords', { mode: 'json' }).$type<string[]>(),
  analysis: text('analysis', { mode: 'json' }).$type<JDAnalysis>(),
  companyName: text('company_name'),
  roleTitle: text('role_title'),
  url: text('url'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});
