/**
 * Zod validation schemas for application tracker entries.
 */
import { z } from 'zod';
import { APPLICATION_STATUSES } from './schema';

export const createApplicationSchema = z.object({
  companyName: z.string().min(1).max(200),
  roleTitle: z.string().min(1).max(200),
  status: z.enum(APPLICATION_STATUSES).default('saved'),
  resumeId: z.string().optional(),
  jdId: z.string().optional(),
  matchScore: z.number().int().min(0).max(100).optional(),
  notes: z.string().optional(),
});

export const updateApplicationSchema = createApplicationSchema.partial();

export const updateStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  sortOrder: z.number().int().min(0),
});

export const updateEventDateSchema = z.object({
  eventId: z.string().min(1),
  occurredAt: z.string().min(1),
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type UpdateEventDateInput = z.infer<typeof updateEventDateSchema>;
