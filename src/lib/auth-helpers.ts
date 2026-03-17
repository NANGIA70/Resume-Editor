/**
 * Server-side auth helper for API routes.
 *
 * Provides requireAuth() which extracts the session from request headers
 * and returns a typed result for easy null-checking.
 *
 * Usage in API route:
 *   const { session, error } = await requireAuth();
 *   if (error) return error;
 *   const userId = session.user.id;
 */
import { auth } from './auth';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

type AuthSuccess = {
  session: Awaited<ReturnType<typeof auth.api.getSession>> & {};
  error: null;
};

type AuthFailure = {
  session: null;
  error: NextResponse;
};

type AuthResult = AuthSuccess | AuthFailure;

/**
 * Verify the current request has a valid session.
 * Returns the session on success or a 401 NextResponse on failure.
 */
export async function requireAuth(): Promise<AuthResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  return { session, error: null };
}
