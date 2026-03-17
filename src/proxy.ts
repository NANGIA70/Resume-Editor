/**
 * Route protection proxy (Next.js middleware).
 *
 * Checks for a Better Auth session cookie on incoming requests.
 * Unauthenticated users accessing protected pages are redirected to /auth.
 *
 * IMPORTANT: This file intentionally does NOT import auth from @/lib/auth.
 * Doing so would pull in better-sqlite3 which fails in the Edge Runtime.
 * Instead it uses the lightweight getSessionCookie from better-auth/cookies.
 */
import { type NextRequest, NextResponse } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

/** Paths that do not require authentication. */
const PUBLIC_PATHS = ['/', '/auth'];

/** Check if a path is public (exact match or starts with a public prefix + /). */
function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

/**
 * Proxy middleware for route protection.
 *
 * - Public paths (/, /auth, /auth/*) pass through.
 * - API paths (/api/*) pass through (API routes handle their own auth).
 * - Static assets (_next/, favicon.ico) pass through via config matcher.
 * - Everything else: redirected to /auth?redirect={pathname} if no session cookie.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // API routes handle their own auth via requireAuth()
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // Public pages do not require auth
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Check for session cookie (lightweight, no DB call)
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth';
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

/**
 * Middleware matcher config.
 * Excludes static assets and image optimization from middleware processing.
 */
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
