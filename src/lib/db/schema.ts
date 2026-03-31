/**
 * Drizzle ORM schema for the SQLite database.
 *
 * Defines tables for:
 * - Better Auth: user, session, account, verification
 * - Experience bank and job descriptions (with userId columns)
 * - User settings (encrypted API key storage)
 */
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import type { JDAnalysis } from '@/types/job-description';

// ---------------------------------------------------------------------------
// Better Auth tables (following default schema)
// ---------------------------------------------------------------------------

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull(),
  image: text('image'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id),
});

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp' }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp' }),
  scope: text('scope'),
  password: text('password'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }),
  updatedAt: integer('updated_at', { mode: 'timestamp' }),
});

// ---------------------------------------------------------------------------
// Application tables
// ---------------------------------------------------------------------------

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
  userId: text('user_id'),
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
  userId: text('user_id'),
});

// ---------------------------------------------------------------------------
// Resumes
// ---------------------------------------------------------------------------

export const resumes = sqliteTable('resumes', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  documentJson: text('document_json').notNull(),
  atsScore: integer('ats_score'),
  templateId: text('template_id'),
  parentResumeId: text('parent_resume_id'),
  sourceJdId: text('source_jd_id'),
  archivedAt: text('archived_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// ---------------------------------------------------------------------------
// Cover Letters
// ---------------------------------------------------------------------------

export const coverLetters = sqliteTable('cover_letters', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  resumeId: text('resume_id').notNull(),
  jdId: text('jd_id'),
  format: text('format').notNull(), // 'table' | 'prose'
  content: text('content').notNull(), // Structured JSON
  latexContent: text('latex_content'),
  name: text('name').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// ---------------------------------------------------------------------------
// Application statuses
// ---------------------------------------------------------------------------

export const APPLICATION_STATUSES = [
  'saved',
  'applied',
  'phone_screen',
  'onsite',
  'offer',
  'rejected',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

export const applications = sqliteTable('applications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  companyName: text('company_name').notNull(),
  roleTitle: text('role_title').notNull(),
  status: text('status').notNull().default('saved'),
  resumeId: text('resume_id'),
  jdId: text('jd_id'),
  matchScore: integer('match_score'),
  notes: text('notes'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const APPLICATION_EVENT_TYPES = [
  'status_change',
  'interview_round',
  'note',
] as const;

export type ApplicationEventType = (typeof APPLICATION_EVENT_TYPES)[number];

export const applicationEvents = sqliteTable('application_events', {
  id: text('id').primaryKey(),
  applicationId: text('application_id').notNull(),
  fromStatus: text('from_status'),
  toStatus: text('to_status').notNull(),
  eventType: text('event_type').notNull().default('status_change'),
  label: text('label'),
  occurredAt: text('occurred_at').notNull(),
  createdAt: text('created_at').notNull(),
});

// ---------------------------------------------------------------------------
// User settings
// ---------------------------------------------------------------------------

export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const TEMPLATE_IDS = ['classic', 'modern', 'minimal'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const INTENSITY_LEVELS = ['keyword', 'minor', 'balanced', 'restart'] as const;
export type IntensityLevel = (typeof INTENSITY_LEVELS)[number];

export const userSettings = sqliteTable('user_settings', {
  userId: text('user_id').primaryKey(),
  encryptedApiKey: text('encrypted_api_key'),
  themePreference: text('theme_preference'),
  defaultTemplate: text('default_template'),
  defaultIntensity: text('default_intensity'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
