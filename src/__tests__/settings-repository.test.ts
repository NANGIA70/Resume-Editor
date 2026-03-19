/**
 * Settings Repository Tests
 *
 * Tests CRUD operations for user settings against an in-memory SQLite database.
 * Each test gets a fresh database for isolation.
 * All repository methods require userId as first parameter.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDb, closeDb } from '@/lib/db/index';
import { settingsRepository } from '@/lib/db/settings-repository';
import {
  updateSettingsSchema,
  updateApiKeySchema,
  updateProfileSchema,
} from '@/lib/db/settings-schema';
import { encryptApiKey } from '@/lib/crypto/api-key-encryption';

const TEST_USER = 'test-user-settings-1';
const OTHER_USER = 'test-user-settings-2';
const TEST_ENCRYPTION_KEY = 'test-encryption-key-for-settings-repo-32chars!';

describe('settingsRepository', () => {
  let originalEncKey: string | undefined;

  beforeEach(() => {
    initDb(':memory:');
    originalEncKey = process.env.SERVER_ENCRYPTION_KEY;
    process.env.SERVER_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
  });

  afterEach(() => {
    closeDb();
    if (originalEncKey !== undefined) {
      process.env.SERVER_ENCRYPTION_KEY = originalEncKey;
    } else {
      delete process.env.SERVER_ENCRYPTION_KEY;
    }
  });

  describe('getByUserId', () => {
    it('returns null for unknown user', async () => {
      const result = await settingsRepository.getByUserId('nonexistent-user');
      expect(result).toBeNull();
    });

    it('returns settings with all columns for existing user', async () => {
      await settingsRepository.upsert(TEST_USER, {
        themePreference: 'dark',
        defaultTemplate: 'modern',
        defaultIntensity: 'balanced',
      });

      const result = await settingsRepository.getByUserId(TEST_USER);

      expect(result).not.toBeNull();
      expect(result!.userId).toBe(TEST_USER);
      expect(result!.themePreference).toBe('dark');
      expect(result!.defaultTemplate).toBe('modern');
      expect(result!.defaultIntensity).toBe('balanced');
      expect(result!.createdAt).toBeDefined();
      expect(result!.updatedAt).toBeDefined();
    });
  });

  describe('upsert', () => {
    it('creates new settings row when none exists for userId', async () => {
      const result = await settingsRepository.upsert(TEST_USER, {
        themePreference: 'light',
      });

      expect(result.userId).toBe(TEST_USER);
      expect(result.themePreference).toBe('light');
      expect(result.defaultTemplate).toBeNull();
      expect(result.defaultIntensity).toBeNull();
      expect(result.encryptedApiKey).toBeNull();
    });

    it('updates existing settings row', async () => {
      await settingsRepository.upsert(TEST_USER, {
        themePreference: 'light',
      });

      const updated = await settingsRepository.upsert(TEST_USER, {
        themePreference: 'dark',
        defaultTemplate: 'minimal',
        defaultIntensity: 'keyword',
      });

      expect(updated.themePreference).toBe('dark');
      expect(updated.defaultTemplate).toBe('minimal');
      expect(updated.defaultIntensity).toBe('keyword');
    });

    it('preserves fields not included in the update', async () => {
      await settingsRepository.upsert(TEST_USER, {
        themePreference: 'dark',
        defaultTemplate: 'classic',
      });

      // Update only theme, leaving template alone
      const updated = await settingsRepository.upsert(TEST_USER, {
        themePreference: 'system',
      });

      expect(updated.themePreference).toBe('system');
      expect(updated.defaultTemplate).toBe('classic');
    });

    it('stores encryptedApiKey correctly', async () => {
      const encrypted = encryptApiKey('sk-ant-test-key-1234567890');

      const result = await settingsRepository.upsert(TEST_USER, {
        encryptedApiKey: encrypted,
      });

      expect(result.encryptedApiKey).toBe(encrypted);
      expect(result.encryptedApiKey).toContain('v1:');
    });
  });

  describe('getApiKeyExists', () => {
    it('returns false when no settings exist', async () => {
      const result = await settingsRepository.getApiKeyExists(TEST_USER);
      expect(result).toBe(false);
    });

    it('returns false when settings exist but no key set', async () => {
      await settingsRepository.upsert(TEST_USER, {
        themePreference: 'dark',
      });

      const result = await settingsRepository.getApiKeyExists(TEST_USER);
      expect(result).toBe(false);
    });

    it('returns true when key is set', async () => {
      const encrypted = encryptApiKey('sk-ant-test-key-1234567890');
      await settingsRepository.upsert(TEST_USER, {
        encryptedApiKey: encrypted,
      });

      const result = await settingsRepository.getApiKeyExists(TEST_USER);
      expect(result).toBe(true);
    });
  });

  describe('getMaskedApiKey', () => {
    it('returns null when no key exists', async () => {
      const result = await settingsRepository.getMaskedApiKey(TEST_USER);
      expect(result).toBeNull();
    });

    it('returns masked key showing only first 7 chars', async () => {
      const encrypted = encryptApiKey('sk-ant-api03-abcdefghijk');
      await settingsRepository.upsert(TEST_USER, {
        encryptedApiKey: encrypted,
      });

      const masked = await settingsRepository.getMaskedApiKey(TEST_USER);
      expect(masked).toBe('sk-ant-........');
    });
  });

  describe('clearApiKey', () => {
    it('removes only the encrypted key, preserves other settings', async () => {
      const encrypted = encryptApiKey('sk-ant-test-key-1234567890');
      await settingsRepository.upsert(TEST_USER, {
        encryptedApiKey: encrypted,
        themePreference: 'dark',
        defaultTemplate: 'modern',
      });

      await settingsRepository.clearApiKey(TEST_USER);

      const settings = await settingsRepository.getByUserId(TEST_USER);
      expect(settings).not.toBeNull();
      expect(settings!.encryptedApiKey).toBeNull();
      expect(settings!.themePreference).toBe('dark');
      expect(settings!.defaultTemplate).toBe('modern');
    });
  });

  describe('userId isolation', () => {
    it('user A cannot see user B settings', async () => {
      await settingsRepository.upsert(TEST_USER, {
        themePreference: 'dark',
        defaultTemplate: 'modern',
      });

      await settingsRepository.upsert(OTHER_USER, {
        themePreference: 'light',
        defaultTemplate: 'classic',
      });

      const userA = await settingsRepository.getByUserId(TEST_USER);
      const userB = await settingsRepository.getByUserId(OTHER_USER);

      expect(userA!.themePreference).toBe('dark');
      expect(userA!.defaultTemplate).toBe('modern');
      expect(userB!.themePreference).toBe('light');
      expect(userB!.defaultTemplate).toBe('classic');
    });
  });

  describe('Zod validation', () => {
    it('updateSettingsSchema accepts valid inputs', () => {
      const result = updateSettingsSchema.safeParse({
        themePreference: 'dark',
        defaultTemplate: 'modern',
        defaultIntensity: 'balanced',
      });
      expect(result.success).toBe(true);
    });

    it('updateSettingsSchema accepts empty object (all optional)', () => {
      const result = updateSettingsSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('updateSettingsSchema rejects invalid theme', () => {
      const result = updateSettingsSchema.safeParse({
        themePreference: 'purple',
      });
      expect(result.success).toBe(false);
    });

    it('updateSettingsSchema rejects invalid template', () => {
      const result = updateSettingsSchema.safeParse({
        defaultTemplate: 'fancy',
      });
      expect(result.success).toBe(false);
    });

    it('updateSettingsSchema rejects invalid intensity', () => {
      const result = updateSettingsSchema.safeParse({
        defaultIntensity: 'extreme',
      });
      expect(result.success).toBe(false);
    });

    it('updateApiKeySchema requires sk-ant- prefix', () => {
      const valid = updateApiKeySchema.safeParse({
        apiKey: 'sk-ant-api03-abcdef',
      });
      expect(valid.success).toBe(true);

      const invalid = updateApiKeySchema.safeParse({
        apiKey: 'invalid-key',
      });
      expect(invalid.success).toBe(false);
    });

    it('updateApiKeySchema rejects empty string', () => {
      const result = updateApiKeySchema.safeParse({ apiKey: '' });
      expect(result.success).toBe(false);
    });

    it('updateProfileSchema accepts valid name', () => {
      const result = updateProfileSchema.safeParse({ name: 'John Doe' });
      expect(result.success).toBe(true);
    });

    it('updateProfileSchema rejects empty name', () => {
      const result = updateProfileSchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
    });

    it('updateProfileSchema rejects name > 100 chars', () => {
      const result = updateProfileSchema.safeParse({ name: 'a'.repeat(101) });
      expect(result.success).toBe(false);
    });
  });
});
