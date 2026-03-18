/**
 * Auth session tests.
 *
 * Tests:
 * 1. requireAuth() returns 401 when no session
 * 2. requireAuth() returns session when valid
 * 3. requireAuth() calls getSession with correct headers
 * 4. middleware() redirects unauthenticated / to /auth
 * 5. middleware() allows public paths (/auth) without session
 * 6. middleware() passes through API requests
 * 7. middleware() allows authenticated requests
 * 8. catch-all route exports GET and POST handlers
 *
 * Uses mocked auth.api.getSession for unit testing.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

// ---------------------------------------------------------------------------
// Mock next/headers for requireAuth
// ---------------------------------------------------------------------------
const mockHeaders = new Headers();
vi.mock('next/headers', () => ({
  headers: vi.fn(async () => mockHeaders),
}));

// ---------------------------------------------------------------------------
// Mock auth.api.getSession
// ---------------------------------------------------------------------------
const mockGetSession = vi.fn();
vi.mock('@/lib/auth', () => ({
  auth: {
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  },
}));

// ---------------------------------------------------------------------------
// Mock better-auth/cookies for proxy tests
// ---------------------------------------------------------------------------
const mockGetSessionCookie = vi.fn();
vi.mock('better-auth/cookies', () => ({
  getSessionCookie: (...args: unknown[]) => mockGetSessionCookie(...args),
}));

// ---------------------------------------------------------------------------
// Mock better-auth/next-js for route handler tests
// ---------------------------------------------------------------------------
vi.mock('better-auth/next-js', () => ({
  toNextJsHandler: (authInstance: unknown) => ({
    GET: async (req: Request) => new Response('auth-get', { status: 200 }),
    POST: async (req: Request) => new Response('auth-post', { status: 200 }),
  }),
  nextCookies: () => ({}),
}));

// ---------------------------------------------------------------------------
// requireAuth tests
// ---------------------------------------------------------------------------

describe('requireAuth()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns { session: null, error: 401 } when no session headers provided', async () => {
    mockGetSession.mockResolvedValue(null);

    const { requireAuth } = await import('@/lib/auth-helpers');
    const result = await requireAuth();

    expect(result.session).toBeNull();
    expect(result.error).not.toBeNull();
    expect(result.error).toBeInstanceOf(NextResponse);
    if (result.error) {
      expect(result.error.status).toBe(401);
      const body = await result.error.json();
      expect(body).toEqual({ error: 'Unauthorized' });
    }
  });

  it('returns { session: {...}, error: null } when valid session headers present', async () => {
    const fakeSession = {
      user: { id: 'user-1', name: 'Test', email: 'test@example.com' },
      session: { id: 'sess-1', userId: 'user-1', expiresAt: new Date() },
    };
    mockGetSession.mockResolvedValue(fakeSession);

    const { requireAuth } = await import('@/lib/auth-helpers');
    const result = await requireAuth();

    expect(result.error).toBeNull();
    expect(result.session).not.toBeNull();
    expect(result.session?.user.id).toBe('user-1');
    expect(result.session?.user.email).toBe('test@example.com');
  });

  it('calls auth.api.getSession with headers from next/headers', async () => {
    mockGetSession.mockResolvedValue(null);

    const { requireAuth } = await import('@/lib/auth-helpers');
    await requireAuth();

    expect(mockGetSession).toHaveBeenCalledOnce();
    expect(mockGetSession).toHaveBeenCalledWith({ headers: mockHeaders });
  });
});

// ---------------------------------------------------------------------------
// proxy tests
// ---------------------------------------------------------------------------

describe('proxy()', () => {
  function makeRequest(pathname: string): NextRequest {
    return new NextRequest(new URL(pathname, 'http://localhost:3000'));
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows unauthenticated requests to / (public landing page)', async () => {
    mockGetSessionCookie.mockReturnValue(null);
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/'));
    expect(response.headers.get('location')).toBeNull();
  });

  it('redirects unauthenticated requests to /editor (editor behind auth)', async () => {
    mockGetSessionCookie.mockReturnValue(null);
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/editor'));
    const location = response.headers.get('location');
    expect(location).toBeTruthy();
    expect(location).toContain('/auth');
  });

  it('allows requests to /auth without session', async () => {
    mockGetSessionCookie.mockReturnValue(null);
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/auth'));
    expect(response.headers.get('location')).toBeNull();
  });

  it('allows requests to /auth/verify without session', async () => {
    mockGetSessionCookie.mockReturnValue(null);
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/auth/verify'));
    expect(response.headers.get('location')).toBeNull();
  });

  it('passes through API requests without session', async () => {
    mockGetSessionCookie.mockReturnValue(null);
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/api/auth/session'));
    expect(response.headers.get('location')).toBeNull();
  });

  it('redirects unauthenticated requests to protected paths', async () => {
    mockGetSessionCookie.mockReturnValue(null);
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/dashboard'));
    const location = response.headers.get('location');
    expect(location).toBeTruthy();
    expect(location).toContain('/auth');
    expect(location).toContain('redirect=%2Fdashboard');
  });

  it('allows authenticated requests to protected paths', async () => {
    mockGetSessionCookie.mockReturnValue('session-token-value');
    const { proxy } = await import('@/proxy');

    const response = proxy(makeRequest('/dashboard'));
    expect(response.headers.get('location')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// catch-all route handler tests
// ---------------------------------------------------------------------------

describe('catch-all route handler', () => {
  it('exports GET and POST handlers', async () => {
    const routeModule = await import('@/app/api/auth/[...all]/route');
    expect(routeModule.GET).toBeDefined();
    expect(routeModule.POST).toBeDefined();
    expect(typeof routeModule.GET).toBe('function');
    expect(typeof routeModule.POST).toBe('function');
  });
});
