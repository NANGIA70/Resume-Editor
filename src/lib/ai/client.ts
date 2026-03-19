/**
 * Anthropic SDK Client (Singleton + Per-User)
 *
 * Provides a cached Anthropic client instance for making Claude API calls.
 * - getAnthropicClient(): Uses process.env.ANTHROPIC_API_KEY (singleton)
 * - getAnthropicClientForUser(userId): Prefers user's DB-stored key, falls back to env var
 */

import Anthropic from '@anthropic-ai/sdk';
import { settingsRepository } from '@/lib/db/settings-repository';
import { decryptApiKey } from '@/lib/crypto/api-key-encryption';

let cachedClient: Anthropic | null = null;

/**
 * Get or create a singleton Anthropic client instance.
 *
 * @returns Anthropic client configured with the API key from environment
 * @throws Error if ANTHROPIC_API_KEY is not set in environment variables
 */
export function getAnthropicClient(): Anthropic {
  if (cachedClient) {
    return cachedClient;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      'ANTHROPIC_API_KEY is not set. Add it to your .env.local file. ' +
        'Get your key from: https://console.anthropic.com/settings/keys'
    );
  }

  // Log environment state for debugging (values, not secrets)
  const envBaseUrl = process.env.ANTHROPIC_BASE_URL;
  if (envBaseUrl) {
    console.warn(
      `[ai/client] ANTHROPIC_BASE_URL is set in environment to "${envBaseUrl}" -- ` +
      'overriding to https://api.anthropic.com'
    );
  }

  cachedClient = new Anthropic({
    apiKey,
    // Explicitly use the Anthropic API directly, ignoring any proxy
    // env vars (e.g. ANTHROPIC_BASE_URL) that may be set in the shell
    baseURL: 'https://api.anthropic.com',
  });

  console.log(`[ai/client] Anthropic client created (baseURL: ${cachedClient.baseURL})`);
  return cachedClient;
}

/**
 * Reset the cached client (useful for testing).
 */
export function resetAnthropicClient(): void {
  cachedClient = null;
}

/**
 * Get an Anthropic client for a specific user.
 *
 * Checks if the user has a stored (encrypted) API key in the database.
 * If yes: decrypts it and creates a NEW (non-cached) Anthropic instance.
 * If no: falls back to the shared singleton (env var key).
 *
 * @param userId - The user ID to look up
 * @returns Anthropic client instance (user-specific or shared singleton)
 */
export async function getAnthropicClientForUser(userId: string): Promise<Anthropic> {
  const settings = await settingsRepository.getByUserId(userId);

  if (settings?.encryptedApiKey) {
    try {
      const userApiKey = decryptApiKey(settings.encryptedApiKey);
      return new Anthropic({
        apiKey: userApiKey,
        baseURL: 'https://api.anthropic.com',
      });
    } catch (err) {
      console.error(
        `[ai/client] Failed to decrypt API key for user ${userId}, falling back to env var:`,
        err
      );
    }
  }

  // Fall back to the shared singleton using env var
  return getAnthropicClient();
}
