# Phase 6: Auth & Database Foundation - Research

**Researched:** 2026-03-17
**Domain:** Authentication, database migration, session management, email verification, API key encryption
**Confidence:** HIGH

## Summary

Phase 6 transforms ResumeForge from a single-user local app into a multi-user authenticated platform. The work spans four domains: (1) Better Auth integration with email/password and Google OAuth, (2) Drizzle Kit migration system replacing raw CREATE TABLE IF NOT EXISTS, (3) user-scoping of all existing data, and (4) encrypted per-user API key storage. The existing codebase has zero auth infrastructure -- no middleware/proxy, no userId columns, no session management, and no protected routes. All 8 existing API routes are completely unprotected.

Better Auth v1.5.5 is the auth framework, confirmed compatible with Next.js 16, Drizzle ORM, and better-sqlite3. It uses scrypt for password hashing (not bcrypt), has built-in email verification, and provides `toNextJsHandler` for App Router route handlers. Resend handles transactional email delivery. The database migration involves adding 4 auth tables (user, session, account, verification), 1 user_settings table, adding userId FK columns to experience_bank and job_descriptions, and switching from raw SQL init to Drizzle Kit programmatic migration runner.

**Primary recommendation:** Install better-auth and resend, configure auth with email verification via Resend, create Drizzle Kit migrations for all schema changes, add proxy.ts for route protection with defense-in-depth session verification in every API route, and version the Zustand persist store before any schema changes.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Single /auth page with Login/Sign Up toggle tabs (not separate pages)
- Google OAuth "Continue with Google" button prominently on top, "or" separator, then email/password form below
- Premium design matching v2 direction (dark+light mode ready from day one)
- Email verification required before access -- users must click email verification link before using the app
- Transactional email via Resend (lightweight, dev-friendly)
- Branded HTML email with ResumeForge logo and prominent "Verify Email" button
- Unverified users see a "check your email" page after signup, cannot access protected routes
- Minimum 8 characters password only -- no forced special chars/numbers/uppercase
- Vague error messages for security: "Invalid email or password" for login failures
- Do not reveal whether an email exists in the system
- After email verification, new users land directly on the dashboard (empty state with CTAs)
- No onboarding wizard -- self-guided from dashboard
- Public routes: / (landing page, Phase 7) and /auth (login/signup/verify) only
- All other routes redirect to /auth when unauthenticated
- Defense-in-depth: Next.js proxy as first gate PLUS every API route independently verifies session (CVE-2025-29927 mitigation)
- Session expiry: redirect to /auth?redirect={current_url}, return after re-login
- 30-day session duration, refresh token extends on activity, JWT strategy
- Auto-assign existing experience bank entries and JDs to the first user who signs up
- Add userId column to experience_bank and job_descriptions tables via migration
- Backfill existing rows with first user's ID
- Switch from raw CREATE TABLE IF NOT EXISTS to Drizzle Kit migrations
- Migration files committed to git, versioned, repeatable
- Auth tables (users, accounts, sessions, verifications) created via migration
- Add persist version number to useResumeStore, write migration function for schema changes
- Per-user encrypted API key column added to user settings table in this phase
- AES-256 encryption with SERVER_ENCRYPTION_KEY from .env
- Server-side .env ANTHROPIC_API_KEY as fallback for development only
- If user has no API key set, AI features blocked with clear message + link to settings
- Non-AI features (editor, resume bank, kanban) work without a key

