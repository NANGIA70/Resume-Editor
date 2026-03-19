/**
 * Zod validation schemas for settings endpoints.
 */
import { z } from 'zod';
import { THEME_PREFERENCES, TEMPLATE_IDS, INTENSITY_LEVELS } from './schema';

export const updateSettingsSchema = z.object({
  themePreference: z.enum(THEME_PREFERENCES).optional(),
  defaultTemplate: z.enum(TEMPLATE_IDS).optional(),
  defaultIntensity: z.enum(INTENSITY_LEVELS).optional(),
});

export const updateApiKeySchema = z.object({
  apiKey: z.string().min(1).startsWith('sk-ant-'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type UpdateApiKeyInput = z.infer<typeof updateApiKeySchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
