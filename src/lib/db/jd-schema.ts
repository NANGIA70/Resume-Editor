/**
 * Zod validation schemas for job descriptions.
 */
import { z } from 'zod';

export const jobDescriptionSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(200),
  content: z.string().min(10).max(50000),
  keywords: z.array(z.string()).nullable().optional(),
  analysis: z.any().nullable().optional(),
  companyName: z.string().max(200).nullable().optional(),
  roleTitle: z.string().max(200).nullable().optional(),
  url: z.string().url().optional().or(z.literal('')).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archived: z.boolean().default(false),
});

export const createJobDescriptionSchema = jobDescriptionSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  keywords: true,
  analysis: true,
});

export const updateJobDescriptionSchema = z.object({
  label: z.string().min(1).max(200).optional(),
  content: z.string().min(10).max(50000).optional(),
  keywords: z.array(z.string()).nullable().optional(),
  companyName: z.string().max(200).nullable().optional(),
  roleTitle: z.string().max(200).nullable().optional(),
  url: z.string().url().optional().or(z.literal('')).nullable().optional(),
});

export type CreateJobDescriptionInput = z.infer<typeof createJobDescriptionSchema>;
export type UpdateJobDescriptionInput = z.infer<typeof updateJobDescriptionSchema>;
