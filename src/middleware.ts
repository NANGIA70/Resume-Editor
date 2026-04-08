/**
 * Next.js Middleware — Auth Guard
 *
 * Redirects unauthenticated users to /auth before they see any (app) page.
 *
 * IMPORTANT: This file intentionally does NOT import auth from @/lib/auth.
 * Doing so would pull in better-sqlite3 which fails in the Edge Runtime.
 * Instead it uses the lightweight getSessionCookie from better-auth/cookies.
 */
import { type NextRequest, NextResponse } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

export function middleware(request: NextRequest): NextResponse {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth';
    url.searchParams.set('callbackURL', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

/**
 * Matcher: all (app) route-group paths.
 * Skips: /auth, /api/*, /, /_next/*, /favicon.ico, static assets.
 * API routes handle their own auth via requireAuth().
 */
export const config = {
  matcher: [
    '/(dashboard|resumes|lineage|applications|bank|settings|editor)(.*)',
  ],
};
