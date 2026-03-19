/**
 * Settings data access layer.
 *
 * Provides CRUD operations for user settings using Drizzle ORM.
 * Uses UPSERT pattern (INSERT ... ON CONFLICT DO UPDATE) to avoid race conditions.
 * All methods require userId for tenant isolation.
 */
import { eq } from 'drizzle-orm';
import { getDb } from './index';
import { userSettings } from './schema';
import { decryptApiKey } from '../crypto/api-key-encryption';

export interface SettingsRow {
  userId: string;
  encryptedApiKey: string | null;
  themePreference: string | null;
  defaultTemplate: string | null;
  defaultIntensity: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SettingsUpdate {
  encryptedApiKey?: string | null;
  themePreference?: string | null;
  defaultTemplate?: string | null;
  defaultIntensity?: string | null;
}

export const settingsRepository = {
  /**
   * Get settings for a user by userId.
   * Returns null if no settings row exists.
   */
  async getByUserId(userId: string): Promise<SettingsRow | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId));

    if (rows.length === 0) return null;
    return rows[0] as SettingsRow;
  },

  /**
   * Create or update settings for a user.
   * Uses INSERT ... ON CONFLICT DO UPDATE on userId PK to avoid race conditions.
   */
  async upsert(userId: string, updates: SettingsUpdate): Promise<SettingsRow> {
    const db = getDb();
    const now = new Date().toISOString();

    // Build the set clause for onConflictDoUpdate — only include fields that were provided
    const setClause: Record<string, unknown> = { updatedAt: now };
    if (updates.encryptedApiKey !== undefined) {
      setClause.encryptedApiKey = updates.encryptedApiKey;
    }
    if (updates.themePreference !== undefined) {
      setClause.themePreference = updates.themePreference;
    }
    if (updates.defaultTemplate !== undefined) {
      setClause.defaultTemplate = updates.defaultTemplate;
    }
    if (updates.defaultIntensity !== undefined) {
      setClause.defaultIntensity = updates.defaultIntensity;
    }

    await db
      .insert(userSettings)
      .values({
        userId,
        encryptedApiKey: updates.encryptedApiKey ?? null,
        themePreference: updates.themePreference ?? null,
        defaultTemplate: updates.defaultTemplate ?? null,
        defaultIntensity: updates.defaultIntensity ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: setClause,
      });

    // Return the full row after upsert
    const result = await this.getByUserId(userId);
    return result!;
  },

  /**
   * Check if a user has an API key stored.
   */
  async getApiKeyExists(userId: string): Promise<boolean> {
    const settings = await this.getByUserId(userId);
    return settings?.encryptedApiKey != null;
  },

  /**
   * Get a masked version of the user's API key.
   * Decrypts server-side, returns only first 7 chars + dots.
   * NEVER returns the full key.
   */
  async getMaskedApiKey(userId: string): Promise<string | null> {
    const settings = await this.getByUserId(userId);
    if (!settings?.encryptedApiKey) return null;

    try {
      const decrypted = decryptApiKey(settings.encryptedApiKey);
      return decrypted.substring(0, 7) + '........';
    } catch {
      // If decryption fails (e.g. key rotation), return generic mask
      return 'sk-ant-........';
    }
  },

  /**
   * Remove the stored API key. Preserves other settings.
   */
  async clearApiKey(userId: string): Promise<void> {
    const db = getDb();
    await db
      .update(userSettings)
      .set({
        encryptedApiKey: null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(userSettings.userId, userId));
  },
};
