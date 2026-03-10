/**
 * Anthropic SDK Client (Singleton)
 *
 * Provides a cached Anthropic client instance for making Claude API calls.
 * Reads the API key from process.env.ANTHROPIC_API_KEY.
 */

import Anthropic from '@anthropic-ai/sdk';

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
