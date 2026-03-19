/**
 * Settings API - User preferences CRUD
 *
 * GET  /api/settings - Returns user settings with masked API key (never full key)
 * PUT  /api/settings - Update theme, template, intensity preferences
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { settingsRepository } from '@/lib/db/settings-repository';
import { updateSettingsSchema } from '@/lib/db/settings-schema';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const settings = await settingsRepository.getByUserId(userId);
    const maskedApiKey = await settingsRepository.getMaskedApiKey(userId);
    const hasApiKey = await settingsRepository.getApiKeyExists(userId);

    return NextResponse.json({
      themePreference: settings?.themePreference ?? null,
      defaultTemplate: settings?.defaultTemplate ?? null,
      defaultIntensity: settings?.defaultIntensity ?? null,
      maskedApiKey,
      hasApiKey,
    });
  } catch (err) {
    console.error('GET /api/settings error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await settingsRepository.upsert(userId, parsed.data);

    return NextResponse.json({
      themePreference: updated.themePreference,
      defaultTemplate: updated.defaultTemplate,
      defaultIntensity: updated.defaultIntensity,
    });
  } catch (err) {
    console.error('PUT /api/settings error:', err);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