### Claude's Discretion
- Better Auth configuration details (JWT vs session strategy specifics)
- Exact auth table schema (follow Better Auth defaults)
- Drizzle Kit configuration and migration file naming
- Encryption implementation details (IV generation, cipher mode)
- Middleware implementation pattern
- Test approach for auth flows

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | User can sign up with email and password | Better Auth `emailAndPassword: { enabled: true }` with scrypt hashing, 8-char min via `minPasswordLength`. Resend for verification email. |
| AUTH-02 | User can sign in with Google OAuth | Better Auth `socialProviders.google` config, Google Cloud Console OAuth credentials, callback URL at `/api/auth/callback/google` |
| AUTH-03 | User session persists across browser refresh | Better Auth session with `expiresIn: 30 days`, `updateAge: 2 days`, cookie-based sessions stored in SQLite |
| AUTH-04 | Unauthenticated users are redirected to login from protected routes | `proxy.ts` with `getSessionCookie()` for optimistic redirect + `auth.api.getSession()` in each API route/server component for defense-in-depth |
| AUTH-05 | User can log out | Better Auth `signOut()` client-side function clears session cookie and database session record |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| better-auth | ^1.5.5 | Auth framework (server + client) | Auth.js team joined Better Auth; native Drizzle + SQLite; built-in email verification, social providers, session management. v1.5.5 confirmed compatible with Next.js 16. |
| resend | ^6.9.2 | Transactional email delivery | User-decided. 1.6M weekly downloads, dev-friendly API, free tier (100 emails/day). Used for email verification. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| drizzle-kit | ^0.31.9 (already installed) | Migration generation and running | Generate SQL migrations from schema changes, apply them programmatically at startup |
| drizzle-orm | ^0.45.1 (already installed) | Type-safe queries with userId scoping | All existing + new database operations |
| better-sqlite3 | ^12.6.2 (already installed) | SQLite driver | Passed directly to Better Auth and Drizzle |
| zod | ^4.3.6 (already installed) | Auth form validation | Validate email, password, signup/login forms |
| zustand | ^5.0.11 (already installed) | Client state with persist versioning | Add version + migrate to existing resume-store |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| better-auth | Auth.js v5 (NextAuth) | Auth.js entering maintenance mode; Drizzle SQLite adapter has known sync/async bugs; no native email verification |
| better-auth | Clerk / Auth0 | Per-MAU pricing, vendor lock-in, not appropriate for self-hosted/personal tool |
| resend | nodemailer + SMTP | More complex setup, no managed delivery, need SMTP server |
| resend | AWS SES | Overkill for verification emails, complex IAM setup |

**Installation:**
```bash
npm install better-auth resend
```

**Important correction from STACK.md:** bcryptjs is NOT needed. Better Auth uses scrypt internally for password hashing. The STACK.md incorrectly listed bcryptjs as a required peer dependency.

## Architecture Patterns

### Recommended Project Structure
```
src/
  lib/
    auth.ts                        # Better Auth server config (betterAuth())
    auth-client.ts                 # Client-side auth hooks (createAuthClient())
    auth-helpers.ts                # requireAuth() helper for API routes
    db/
      index.ts                     # Modified: programmatic migration runner replaces raw SQL
      schema.ts                    # Modified: auth tables + userId columns added
      bank-repository.ts           # Modified: all queries accept and filter by userId
      jd-repository.ts             # Modified: all queries accept and filter by userId
      migrations/                  # New: migration runner entry point
    crypto/
      api-key-encryption.ts        # AES-256-GCM encrypt/decrypt for API keys
  app/
    api/
      auth/
        [...all]/
          route.ts                 # Better Auth catch-all handler
      bank/route.ts                # Modified: auth check added
      bank/[id]/route.ts           # Modified: auth check added
      jd/route.ts                  # Modified: auth check added
      jd/[id]/route.ts             # Modified: auth check added
      jd/[id]/analyze/route.ts     # Modified: auth check added
      tailor/route.ts              # Modified: auth check added
      compile/route.ts             # Modified: auth check added
      parse/route.ts               # Modified: auth check added
    auth/
      page.tsx                     # Login/signup page with toggle tabs
      verify/
        page.tsx                   # "Check your email" page
    layout.tsx                     # Modified: add suppressHydrationWarning
  proxy.ts                         # NEW: route protection (replaces middleware.ts in Next.js 16)
drizzle/                           # NEW: generated migration SQL files
  0000_initial.sql
  0001_add_auth_tables.sql
  0002_add_userid_columns.sql
  meta/
    _journal.json
```

