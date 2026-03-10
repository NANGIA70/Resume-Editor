/**
 * GET /api/health - Health check and API key verification endpoint
 *
 * Returns the status of:
 * - API key presence (not the key itself)
 * - Anthropic client connectivity (optional, with ?verify=true)
 * - Base URL the client is configured to use
 */

import { NextResponse } from 'next/server';
import { getAnthropicClient } from '@/lib/ai/client';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const verify = url.searchParams.get('verify') === 'true';

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const baseUrlEnv = process.env.ANTHROPIC_BASE_URL;

  const status: Record<string, unknown> = {
    ok: true,
    timestamp: new Date().toISOString(),
    apiKeySet: !!apiKey,
    apiKeyPrefix: apiKey ? `${apiKey.slice(0, 10)}...` : null,
    envBaseUrl: baseUrlEnv || null,
  };

  // Check client configuration
  try {
    const client = getAnthropicClient();
    status.clientBaseUrl = client.baseURL;
    status.clientConfigOk = client.baseURL === 'https://api.anthropic.com';

    // If ANTHROPIC_BASE_URL is set and different from what the client uses,
    // flag this as a potential issue
    if (baseUrlEnv && baseUrlEnv !== client.baseURL) {
      status.warning = `Shell has ANTHROPIC_BASE_URL=${baseUrlEnv} but client overrides to ${client.baseURL}`;
    }
  } catch (err) {
    status.ok = false;
    status.clientError = err instanceof Error ? err.message : 'Unknown error';
  }

  // Optional: verify connectivity with a minimal Claude API call
  if (verify && status.ok) {
    try {
      const client = getAnthropicClient();
      const response = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Reply with the word "ok".' }],
      });
      status.verifyOk = true;
      status.verifyModel = response.model;
      status.verifyStopReason = response.stop_reason;
    } catch (err) {
      status.ok = false;
      status.verifyOk = false;
      status.verifyError = err instanceof Error ? err.message : 'Unknown error';
    }
  }

  return NextResponse.json(status, { status: status.ok ? 200 : 503 });
}
