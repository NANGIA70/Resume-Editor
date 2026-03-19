/**
 * API Key Management - Encrypt, store, remove
 *
 * PUT    /api/settings/api-key - Encrypt and store an Anthropic API key
 * DELETE /api/settings/api-key - Remove the stored API key
 *
 * Requires authentication via requireAuth().
 * API keys are encrypted with AES-256-GCM before storage.
 * The full decrypted key is NEVER returned to the client.
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { settingsRepository } from '@/lib/db/settings-repository';
import { updateApiKeySchema } from '@/lib/db/settings-schema';
import { encryptApiKey } from '@/lib/crypto/api-key-encryption';

export async function PUT(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    const parsed = updateApiKeySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const encrypted = encryptApiKey(parsed.data.apiKey);
    await settingsRepository.upsert(userId, { encryptedApiKey: encrypted });

    // Return masked key — first 7 chars + dots
    const maskedKey = parsed.data.apiKey.substring(0, 7) + '........';

    return NextResponse.json({ success: true, maskedKey });
  } catch (err) {
    console.error('PUT /api/settings/api-key error:', err);
    return NextResponse.json(
      { error: 'Failed to store API key' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    await settingsRepository.clearApiKey(userId);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/settings/api-key error:', err);
    return NextResponse.json(
      { error: 'Failed to remove API key' },
      { status: 500 }
    );
  }
}