### Pattern 1: Better Auth Server Configuration
**What:** Central auth configuration connecting Better Auth to the existing database
**When to use:** Single configuration file, imported by route handler and API helpers
**Example:**
```typescript
// src/lib/auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "./db";
import * as schema from "./db/schema";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(getDb(), {
    provider: "sqlite",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    autoSignIn: false, // don't auto-sign-in; must verify email first
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await resend.emails.send({
        from: "ResumeForge <noreply@yourdomain.com>",
        to: user.email,
        subject: "Verify your email - ResumeForge",
        html: buildVerificationEmailHTML(url), // branded HTML template
      });
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,   // 30 days
    updateAge: 60 * 60 * 24 * 2,    // refresh every 2 days of activity
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,               // 5-minute cache avoids DB hit per request
      strategy: "compact",
    },
  },
  plugins: [nextCookies()],
});
```
**Source:** [Better Auth Installation](https://better-auth.com/docs/installation), [Better Auth Email/Password](https://better-auth.com/docs/authentication/email-password), [Better Auth Session Management](https://better-auth.com/docs/concepts/session-management)

### Pattern 2: Client-Side Auth Hooks
**What:** Typed auth hooks for React components
**When to use:** Any component needing session state, login/logout/signup actions
**Example:**
```typescript
// src/lib/auth-client.ts
import { createAuthClient } from "better-auth/react";

export const {
  useSession,
  signIn,
  signUp,
  signOut,
  sendVerificationEmail,
} = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
});
```
**Source:** [Better Auth Basic Usage](https://better-auth.com/docs/basic-usage)

### Pattern 3: Defense-in-Depth API Route Protection
**What:** Every API route independently verifies the session, never relying on proxy alone
**When to use:** All existing and new API routes
**Example:**
```typescript
// src/lib/auth-helpers.ts
import { auth } from "./auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function requireAuth() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { session: null, error: NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    )};
  }
  return { session, error: null };
}

// Usage in API route:
export async function GET(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;
  const entries = await bankRepository.findAll({ userId });
  return NextResponse.json(entries);
}
```
**Source:** [Better Auth Next.js Integration](https://better-auth.com/docs/integrations/next), [Better Auth Basic Usage](https://better-auth.com/docs/basic-usage)

### Pattern 4: Proxy-Based Route Protection (Next.js 16)
**What:** Fast optimistic redirect for unauthenticated users at the network layer
**When to use:** Proxy file at project root, runs before page rendering
**Example:**
```typescript
// src/proxy.ts (or proxy.ts at root, per Next.js 16 convention)
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  // Public routes
  const publicPaths = ["/", "/auth"];
  const isPublic = publicPaths.some(p => pathname === p || pathname.startsWith(p + "/"));
  const isApi = pathname.startsWith("/api/");

  if (!isPublic && !isApi && !sessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```
**Note:** `getSessionCookie()` only checks cookie existence, not validity. This is the FIRST gate only. API routes must independently verify sessions via `auth.api.getSession()`.
**Source:** [Better Auth Next.js Integration](https://better-auth.com/docs/integrations/next), [Next.js proxy.ts docs](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)

### Pattern 5: Programmatic Drizzle Migration Runner
**What:** Replace raw CREATE TABLE IF NOT EXISTS with Drizzle Kit migrations at startup
**When to use:** Database initialization in initDb()
**Example:**
```typescript
// src/lib/db/index.ts (modified)
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

let dbInstance = null;
let sqliteInstance = null;

export function initDb(dbPath?: string) {
  if (sqliteInstance) sqliteInstance.close();

  const path = dbPath ?? process.env.DATABASE_PATH ?? ".data/resumeforge.db";
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });

  sqliteInstance = new Database(path);
  sqliteInstance.pragma("journal_mode = WAL");

  dbInstance = drizzle(sqliteInstance, { schema });

  // Run pending migrations instead of raw CREATE TABLE
  if (path !== ":memory:") {
    migrate(dbInstance, { migrationsFolder: "./drizzle" });
  }

  return dbInstance;
}
```
**Source:** [Drizzle ORM Migrations](https://orm.drizzle.team/docs/migrations)

### Pattern 6: AES-256-GCM API Key Encryption
**What:** Server-side encryption for user API keys using Node.js built-in crypto
**When to use:** Storing and retrieving user Anthropic API keys
**Example:**
```typescript
// src/lib/crypto/api-key-encryption.ts
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 32;

export function encryptApiKey(plaintext: string): string {
  const masterKey = process.env.SERVER_ENCRYPTION_KEY;
  if (!masterKey) throw new Error("SERVER_ENCRYPTION_KEY not set");

  const salt = randomBytes(SALT_LENGTH);
  const key = scryptSync(masterKey, salt, KEY_LENGTH);
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Format: v1:<salt>:<iv>:<authTag>:<ciphertext> (all base64)
  return `v1:${salt.toString("base64")}:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptApiKey(encrypted: string): string {
  const masterKey = process.env.SERVER_ENCRYPTION_KEY;
  if (!masterKey) throw new Error("SERVER_ENCRYPTION_KEY not set");

  const [version, saltB64, ivB64, authTagB64, ciphertextB64] = encrypted.split(":");
  if (version !== "v1") throw new Error(`Unknown encryption version: ${version}`);

  const salt = Buffer.from(saltB64, "base64");
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(authTagB64, "base64");
  const ciphertext = Buffer.from(ciphertextB64, "base64");

  const key = scryptSync(masterKey, salt, KEY_LENGTH);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return decipher.update(ciphertext) + decipher.final("utf8");
}
```
**Source:** [Node.js crypto docs](https://nodejs.org/api/crypto.html), [AES-256-GCM patterns](https://gist.github.com/AndiDittrich/4629e7db04819244e843)

### Pattern 7: Zustand Persist Version Migration
**What:** Add version number and migrate function to prevent data loss on store schema changes
**When to use:** Before any changes to the resume-store shape
**Example:**
```typescript
// In useResumeStore persist options
{
  name: "resume-forge-storage",
  version: 1, // ADD THIS FIRST before any shape changes
  partialize: (state) => ({
    document: state.document,
    onboardingComplete: state.onboardingComplete,
  }),
  migrate: (persistedState: unknown, version: number) => {
    const state = persistedState as Record<string, unknown>;
    if (version === 0) {
      // Pre-versioning users: shape is already correct, just return as-is
      return state;
    }
    return state;
  },
}
```
**Source:** [Zustand Persist Middleware Reference](https://zustand.docs.pmnd.rs/reference/middlewares/persist)

### Anti-Patterns to Avoid
- **Relying on proxy alone for auth:** CVE-2025-29927 showed proxy/middleware can be bypassed. ALWAYS verify sessions in API routes independently.
- **Trusting client-provided userId:** NEVER accept userId from request body. ALWAYS extract from server-side session via `auth.api.getSession()`.
- **Storing API keys in localStorage:** API keys must be server-side only, encrypted at rest. Never expose to the browser.
- **Using raw CREATE TABLE IF NOT EXISTS after migration adoption:** This causes a split brain where migrated DBs and fresh DBs have different schemas.
- **Adding NOT NULL userId without backfill:** SQLite rejects ALTER TABLE ADD COLUMN NOT NULL without a DEFAULT on existing rows.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Password hashing | Custom bcrypt/scrypt wrapper | Better Auth built-in scrypt | Better Auth handles hashing internally; custom code risks timing attacks |
| Session tokens | JWT library + cookie management | Better Auth session management | Session creation, validation, refresh, revocation all handled |
| OAuth flow | Manual Google OAuth2 redirect/callback | Better Auth socialProviders.google | OAuth state, PKCE, token exchange, account linking handled automatically |
| Email verification tokens | UUID + database + expiry checking | Better Auth emailVerification plugin | Token generation, expiry, validation, auto-cleanup handled |
| CSRF protection | Custom CSRF token middleware | Better Auth built-in CSRF | Origin check + SameSite cookies built into Better Auth |
| Cookie management | Manual Set-Cookie headers | Better Auth + nextCookies plugin | httpOnly, secure, SameSite, path all configured correctly |
| Database migrations | Manual ALTER TABLE scripts | Drizzle Kit generate + migrate | Handles SQLite limitations (no ALTER COLUMN) via create-copy-drop-rename pattern |

**Key insight:** Better Auth is comprehensive -- it handles password hashing (scrypt), session management, CSRF, cookies, email verification tokens, and OAuth flows. The only custom code needed is the Resend email sending function and the API key encryption module.

## Common Pitfalls

### Pitfall 1: Unprotected Existing API Routes After Adding Auth UI
**What goes wrong:** Auth page works beautifully, but all 8 existing API routes (`/api/bank`, `/api/bank/[id]`, `/api/compile`, `/api/parse`, `/api/tailor`, `/api/jd`, `/api/jd/[id]`, `/api/jd/[id]/analyze`) remain completely unprotected. Any user can read/modify any data via direct API calls.
**Why it happens:** Auth is often implemented as a "login gate" UI, but the real security boundary is the API layer.
**How to avoid:** Create a `requireAuth()` helper and add it to ALL 8 existing API routes. Test each route with curl and no session cookie -- all must return 401.
**Warning signs:** API routes return 200 with data even when no session cookie is present.

### Pitfall 2: SQLite NOT NULL Column on Existing Rows
**What goes wrong:** `ALTER TABLE experience_bank ADD COLUMN user_id TEXT NOT NULL` fails because existing rows have no value for the new column.
**Why it happens:** SQLite rejects NOT NULL without DEFAULT on tables with existing data.
**How to avoid:** Three-step migration: (1) ADD COLUMN as nullable, (2) UPDATE to backfill, (3) recreate table with NOT NULL constraint using create-copy-drop-rename pattern. Drizzle Kit handles this automatically in generated migrations.
**Warning signs:** Migration errors on databases with existing data; tests pass on fresh in-memory DBs but fail on production DBs.

### Pitfall 3: Better Auth catch-all Route Path
**What goes wrong:** Auth endpoints return 404 because the catch-all route is at the wrong path.
**Why it happens:** Better Auth defaults to `/api/auth` basePath. The catch-all must be at `app/api/auth/[...all]/route.ts` (not `[...nextauth]`, not `[...slug]`).
**How to avoid:** Use exactly `[...all]` as the directory name. Verify by calling `GET /api/auth/get-session` and checking it returns a response (even if null session).
**Warning signs:** 404 on any `/api/auth/*` endpoint; Google OAuth callback fails.

### Pitfall 4: Zustand localStorage Data Loss During Migration
**What goes wrong:** Users' existing resume document disappears after the v2 update because the store shape changed without a version migration.
**Why it happens:** Current persist options have NO `version` number. Zustand shallow-merges old shape with new initial state, potentially losing or corrupting data.
**How to avoid:** Add `version: 1` to the persist options BEFORE changing anything else. Ship this as the very first change. Then future shape changes can use `version: 2` with a proper migrate function.
**Warning signs:** Users report their resume disappeared; onboarding screen reappears for existing users.

### Pitfall 5: better-sqlite3 in Edge Runtime
**What goes wrong:** `proxy.ts` tries to import the full `auth` object which loads `better-sqlite3`, but proxy runs in Edge Runtime where native addons are not available.
**Why it happens:** Better Auth's database adapter loads better-sqlite3, which has native C++ bindings incompatible with Edge Runtime.
**How to avoid:** In `proxy.ts`, use ONLY `getSessionCookie()` from `better-auth/cookies` (lightweight, no DB access). NEVER import `auth` from `lib/auth.ts` in the proxy. Full session validation happens in API routes and server components where Node.js runtime is available. Alternatively, Next.js 16 supports Node.js runtime in proxy -- but the cookie-only approach is faster and safer.
**Warning signs:** Build errors mentioning native modules; runtime errors about `better-sqlite3` in Edge.

### Pitfall 6: Email Enumeration via Error Messages
**What goes wrong:** Signup says "email already exists" and login says "user not found" -- revealing which emails are registered.
**Why it happens:** Default error handling often leaks this information.
**How to avoid:** Better Auth with `requireEmailVerification` already follows OWASP standards -- it returns identical responses whether the email exists or not. For custom error handling, always show "Invalid email or password" for all login failures. For signup, do not reveal if the email is already taken.
**Warning signs:** Different error messages for "email exists" vs "wrong password" on login page.

### Pitfall 7: Cookie Caching Stale Session After Logout
**What goes wrong:** User logs out but the cookie cache still contains a "valid" session for up to `maxAge` seconds, allowing brief unauthorized access.
**Why it happens:** Cookie cache is designed for performance, not real-time invalidation.
**How to avoid:** On logout, Better Auth's `signOut()` clears both the session cookie and the cache cookie. Ensure your logout flow uses the official `signOut()` function, not manual cookie deletion. Set `cookieCache.maxAge` to a reasonable value (5 minutes recommended).
**Warning signs:** User appears still logged in for a few minutes after clicking logout.

## Code Examples

### Catch-All Route Handler
```typescript
// src/app/api/auth/[...all]/route.ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const { GET, POST } = toNextJsHandler(auth);
```

### Auth Page Client-Side Sign In
```typescript
// Using Better Auth client
import { signIn, signUp } from "@/lib/auth-client";

// Email/password login
const handleLogin = async (email: string, password: string) => {
  const result = await signIn.email({ email, password });
  if (result.error) {
    // Show "Invalid email or password" -- vague for security
    setError("Invalid email or password");
  }
};

// Google OAuth
const handleGoogleLogin = async () => {
  await signIn.social({
    provider: "google",
    callbackURL: "/", // redirect after successful auth
  });
};

// Email/password signup
const handleSignup = async (name: string, email: string, password: string) => {
  const result = await signUp.email({ name, email, password });
  if (result.error) {
    setError(result.error.message);
  } else {
    // Redirect to "check your email" page
    router.push("/auth/verify");
  }
};
```

### Database Schema with userId Columns
```typescript
// src/lib/db/schema.ts additions
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// Existing tables get userId column
export const experienceBank = sqliteTable("experience_bank", {
  // ... existing columns ...
  userId: text("user_id").notNull(), // NEW: foreign key to user table
});

export const jobDescriptions = sqliteTable("job_descriptions", {
  // ... existing columns ...
  userId: text("user_id").notNull(), // NEW: foreign key to user table
});

// New table for user settings (including encrypted API key)
export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id").primaryKey(), // FK to user.id
  encryptedApiKey: text("encrypted_api_key"), // AES-256-GCM encrypted
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
```

### Repository Pattern with userId Scoping
```typescript
// Modified bank-repository.ts pattern
async findAll(userId: string, filters?: FindAllFilters) {
  const db = getDb();
  const conditions = [eq(experienceBank.userId, userId)]; // ALWAYS filter by userId

  if (filters?.archived === true) {
    conditions.push(eq(experienceBank.archived, true));
  } else {
    conditions.push(eq(experienceBank.archived, false));
  }

  return db.select().from(experienceBank).where(and(...conditions));
}
```

### Data Migration: Backfill userId
```sql
-- In Drizzle Kit generated migration SQL
-- Step 1: Add nullable column
ALTER TABLE experience_bank ADD COLUMN user_id TEXT;
ALTER TABLE job_descriptions ADD COLUMN user_id TEXT;

-- Step 2: Backfill will be done programmatically after first user signup
-- (not in migration SQL -- handled in application code)
```

### First-User Backfill Logic
```typescript
// After first user signs up, backfill orphaned data
async function backfillOrphanedData(userId: string) {
  const db = getDb();

  await db.update(experienceBank)
    .set({ userId })
    .where(isNull(experienceBank.userId));

  await db.update(jobDescriptions)
    .set({ userId })
    .where(isNull(jobDescriptions.userId));
}
```

### Environment Variables Required
```env
# Auth
BETTER_AUTH_SECRET=<random-64-char-hex-string>
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth
GOOGLE_CLIENT_ID=<from-google-console>
GOOGLE_CLIENT_SECRET=<from-google-console>

# Email (Resend)
RESEND_API_KEY=<from-resend-dashboard>

# Encryption
SERVER_ENCRYPTION_KEY=<random-64-char-hex-string>

# Existing
ANTHROPIC_API_KEY=<dev-fallback-only>
DATABASE_PATH=.data/resumeforge.db
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Auth.js v5 (NextAuth) | Better Auth | Sep 2025 (Auth.js team joined) | Better Auth is now recommended for new projects |
| middleware.ts | proxy.ts | Next.js 16 (Oct 2025) | Rename function + file; Edge -> Node.js runtime default |
| bcrypt for password hashing | scrypt (Better Auth default) | 2025 | scrypt is memory-hard, OWASP-preferred over bcrypt |
| Raw CREATE TABLE IF NOT EXISTS | Drizzle Kit migrations | Standard since Drizzle Kit stable | Enables schema evolution with existing data |
| AES-256-CBC | AES-256-GCM | Security best practice | GCM provides authentication (integrity) in addition to confidentiality |
| Zustand persist without version | Version + migrate pattern | Zustand 4+ | Enables safe store schema evolution without data loss |

**Deprecated/outdated:**
- `bcryptjs` peer dependency: NOT needed for Better Auth (uses scrypt internally). The v2 STACK.md incorrectly listed this.
- `middleware.ts`: Renamed to `proxy.ts` in Next.js 16. Old name still works but is deprecated.
- `edge` runtime for auth middleware: Next.js 16 proxy runs Node.js by default, avoiding native module issues.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.0.18 |
| Config file | vitest.config.ts |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | Email/password signup creates user, sends verification email | integration | `npx vitest run src/__tests__/auth-signup.test.ts -x` | No -- Wave 0 |
| AUTH-01 | Password validation (min 8 chars) | unit | `npx vitest run src/__tests__/auth-validation.test.ts -x` | No -- Wave 0 |
| AUTH-02 | Google OAuth initiates flow and creates account | integration | `npx vitest run src/__tests__/auth-oauth.test.ts -x` | No -- Wave 0 |
| AUTH-03 | Session persists: getSession returns valid user after cookie set | integration | `npx vitest run src/__tests__/auth-session.test.ts -x` | No -- Wave 0 |
| AUTH-04 | Protected API routes return 401 without session | integration | `npx vitest run src/__tests__/auth-protection.test.ts -x` | No -- Wave 0 |
| AUTH-04 | All 8 existing routes reject unauthenticated requests | integration | `npx vitest run src/__tests__/auth-protection.test.ts -x` | No -- Wave 0 |
| AUTH-05 | signOut clears session, subsequent getSession returns null | integration | `npx vitest run src/__tests__/auth-session.test.ts -x` | No -- Wave 0 |
| DB-MIG | Drizzle migrations run on fresh DB without errors | integration | `npx vitest run src/__tests__/db-migration.test.ts -x` | No -- Wave 0 |
| DB-MIG | userId backfill populates orphaned rows | integration | `npx vitest run src/__tests__/db-migration.test.ts -x` | No -- Wave 0 |
| DB-MIG | Repositories filter by userId (no cross-user leakage) | unit | `npx vitest run src/__tests__/repository-scoping.test.ts -x` | No -- Wave 0 |
| CRYPTO | API key encrypt/decrypt round-trip | unit | `npx vitest run src/__tests__/api-key-encryption.test.ts -x` | No -- Wave 0 |
| STORE | Zustand persist migration from version 0 to 1 | unit | `npx vitest run src/__tests__/store-migration.test.ts -x` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/auth-signup.test.ts` -- covers AUTH-01 (email/password signup flow)
- [ ] `src/__tests__/auth-validation.test.ts` -- covers AUTH-01 (password validation)
- [ ] `src/__tests__/auth-oauth.test.ts` -- covers AUTH-02 (Google OAuth)
- [ ] `src/__tests__/auth-session.test.ts` -- covers AUTH-03, AUTH-05 (session persistence, logout)
- [ ] `src/__tests__/auth-protection.test.ts` -- covers AUTH-04 (route protection, 401 responses)
- [ ] `src/__tests__/db-migration.test.ts` -- covers DB migration and userId backfill
- [ ] `src/__tests__/repository-scoping.test.ts` -- covers userId-scoped queries
- [ ] `src/__tests__/api-key-encryption.test.ts` -- covers AES-256-GCM encrypt/decrypt
- [ ] `src/__tests__/store-migration.test.ts` -- covers Zustand persist version migration

## Open Questions

1. **Proxy.ts file location in Next.js 16**
   - What we know: Next.js 16 renamed middleware.ts to proxy.ts. The project has neither file currently.
   - What's unclear: Whether proxy.ts should be at project root or inside `src/` (the project uses `src/` directory). Next.js docs show root-level placement.
   - Recommendation: Place at project root initially (`proxy.ts`), matching Next.js docs. Test and adjust if needed.

2. **Better Auth schema generation vs manual Drizzle schema**
   - What we know: Better Auth can auto-generate its schema via `npx @better-auth/cli generate --output ./src/lib/db/auth-schema.ts`. Or you can write it manually.
   - What's unclear: Whether to use the CLI-generated schema or hand-write it to keep all schema in one file.
   - Recommendation: Use CLI to generate initially (`npx @better-auth/cli generate`), then integrate the output into the existing `schema.ts`. Run `drizzle-kit generate` to create migration SQL from the combined schema.

3. **In-memory database for tests with migrations**
   - What we know: Current tests use `initDb(":memory:")`. Migration runner needs a folder of SQL files.
   - What's unclear: Whether Drizzle's `migrate()` works cleanly with in-memory SQLite (no file path for migration journal).
   - Recommendation: For test DBs, either (a) run migrations on `:memory:` (should work -- Drizzle stores journal in the DB itself), or (b) provide a test helper that applies schema directly via raw SQL for speed. Verify during Wave 0.

4. **Cookie cache + logout timing**
   - What we know: Cookie cache with 5-minute maxAge means a stale session could persist briefly after logout.
   - What's unclear: Whether Better Auth's signOut actively invalidates the cookie cache or only the session record.
   - Recommendation: Set maxAge to 5 minutes (reasonable tradeoff). Test logout behavior. If stale sessions are observed, reduce maxAge or add `disableCookieCache: true` to sensitive operations.

## Sources

### Primary (HIGH confidence)
- [Better Auth Installation](https://better-auth.com/docs/installation) -- core setup
- [Better Auth Email/Password](https://better-auth.com/docs/authentication/email-password) -- email auth config, password hashing (scrypt default), minPasswordLength
- [Better Auth Session Management](https://better-auth.com/docs/concepts/session-management) -- expiresIn, updateAge, cookieCache options
- [Better Auth Next.js Integration](https://better-auth.com/docs/integrations/next) -- proxy.ts, getSessionCookie, toNextJsHandler, server component auth
- [Better Auth Drizzle Adapter](https://better-auth.com/docs/adapters/drizzle) -- drizzleAdapter with provider: "sqlite", schema mapping
- [Better Auth Database Schema](https://better-auth.com/docs/concepts/database) -- user, session, account, verification table structures
- [Better Auth Options Reference](https://better-auth.com/docs/reference/options) -- full configuration reference
- [Better Auth Google OAuth](https://better-auth.com/docs/authentication/google) -- socialProviders.google setup
- [Better Auth Email Concepts](https://better-auth.com/docs/concepts/email) -- sendVerificationEmail, sendOnSignUp, autoSignInAfterVerification
- [Drizzle ORM Migrations](https://orm.drizzle.team/docs/migrations) -- programmatic migrate() function
- [Drizzle Kit CLI](https://orm.drizzle.team/kit-docs/overview) -- generate, migrate commands
- [Next.js proxy.ts docs](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) -- proxy convention in Next.js 16
- [Node.js crypto module](https://nodejs.org/api/crypto.html) -- AES-256-GCM, scryptSync, createCipheriv

### Secondary (MEDIUM confidence)
- [Better Auth 1.5 Release Blog](https://better-auth.com/blog/1-5) -- Next.js 16 compatibility confirmed
- [Better Auth CLI](https://better-auth.com/docs/concepts/cli) -- schema generation workflow
- [Resend npm](https://www.npmjs.com/package/resend) -- v6.9.2, 1.6M weekly downloads
- [Resend Send with Node.js](https://resend.com/docs/send-with-nodejs) -- API usage
- [Email verification with Better Auth tutorial](https://dev.to/devrayat000/email-verification-with-better-auth-basics-tutorial-ep-2-3mm3) -- step-by-step patterns
- [Zustand Persist Middleware Reference](https://zustand.docs.pmnd.rs/reference/middlewares/persist) -- version + migrate options

### Tertiary (LOW confidence)
- [CVE-2025-29927 context for defense-in-depth](https://auth0.com/blog/whats-new-nextjs-16/) -- middleware bypass vulnerability motivating dual auth checks
- [AES-256-GCM with scrypt patterns](https://gist.github.com/AndiDittrich/4629e7db04819244e843) -- community encryption patterns
- [Better Auth Issue #6439](https://github.com/better-auth/better-auth/issues/6439) -- Next.js 16 peer dep issue (resolved in 1.5.x)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- Better Auth v1.5.5 officially supports Next.js 16 + Drizzle + SQLite; Resend is well-documented
- Architecture: HIGH -- patterns verified against official Better Auth and Drizzle docs
- Pitfalls: HIGH -- based on actual codebase analysis of 8 unprotected API routes, raw SQL init, and versionless Zustand persist
- Encryption: MEDIUM -- AES-256-GCM with scrypt is well-established but the specific versioned format is a custom pattern
- Session config: MEDIUM -- 30-day expiry + 2-day updateAge + 5-min cookie cache is a reasonable configuration but cookie cache invalidation on logout needs testing

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (30 days -- stable libraries, no fast-moving changes expected)

---
*Phase: 06-auth-database-foundation*
*Research completed: 2026-03-17*
