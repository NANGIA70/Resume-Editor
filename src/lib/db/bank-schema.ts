/**
 * Zod validation schemas for experience bank entries.
 */
import { z } from 'zod';

export const experienceBankCategorySchema = z.enum([
  'job',
  'project',
  'education',
  'certification',
  'skill',
  'award',
  'volunteer',
  'publication',
]);

export const experienceBankBulletSchema = z.object({
  id: z.string(),
  text: z.string().max(500),
  skills: z.array(z.string()),
});

export const experienceBankEntrySchema = z.object({
  id: z.string(),
  category: experienceBankCategorySchema,
  title: z.string().min(1).max(200),
  organization: z.string().max(200).optional(),
  location: z.string().max(100).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  description: z.string().max(1000).optional(),
  bullets: z.array(experienceBankBulletSchema),
  skills: z.array(z.string()),
  relevanceContext: z.string().max(500).optional(),
  sourceResumeId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archived: z.boolean().default(false),
});

export const createBankEntrySchema = experienceBankEntrySchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateBankEntrySchema = createBankEntrySchema.partial();

export type CreateBankEntryInput = z.infer<typeof createBankEntrySchema>;
export type UpdateBankEntryInput = z.infer<typeof updateBankEntrySchema>;
