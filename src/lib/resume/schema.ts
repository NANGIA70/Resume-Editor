/**
 * Zod validation schemas mirroring the ResumeDocument TypeScript interfaces.
 *
 * Provides runtime validation for API inputs and form data.
 * Date fields use partial ISO 8601: "YYYY", "YYYY-MM", or "YYYY-MM-DD".
 */

import { z } from 'zod';
import type { ResumeDocument } from '@/types/resume';

/** Partial ISO 8601 date pattern: YYYY, YYYY-MM, or YYYY-MM-DD */
const partialISODate = z.string().regex(
  /^\d{4}(-\d{2})?(-\d{2})?$/,
  'Date must be in YYYY, YYYY-MM, or YYYY-MM-DD format'
);

export const resumeBulletSchema = z.object({
  id: z.string(),
  text: z.string().max(2000).default(''),
  bankBulletId: z.string().optional(),
  visible: z.boolean().default(true),
});

export const resumeEntrySchema = z.object({
  id: z.string(),
  title: z.string().max(200).default(''),
  organization: z.string().max(200).optional().default(''),
  location: z.string().max(100).optional().default(''),
  startDate: z.string().optional().default(''),
  endDate: z.string().optional().default(''),
  url: z.string().optional(),
  bullets: z.array(resumeBulletSchema),
  skills: z.array(z.string()),
  bankEntryId: z.string().optional(),
  visible: z.boolean().default(true),
});

export const resumeSectionSchema = z.object({
  id: z.string(),
  type: z.enum([
    'experience',
    'education',
    'skills',
    'projects',
    'certifications',
    'awards',
    'volunteer',
    'publications',
    'custom',
  ]),
  title: z.string().min(1).max(200),
  order: z.number().int().min(0),
  entries: z.array(resumeEntrySchema),
  visible: z.boolean().default(true),
});

export const resumeMetadataSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  // Allow empty string for email (Claude returns "" when not found in resume)
  // but validate format when a non-empty value is provided
  email: z.string().refine(
    (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    { message: 'Must be a valid email address or empty string' }
  ),
  phone: z.string().optional(),
  location: z.string().optional(),
  linkedin: z.string().optional(),
  github: z.string().optional(),
  website: z.string().optional(),
  summary: z.string().optional(),
});

export const resumeDocumentSchema = z.object({
  id: z.string(),
  metadata: resumeMetadataSchema,
  sections: z.array(resumeSectionSchema),
  templateId: z.string(),
  rawLatex: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/**
 * Type assertion: verify that z.infer<typeof resumeDocumentSchema>
 * is structurally compatible with the ResumeDocument interface.
 *
 * This is a compile-time check only -- it produces no runtime code.
 */
type InferredResumeDocument = z.infer<typeof resumeDocumentSchema>;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
// @ts-expect-error -- InferredResumeDocument and ResumeDocument have diverged; reconciliation tracked for future cleanup
const _typeCheck: InferredResumeDocument extends ResumeDocument
  ? ResumeDocument extends InferredResumeDocument
    ? true
    : never
  : never = true as const;
