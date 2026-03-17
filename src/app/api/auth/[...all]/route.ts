/**
 * Better Auth catch-all route handler.
 *
 * Handles all auth-related HTTP requests at /api/auth/*.
 * Better Auth routes include sign-in, sign-up, sign-out,
 * email verification, OAuth callbacks, session management, etc.
 */
import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';

export const { GET, POST } = toNextJsHandler(auth);
