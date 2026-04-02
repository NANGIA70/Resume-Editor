/**
 * Zod validation schemas for resume entries.
 */
import { z } from 'zod';

export const createResumeSchema = z.object({
  name: z.string().min(1).max(200),
  documentJson: z.string(),
  atsScore: z.number().int().min(0).max(100).optional(),
  templateId: z.string().optional(),
  parentResumeId: z.string().optional(),
  sourceJdId: z.string().optional(),
  archivedAt: z.string().nullable().optional(),
});

export const updateResumeSchema = createResumeSchema.partial();

export type CreateResumeInput = z.infer<typeof createResumeSchema>;
export type UpdateResumeInput = z.infer<typeof updateResumeSchema>;
