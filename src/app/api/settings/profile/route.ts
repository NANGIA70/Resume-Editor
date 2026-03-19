/**
 * Profile Update API
 *
 * PUT /api/settings/profile - Update user name via direct Drizzle update on user table.
 *
 * Email changes are NOT handled here. They must be initiated client-side
 * via Better Auth's changeEmail() which handles the verification flow.
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-helpers';
import { getDb } from '@/lib/db/index';
import { user } from '@/lib/db/schema';
import { updateProfileSchema } from '@/lib/db/settings-schema';

export async function PUT(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    if (!parsed.data.name) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    const db = getDb();
    await db
      .update(user)
      .set({
        name: parsed.data.name,
        updatedAt: new Date(),
      })
      .where(eq(user.id, userId));

    return NextResponse.json({
      success: true,
      name: parsed.data.name,
    });
  } catch (err) {
    console.error('PUT /api/settings/profile error:', err);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
