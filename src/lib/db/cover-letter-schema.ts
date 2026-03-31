/**
 * Zod validation schemas for cover letter entries.
 */
import { z } from 'zod';

export const createCoverLetterSchema = z.object({
  resumeId: z.string().min(1),
  jdId: z.string().optional(),
  format: z.enum(['table', 'prose']),
  content: z.string().min(1),
  latexContent: z.string().optional(),
  name: z.string().min(1).max(200),
});

export const updateCoverLetterSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  content: z.string().min(1).optional(),
  latexContent: z.string().optional(),
});

export type CreateCoverLetterInput = z.infer<typeof createCoverLetterSchema>;
export type UpdateCoverLetterInput = z.infer<typeof updateCoverLetterSchema>;
