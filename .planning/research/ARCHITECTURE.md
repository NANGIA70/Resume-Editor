# Architecture Research: ResumeForge v2 Integration

**Domain:** Job application platform -- auth, multi-resume, application tracking, dashboard, premium UI
**Researched:** 2026-03-16
**Confidence:** HIGH (based on existing codebase analysis + verified library docs)

---

## Executive Summary

ResumeForge v2 transforms a single-user, single-resume tool into a multi-user platform. The core architectural challenge is migrating resume state from client-side Zustand (localStorage) to server-side SQLite while preserving the existing editor, tailoring, and analysis subsystems.

This document maps every integration point between new v2 features and the existing architecture, identifies new components and data flows, defines the schema evolution, and recommends a build order that respects existing dependencies.

---

## Current Architecture Snapshot

```
+---------------------------------------------------------------------+
|                         PAGES (App Router)                           |
|  /           -> Editor (onboarding OR split-pane)                    |
|  /jd         -> JD input, keyword editing, tailoring trigger         |
|  /bank       -> Experience bank CRUD                                 |
+---------------------------------------------------------------------+
|                     CLIENT STATE (Zustand)                            |
|  useResumeStore     -> ResumeDocument (persisted to localStorage)    |
|  useTailoringStore  -> JD context, suggestions (ephemeral)           |
|  useAnalysisStore   -> ATS scores, section scores (ephemeral)        |
+---------------------------------------------------------------------+
|                     API ROUTES (Next.js Route Handlers)               |
|  POST /api/compile  -> LaTeX compilation -> PDF                      |
|  POST /api/parse    -> PDF/LaTeX upload -> ResumeDocument             |
|  POST /api/tailor   -> AI tailoring (Claude Sonnet)                  |
|  GET|POST /api/jd   -> JD CRUD                                      |
|  GET|POST /api/bank -> Experience bank CRUD                          |
|  POST /api/jd/[id]/analyze -> JD analysis (Claude Haiku)            |
+---------------------------------------------------------------------+
|                     SERVER (SQLite + Drizzle ORM)                     |
|  experience_bank    -> Professional inventory entries                 |
|  job_descriptions   -> Saved JDs with cached analysis                |
+---------------------------------------------------------------------+
|                     AI PIPELINE                                       |
|  Claude Haiku       -> JD analysis, resume parsing                   |
|  Claude Sonnet      -> Resume tailoring, bullet rewriting            |
+---------------------------------------------------------------------+
|                     COMPILATION                                       |
|  pdflatex           -> LaTeX -> PDF (child_process)                  |
+---------------------------------------------------------------------+
```

### Key Characteristics of Current Architecture

1. **Single-resume model**: One `ResumeDocument` in Zustand, persisted to localStorage under key `resume-forge-storage`
2. **No user concept**: No `userId` column anywhere in the database, no auth
3. **Client-side resume state**: The resume lives in the browser, not the database. Server only stores experience bank and JDs
4. **Hardcoded navigation**: Header links in each page component, no shared shell/layout
5. **Tailwind v4 + shadcn/ui**: Already has dark mode CSS variables (OKLCH) and `@custom-variant dark` defined in `globals.css`, but no theme toggle or `next-themes` integration
6. **Session-based page communication**: Tailoring state passed between /jd and / via `sessionStorage`
7. **dnd-kit already installed**: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/modifiers` used for section/entry/bullet reordering in editor

---

## v2 Target Architecture

```
+---------------------------------------------------------------------+
|                      PAGES (App Router)                              |
|  /                -> Landing page (public)                           |
|  /auth/signin     -> Email + Google OAuth sign-in                    |
|  /auth/signup     -> Registration                                    |
|  /dashboard       -> Activity feed, stats, pipeline summary          |
|  /resumes         -> Resume bank (card grid)                         |
|  /editor/[id]     -> Resume editor (split-pane, tabs)               |
|  /applications    -> Kanban board tracker                            |
|  /jd              -> JD input (modified: resume picker added)       |
|  /bank            -> Experience bank (unchanged logic)              |
|  /settings        -> Profile, API key, theme, defaults              |
+---------------------------------------------------------------------+
|  LAYOUT SHELL (authenticated routes only)                            |
|  +-------------+-----------------------------------------------+    |
|  | Sidebar Nav |               Page Content                    |    |
|  | Dashboard   |                                               |    |
|  | Resumes     |   (varies by route)                           |    |
|  | Applications|                                               |    |
|  | Exp Bank    |                                               |    |
|  | Settings    |                                               |    |
|  +-------------+-----------------------------------------------+    |
+---------------------------------------------------------------------+
|                     AUTH (Auth.js v5 + Drizzle Adapter)               |
|  middleware.ts     -> Session cookie check (optimistic gate)         |
|  auth.ts           -> NextAuth config, providers, adapter            |
|  /api/auth/[...nextauth] -> OAuth + credentials routes              |
+---------------------------------------------------------------------+
|                     CLIENT STATE (Zustand -- scoped)                  |
|  useResumeStore    -> MODIFIED: active resume doc (no localStorage)  |
|  useTailoringStore -> Unchanged (ephemeral)                          |
|  useAnalysisStore  -> Unchanged (ephemeral)                          |
|  useAppStore       -> NEW: global UI state (sidebar, theme prefs)    |
+---------------------------------------------------------------------+
|                     API ROUTES (extended)                             |
|  EXISTING (all get userId guard):                                    |
|    /api/compile, /api/parse, /api/tailor, /api/jd/*, /api/bank/*   |
|  NEW:                                                                |
|    /api/resumes          -> Resume CRUD (multi-resume)              |
|    /api/resumes/[id]     -> Single resume operations                |
|    /api/applications     -> Application CRUD                        |
|    /api/applications/[id]-> Single application + status updates     |
|    /api/dashboard/stats  -> Aggregated stats for dashboard          |
|    /api/settings         -> User preferences CRUD                   |
+---------------------------------------------------------------------+
|                     DATABASE (SQLite + Drizzle -- extended)           |
|  EXISTING (add userId FK):                                           |
|    experience_bank       -> + user_id column                        |
|    job_descriptions      -> + user_id column                        |
|  NEW (Auth.js):                                                      |
|    users                 -> Auth.js user table                       |
|    accounts              -> OAuth provider links                     |
|    sessions              -> Server-side sessions                     |
|    verification_tokens   -> Email verification                       |
|  NEW (Features):                                                     |
|    resumes               -> Multi-resume storage                     |
|    applications          -> Application tracking                     |
|    user_settings         -> Theme, API key, defaults                 |
+---------------------------------------------------------------------+
|                     THEME (next-themes + CSS variables)               |
|  ThemeProvider     -> Wraps authenticated layout                     |
|  Dark/light toggle -> In sidebar + settings                          |
|  CSS variables     -> Already defined in globals.css (OKLCH)         |
+---------------------------------------------------------------------+
```

---

## Schema Evolution

### New Tables

```sql
-- Auth.js required tables (Drizzle schema)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  email_verified INTEGER,  -- timestamp_ms mode
  image TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS accounts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at INTEGER,
  token_type TEXT,
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  PRIMARY KEY (provider, provider_account_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  session_token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL  -- timestamp_ms mode
);

CREATE TABLE IF NOT EXISTS verification_tokens (
  identifier TEXT NOT NULL,
  token TEXT NOT NULL,
  expires INTEGER NOT NULL,  -- timestamp_ms mode
  PRIMARY KEY (identifier, token)
);

-- Multi-resume storage
CREATE TABLE IF NOT EXISTS resumes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,                -- e.g., "SWE Resume", "PM Resume"
  document TEXT NOT NULL,            -- JSON blob: full ResumeDocument
  template_id TEXT NOT NULL,
  ats_score INTEGER,                 -- cached ATS heuristic score
  last_tailored_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0
);

-- Application tracking
CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resume_id TEXT REFERENCES resumes(id) ON DELETE SET NULL,
  jd_id TEXT REFERENCES job_descriptions(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'saved',
    -- enum: saved, applied, phone_screen, onsite, offer, rejected
  match_score INTEGER,               -- cached from last tailoring
  notes TEXT,
  applied_at TEXT,
  url TEXT,                          -- job posting URL
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0
);

-- User preferences
CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'system',       -- light, dark, system
  default_template_id TEXT,
  default_intensity TEXT DEFAULT 'keyword',
  anthropic_api_key_encrypted TEXT,           -- encrypted user API key
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### Modified Tables

```sql
-- Add user_id to existing tables (migration)

ALTER TABLE experience_bank ADD COLUMN user_id TEXT REFERENCES users(id);
ALTER TABLE job_descriptions ADD COLUMN user_id TEXT REFERENCES users(id);

-- Create indexes for user-scoped queries
CREATE INDEX IF NOT EXISTS idx_experience_bank_user ON experience_bank(user_id);
CREATE INDEX IF NOT EXISTS idx_job_descriptions_user ON job_descriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_user ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(user_id, status);
```

### Drizzle Schema (TypeScript)

```typescript
// src/lib/db/schema.ts -- additions

import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
import type { AdapterAccountType } from 'next-auth/adapters';

// Auth.js tables
export const users = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name'),
  email: text('email').unique(),
  emailVerified: integer('email_verified', { mode: 'timestamp_ms' }),
  image: text('image'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const accounts = sqliteTable('accounts', {
  userId: text('user_id').notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').$type<AdapterAccountType>().notNull(),
  provider: text('provider').notNull(),
  providerAccountId: text('provider_account_id').notNull(),
  refreshToken: text('refresh_token'),
  accessToken: text('access_token'),
  expiresAt: integer('expires_at'),
  tokenType: text('token_type'),
  scope: text('scope'),
  idToken: text('id_token'),
  sessionState: text('session_state'),
}, (account) => ({
  compoundKey: primaryKey({
    columns: [account.provider, account.providerAccountId],
  }),
}));

export const sessions = sqliteTable('sessions', {
  sessionToken: text('session_token').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: integer('expires', { mode: 'timestamp_ms' }).notNull(),
});

export const verificationTokens = sqliteTable('verification_tokens', {
  identifier: text('identifier').notNull(),
  token: text('token').notNull(),
  expires: integer('expires', { mode: 'timestamp_ms' }).notNull(),
}, (vt) => ({
  compoundKey: primaryKey({
    columns: [vt.identifier, vt.token],
  }),
}));

// Feature tables
export const resumes = sqliteTable('resumes', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  document: text('document', { mode: 'json' })
    .$type<import('@/types/resume').ResumeDocument>(),
  templateId: text('template_id').notNull(),
  atsScore: integer('ats_score'),
  lastTailoredAt: text('last_tailored_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});

export const applications = sqliteTable('applications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  resumeId: text('resume_id')
    .references(() => resumes.id, { onDelete: 'set null' }),
  jdId: text('jd_id')
    .references(() => jobDescriptions.id, { onDelete: 'set null' }),
  companyName: text('company_name').notNull(),
  roleTitle: text('role_title').notNull(),
  status: text('status').notNull().default('saved'),
  matchScore: integer('match_score'),
  notes: text('notes'),
  appliedAt: text('applied_at'),
  url: text('url'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});

export const userSettings = sqliteTable('user_settings', {
  userId: text('user_id').primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  theme: text('theme').notNull().default('system'),
  defaultTemplateId: text('default_template_id'),
  defaultIntensity: text('default_intensity').default('keyword'),
  anthropicApiKeyEncrypted: text('anthropic_api_key_encrypted'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
```

---

## Component Boundaries and Responsibilities

### New Components

| Component | Type | Responsibility | Location |
|-----------|------|----------------|----------|
| `AuthProvider` | Layout wrapper | Wraps app with `SessionProvider` from next-auth/react | `src/components/providers/auth-provider.tsx` |
| `ThemeProvider` | Layout wrapper | Wraps app with `next-themes` ThemeProvider | `src/components/providers/theme-provider.tsx` |
| `AppShell` | Layout | Sidebar nav + main content area for authenticated routes | `src/components/layout/app-shell.tsx` |
| `Sidebar` | Navigation | Collapsible sidebar with nav links, user avatar, theme toggle | `src/components/layout/sidebar.tsx` |
| `DashboardPage` | Page | Activity feed, stats cards, pipeline summary | `src/app/(authenticated)/dashboard/page.tsx` |
| `StatsCards` | Widget | Total resumes, active apps, avg match score | `src/components/dashboard/stats-cards.tsx` |
| `ActivityFeed` | Widget | Recent tailoring, applications, resume edits | `src/components/dashboard/activity-feed.tsx` |
| `PipelineSummary` | Widget | Kanban column counts as mini-cards | `src/components/dashboard/pipeline-summary.tsx` |
| `ResumeBankPage` | Page | Grid of resume cards with CRUD actions | `src/app/(authenticated)/resumes/page.tsx` |
| `ResumeCard` | Card | Name, last edited, ATS score badge, action menu | `src/components/resumes/resume-card.tsx` |
| `ResumeCreateDialog` | Dialog | Upload or start from template | `src/components/resumes/resume-create-dialog.tsx` |
| `ApplicationsPage` | Page | Kanban board with drag-and-drop | `src/app/(authenticated)/applications/page.tsx` |
| `KanbanBoard` | Container | DndContext, column layout, drag overlay | `src/components/applications/kanban-board.tsx` |
| `KanbanColumn` | Droppable | Single status column with card list | `src/components/applications/kanban-column.tsx` |
| `ApplicationCard` | Draggable | Company, role, match score, linked resume | `src/components/applications/application-card.tsx` |
| `ApplicationCreateDialog` | Dialog | Company, role, JD link, resume link | `src/components/applications/application-create-dialog.tsx` |
| `SettingsPage` | Page | Tabbed settings form | `src/app/(authenticated)/settings/page.tsx` |
| `ThemeToggle` | Button | Dark/light/system toggle | `src/components/ui/theme-toggle.tsx` |
| `LandingPage` | Page | Marketing, CTA, before/after | `src/app/(public)/page.tsx` |
| `SignInPage` | Page | Email + Google OAuth form | `src/app/(public)/auth/signin/page.tsx` |

### Modified Components

| Component | Change | Why |
|-----------|--------|-----|
| `EditorLayout` | Moves from `/` to `/editor/[id]`, loads resume from DB by ID | Multi-resume requires URL-based resume selection |
| `page.tsx` (root) | Becomes landing page instead of editor | Auth flow: landing -> sign in -> dashboard |
| `layout.tsx` | Adds `AuthProvider`, `ThemeProvider` | All pages need auth context and theme support |
| `useResumeStore` | Remove `persist` middleware, load/save via API instead of localStorage | Resumes now live in the database, not the browser |
| `resume-store.ts` | Add `activeResumeId`, `loadResume(id)`, `saveResume()` actions | Multi-resume: need to switch between resumes |
| All API routes | Add `userId` extraction from session, scope queries by `userId` | Multi-user data isolation |
| `bank-repository.ts` | All queries require `userId` parameter | User-scoped data |
| `jd-repository.ts` | All queries require `userId` parameter | User-scoped data |
| `/jd` page | Add resume picker (which base resume to tailor) | Multi-resume: user picks which resume to tailor |
| `/bank` page | Remove standalone header, use AppShell layout | Unified navigation |

### Unchanged Components

| Component | Why Unchanged |
|-----------|---------------|
| `EditorPanel` + `PreviewPanel` | Internal editor logic unaffected by auth or multi-resume |
| All `components/editor/*` | Section/entry/bullet CRUD operates on whatever doc is in Zustand |
| All `components/analysis/*` | Scoring operates on current doc, unaffected |
| All `components/tailoring/*` | Suggestion accept/reject operates on current doc |
| `useTailoringStore` | Ephemeral, operates on current doc |
| `useAnalysisStore` | Ephemeral, operates on current doc |
| LaTeX compiler | Receives doc, returns PDF -- no user awareness needed |
| AI pipeline | Receives doc + JD, returns suggestions -- no user awareness needed |

---

## Data Flow Changes

### Current Flow: Single Resume Lifecycle

```
Browser localStorage
       | (hydrate on mount)
useResumeStore.document
       | (user edits)
useResumeStore.setDocument / updateBullet / etc.
       | (auto-persist via Zustand persist middleware)
Browser localStorage
```

### v2 Flow: Multi-Resume Lifecycle

```
User navigates to /editor/[resumeId]
       |
Server Component or client fetch: GET /api/resumes/[id]
       | (load from SQLite)
useResumeStore.setDocument(resumeDoc)
       | (user edits -- same Zustand actions as before)
useResumeStore mutations
       | (debounced auto-save, ~2s after last edit)
PUT /api/resumes/[id]  { document: currentDoc }
       | (server writes to SQLite)
resumes table updated
```

**Key insight**: The editor components do NOT need to change. They read from `useResumeStore.document` and call the same mutation actions. The only change is how the document enters and exits the store -- loaded from API instead of localStorage, saved to API instead of localStorage.

### Authentication Flow

```
1. User visits any protected route
       |
2. middleware.ts checks session cookie (optimistic)
       | (no session)
3. Redirect to /auth/signin
       | (user authenticates)
4. Auth.js creates session in SQLite sessions table
       | (redirect to /dashboard)
5. Server Components: auth() returns session
       |
6. API routes: auth() returns session.user.id
       | (scope all queries)
7. Data Access Layer: every repository method requires userId
```

### Kanban Drag-and-Drop Flow

```
User drags ApplicationCard from "Applied" to "Phone Screen"
       |
DndContext.onDragEnd fires with:
  - active.id = application ID
  - over.id = "phone_screen" column
       |
Optimistic update: move card in local state
       |
PUT /api/applications/[id]  { status: "phone_screen" }
       | (server validates + saves)
applications table: status = 'phone_screen', updated_at = now
       | (on error)
Revert optimistic update, show error toast
```

### Theme Flow

```
next-themes ThemeProvider (attribute="class")
       | (reads from)
1. user_settings.theme (from DB, loaded on auth)
2. localStorage fallback (for SSR flash prevention)
       | (applies)
<html class="dark"> or <html class="light">
       | (CSS variables toggle)
.dark { --background: oklch(0.145 0 0); ... }    <-- already defined
:root { --background: oklch(1 0 0); ... }          <-- already defined
```

---

## Architectural Patterns

### Pattern 1: Data Access Layer with User Scoping

**What:** Every database operation goes through a repository that requires `userId` as the first parameter. Auth is verified at the DAL level, not just middleware.

**Why:** Defense-in-depth. Next.js middleware can be bypassed (CVE-2025-29927). Server Actions called from any page ignore middleware route matching. The DAL is the true security boundary.

**Trade-offs:**
- Pro: Security guarantee regardless of how the endpoint is reached
- Pro: Clean API -- every function signature makes user-scoping explicit
- Con: Slightly more verbose function signatures

**Example:**
```typescript
// src/lib/db/resume-repository.ts
export const resumeRepository = {
  async findAllByUser(userId: string): Promise<ResumeListItem[]> {
    const db = getDb();
    return db
      .select({
        id: resumes.id,
        name: resumes.name,
        templateId: resumes.templateId,
        atsScore: resumes.atsScore,
        updatedAt: resumes.updatedAt,
      })
      .from(resumes)
      .where(and(
        eq(resumes.userId, userId),
        eq(resumes.archived, false)
      ))
      .orderBy(desc(resumes.updatedAt));
  },

  async findById(
    userId: string,
    resumeId: string
  ): Promise<ResumeWithDocument | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(resumes)
      .where(and(
        eq(resumes.id, resumeId),
        eq(resumes.userId, userId)  // Always scope by user
      ));
    return rows[0] ?? null;
  },
};
```

### Pattern 2: Optimistic Updates with Server Reconciliation

**What:** UI updates immediately on user action, then syncs to server. On failure, reverts the optimistic update.

**When:** Kanban card drags, resume name edits, settings changes -- any action where perceived speed matters.

**Trade-offs:**
- Pro: Dramatically better UX -- no loading spinners for common actions
- Pro: Already used in v1 for suggestion accept/reject in tailoring store
- Con: More complex error handling; need to track previous state for revert

**Example:**
```typescript
// Kanban drag handler
async function handleDragEnd(event: DragEndEvent) {
  const { active, over } = event;
  if (!over) return;

  const applicationId = active.id as string;
  const newStatus = over.id as ApplicationStatus;
  const previousStatus = /* captured in onDragStart */;

  // Optimistic: update local state immediately
  setApplications(prev =>
    prev.map(app =>
      app.id === applicationId
        ? { ...app, status: newStatus }
        : app
    )
  );

  // Persist to server
  try {
    await fetch(`/api/applications/${applicationId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: newStatus }),
    });
  } catch {
    // Revert on failure
    setApplications(prev =>
      prev.map(app =>
        app.id === applicationId
          ? { ...app, status: previousStatus }
          : app
      )
    );
  }
}
```

### Pattern 3: Resume Store Hydration from Server

**What:** Replace Zustand `persist` middleware with explicit load/save via API. Store remains the single source of truth during editing, but hydration comes from the server.

**Why:** Resumes must live in the database for multi-user support. But the editor components (50+ files) all read from `useResumeStore.document` -- changing that interface would be a massive refactor.

**Trade-offs:**
- Pro: Minimal disruption to existing editor components
- Pro: Clean separation: DB is source of truth, Zustand is runtime cache
- Con: Need to handle loading state (null document before fetch completes)
- Con: Auto-save requires debouncing to avoid excessive API calls

**Approach:**
```typescript
// Modified resume-store.ts -- remove persist wrapper
export const useResumeStore = create<ResumeStore>()(
  temporal(
    (set, get) => ({
      document: null as ResumeDocument | null,  // null until loaded
      activeResumeId: null as string | null,
      isLoading: false,
      isSaving: false,

      // Load resume from server
      loadResume: async (id: string) => {
        set({ isLoading: true });
        const res = await fetch(`/api/resumes/${id}`);
        const data = await res.json();
        set({
          document: data.document,
          activeResumeId: id,
          isLoading: false,
        });
      },

      // Debounced save to server (called after mutations)
      saveResume: debounce(async () => {
        const { document, activeResumeId } = get();
        if (!document || !activeResumeId) return;
        set({ isSaving: true });
        await fetch(`/api/resumes/${activeResumeId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ document }),
        });
        set({ isSaving: false });
      }, 2000),

      // All existing mutations remain exactly the same
      // Each calls this.saveResume() after state update
      updateMetadata: (meta) => {
        set((state) => ({ /* same as before */ }));
        get().saveResume();
      },
      // ... addSection, removeSection, addEntry, etc.
    }),
    { limit: 50, partialize: (s) => ({ document: s.document }) }
  )
);
```

### Pattern 4: Route Group Layouts for Auth Boundaries

**What:** Use Next.js route groups to separate public routes (landing, auth) from authenticated routes (dashboard, editor, etc.). Each group has its own layout.

**When:** Always for apps with both public and authenticated pages.

**Trade-offs:**
- Pro: Clean separation of public vs protected
- Pro: Authenticated layout (AppShell with sidebar) only renders for logged-in users
- Pro: No auth overhead on public pages
- Con: Moving existing pages requires updating imports

**Structure:**
```
src/app/
+-- (public)/              # No auth required
|   +-- page.tsx           # Landing page
|   +-- layout.tsx         # Minimal layout (no sidebar)
|   +-- auth/
|       +-- signin/page.tsx
|       +-- signup/page.tsx
+-- (authenticated)/       # Auth required
|   +-- layout.tsx         # AppShell with sidebar + session check
|   +-- dashboard/page.tsx
|   +-- resumes/page.tsx
|   +-- editor/[id]/page.tsx
|   +-- applications/page.tsx
|   +-- jd/page.tsx
|   +-- bank/page.tsx
|   +-- settings/page.tsx
+-- api/                   # API routes (auth checked per-route)
|   +-- auth/[...nextauth]/route.ts
|   +-- ...existing + new
+-- layout.tsx             # Root: providers only
+-- globals.css
```

---

## Integration Points: Existing to New

### 1. Auth -> All API Routes

**Impact:** Every existing API route needs auth guard added.

**Approach:** Create a shared `requireAuth()` helper that wraps `auth()`.

```typescript
// src/lib/auth-helpers.ts
import { auth } from '@/auth';

export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }
  return session.user;
}

// Usage in API routes:
// Before (v1)
export async function GET(request: Request) {
  const entries = await bankRepository.findAll();
  return NextResponse.json(entries);
}

// After (v2)
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const entries = await bankRepository.findAllByUser(session.user.id);
  return NextResponse.json(entries);
}
```

**Files affected:** All 10 existing API route files need the auth guard added.

### 2. Multi-Resume -> Resume Store

**Impact:** `useResumeStore` loses `persist` middleware, gains `loadResume`/`saveResume` actions.

**Migration path:**
1. Remove `persist(...)` wrapper from store creation
2. Add `activeResumeId`, `isLoading`, `isSaving` state
3. Add `loadResume(id)`, `saveResume()` actions
4. Add auto-save trigger to every mutation (debounced)
5. `/editor/[id]/page.tsx` calls `loadResume(id)` on mount
6. Remove `onboardingComplete` from store (move to user_settings or first-login detection)

**Risk:** LOW. All downstream consumers (EditorPanel, PreviewPanel, all editor/* components) read `store.document` which stays the same shape. Only the hydration source changes.

### 3. Multi-Resume -> Tailoring Flow

**Impact:** The `/jd` page currently assumes one resume. Now the user picks which base resume to tailor.

**Changes:**
- `/jd/page.tsx`: Add dropdown/selector for choosing a base resume from the user's resume bank
- `sessionStorage` payload: Add `resumeId` field
- Editor pickup logic: Load the selected resume before applying tailoring results
- After tailoring: "Save as new variant" creates a new resume row linked to the original

### 4. Multi-Resume -> Experience Bank Seeding

**Impact:** When a new resume is uploaded/parsed, the bank seed dialog still works, but `sourceResumeId` now references a real `resumes.id` instead of a Zustand-generated ID.

### 5. Kanban Board -> dnd-kit Integration

**Impact:** The app already uses `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/modifiers` for section/entry/bullet reordering. The kanban board reuses the same library but with `useDroppable` for columns instead of `useSortable` for within-column reordering.

**Architecture:**
```
KanbanBoard
+-- DndContext (sensors: PointerSensor, KeyboardSensor)
|   +-- KanbanColumn (status="saved", useDroppable)
|   |   +-- SortableContext (items within column)
|   |   |   +-- ApplicationCard (useSortable)
|   |   |   +-- ApplicationCard (useSortable)
|   +-- KanbanColumn (status="applied", useDroppable)
|   |   +-- ...
|   +-- KanbanColumn (status="phone_screen")
|   +-- KanbanColumn (status="onsite")
|   +-- KanbanColumn (status="offer")
|   +-- KanbanColumn (status="rejected")
|
+-- DragOverlay (renders ghost card during drag)
```

**dnd-kit collision detection:** Use `closestCorners` strategy for cross-column drags (better than `closestCenter` for kanban since columns are tall). Use `rectIntersection` as fallback.

### 6. Theme -> Existing Components

**Impact:** The CSS variable infrastructure is ALREADY in place in `globals.css` (both `:root` and `.dark` blocks with OKLCH values). shadcn/ui components already use semantic tokens. The main work is:

1. Install `next-themes` and create ThemeProvider component
2. Replace hardcoded color classes in existing custom components:
   - `bg-gray-50` -> `bg-background`
   - `bg-white` -> `bg-card`
   - `text-gray-900` -> `text-foreground`
   - `border-gray-200` -> `border-border`
   - `text-gray-500` -> `text-muted-foreground`
3. Pages with hardcoded grays: `page.tsx` (main), `/bank/page.tsx`, `/jd/page.tsx` headers

**Scope:** Moderate. About 3-5 page components and their headers need color class updates. All shadcn/ui components (button, card, dialog, etc.) already work correctly with the CSS variable system.

### 7. Dashboard -> Aggregation Queries

**Impact:** Dashboard stats require cross-table queries.

```typescript
// GET /api/dashboard/stats
const stats = {
  totalResumes: await db.select({ count: sql`count(*)` })
    .from(resumes)
    .where(and(eq(resumes.userId, userId), eq(resumes.archived, false))),

  activeApplications: await db.select({ count: sql`count(*)` })
    .from(applications)
    .where(and(
      eq(applications.userId, userId),
      eq(applications.archived, false),
      not(inArray(applications.status, ['offer', 'rejected']))
    )),

  avgMatchScore: await db.select({ avg: sql`avg(match_score)` })
    .from(applications)
    .where(and(
      eq(applications.userId, userId),
      isNotNull(applications.matchScore)
    )),

  pipelineCounts: await db.select({
    status: applications.status,
    count: sql`count(*)`,
  })
    .from(applications)
    .where(and(
      eq(applications.userId, userId),
      eq(applications.archived, false)
    ))
    .groupBy(applications.status),
};
```

---

## Recommended Project Structure (v2 additions)

```
src/
+-- auth.ts                              # Auth.js v5 config (root level)
+-- middleware.ts                         # Auth middleware (session check)
+-- app/
|   +-- (public)/                        # Public routes
|   |   +-- layout.tsx                   # Minimal layout
|   |   +-- page.tsx                     # Landing page
|   |   +-- auth/
|   |       +-- signin/page.tsx
|   |       +-- signup/page.tsx
|   +-- (authenticated)/                 # Protected routes
|   |   +-- layout.tsx                   # AppShell wrapper
|   |   +-- dashboard/page.tsx
|   |   +-- resumes/page.tsx
|   |   +-- editor/[id]/page.tsx         # Resume editor (by ID)
|   |   +-- applications/page.tsx
|   |   +-- jd/page.tsx                  # Modified: resume picker
|   |   +-- bank/page.tsx                # Unchanged logic
|   |   +-- settings/page.tsx
|   +-- api/
|   |   +-- auth/[...nextauth]/route.ts  # Auth.js route handler
|   |   +-- resumes/                     # NEW
|   |   |   +-- route.ts                 # GET (list), POST (create)
|   |   |   +-- [id]/route.ts            # GET, PUT, DELETE
|   |   +-- applications/                # NEW
|   |   |   +-- route.ts                 # GET (list), POST (create)
|   |   |   +-- [id]/route.ts            # GET, PUT, DELETE
|   |   +-- dashboard/
|   |   |   +-- stats/route.ts           # NEW: aggregated stats
|   |   +-- settings/route.ts            # NEW: user preferences
|   |   +-- ...existing routes (modified with auth)
|   +-- layout.tsx                       # Root: Providers only
|   +-- globals.css                      # Already has dark mode vars
+-- components/
|   +-- providers/                       # NEW
|   |   +-- auth-provider.tsx
|   |   +-- theme-provider.tsx
|   +-- layout/                          # NEW
|   |   +-- app-shell.tsx
|   |   +-- sidebar.tsx
|   +-- dashboard/                       # NEW
|   |   +-- stats-cards.tsx
|   |   +-- activity-feed.tsx
|   |   +-- pipeline-summary.tsx
|   +-- resumes/                         # NEW
|   |   +-- resume-card.tsx
|   |   +-- resume-create-dialog.tsx
|   |   +-- resume-grid.tsx
|   +-- applications/                    # NEW
|   |   +-- kanban-board.tsx
|   |   +-- kanban-column.tsx
|   |   +-- application-card.tsx
|   |   +-- application-create-dialog.tsx
|   +-- ui/
|   |   +-- theme-toggle.tsx             # NEW
|   |   +-- ...existing shadcn components
|   +-- editor/                          # Unchanged internal logic
|   +-- analysis/                        # Unchanged
|   +-- tailoring/                       # Unchanged
|   +-- bank/                            # Unchanged
|   +-- jd/                              # Minor mods (resume picker)
|   +-- onboarding/                      # Modified for auth flow
|   +-- upload/                          # Unchanged
+-- lib/
|   +-- db/
|   |   +-- schema.ts                    # Extended with new tables
|   |   +-- index.ts                     # Unchanged
|   |   +-- bank-repository.ts           # Modified: userId param
|   |   +-- jd-repository.ts             # Modified: userId param
|   |   +-- resume-repository.ts         # NEW
|   |   +-- application-repository.ts    # NEW
|   |   +-- settings-repository.ts       # NEW
|   +-- store/
|   |   +-- resume-store.ts              # Modified: load/save via API
|   |   +-- tailoring-store.ts           # Unchanged
|   |   +-- analysis-store.ts            # Unchanged
|   |   +-- app-store.ts                 # NEW: UI state
|   +-- auth-helpers.ts                  # NEW: requireAuth(), session utils
|   +-- ...existing (ai, analysis, latex, etc.)
+-- types/
    +-- resume.ts                        # Unchanged
    +-- application.ts                   # NEW
    +-- ...existing
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Checking Auth Only in Middleware

**What people do:** Put auth check in `middleware.ts` only, assume all route handlers are safe.
**Why it is wrong:** CVE-2025-29927 showed middleware can be bypassed via header manipulation. Server Actions called from any page ignore middleware route matching entirely.
**Do this instead:** Check auth in middleware (optimistic gate for redirects) AND in every API route handler AND in every Server Action. Use a shared `requireAuth()` helper.

### Anti-Pattern 2: Storing Full ResumeDocument in Both Zustand persist AND Database

**What people do:** Keep the `persist` middleware AND save to database, creating two sources of truth.
**Why it is wrong:** Stale localStorage data conflicts with database state. User logs in on a different device and sees old data. Race conditions on save.
**Do this instead:** Remove `persist` middleware entirely. Database is the single source of truth. Zustand is a runtime cache only. Load from API on mount, save to API on change.

### Anti-Pattern 3: Building Custom Auth from Scratch

**What people do:** Roll their own JWT/session management instead of using Auth.js.
**Why it is wrong:** Auth is security-critical. Custom implementations miss CSRF protection, token rotation, provider-specific edge cases, session fixation prevention.
**Do this instead:** Use Auth.js v5 with the Drizzle adapter. It integrates directly with the existing Drizzle + better-sqlite3 setup without adding Prisma.

### Anti-Pattern 4: One Giant Zustand Store for Everything

**What people do:** Put application tracking state, dashboard data, settings, and resume state all in one store.
**Why it is wrong:** Unnecessary re-renders, complex partialize logic, harder to reason about state boundaries.
**Do this instead:** Keep existing store separation. Resume state in `useResumeStore`, dashboard/application data fetched via API and managed with React state in the specific page components. Only add `useAppStore` for truly global UI state (sidebar collapsed, etc.).

### Anti-Pattern 5: Hardcoded Colors in New Components

**What people do:** Use `bg-gray-900 dark:bg-gray-100` paired classes instead of semantic tokens.
**Why it is wrong:** Breaks when theme changes, requires duplicate classes everywhere, creates inconsistency with shadcn/ui components that use tokens.
**Do this instead:** Use `bg-background`, `text-foreground`, `bg-card`, `text-muted-foreground`, `border-border`, etc. The existing CSS variables in `globals.css` handle light/dark switching automatically.

---

## Scaling Considerations

| Concern | Current (single user) | 10-100 users | 1000+ users |
|---------|----------------------|--------------|-------------|
| Database | Single SQLite file, WAL mode | Same file works fine, SQLite handles concurrent reads well | Consider Turso (libSQL) for multi-region or PostgreSQL |
| Resume storage | JSON blob in `resumes.document` column | Fine, SQLite handles large text columns well | Consider extracting rawLatex to separate table or file storage |
| LaTeX compilation | Child process `pdflatex` | Queue compilations, add timeout | Worker process pool or serverless functions |
| AI calls | Direct Claude API calls | Add rate limiting per user | Queue with backpressure, user-level quotas |
| Sessions | SQLite sessions table | Fine, add session cleanup cron | Consider Redis for session storage |
| File uploads | In-memory processing | Fine at this scale | S3/R2 for upload staging |

### First Bottleneck: LaTeX Compilation

LaTeX compilation is CPU-intensive and blocking. At 10+ concurrent users, requests queue up behind each other. Mitigation: Add a simple in-memory queue with max concurrency of 2-3 compilations, using the existing `child_process` approach with a semaphore pattern.

### Second Bottleneck: AI API Calls

Claude API calls take 5-30 seconds. At scale, many concurrent tailoring requests will consume all available API rate limit. Mitigation: Add user-level rate limiting (e.g., 10 tailoring requests per hour) and show queue position to the user.

---

## Suggested Build Order

The build order respects dependency chains in the existing architecture.

### Phase 1: Auth + Database Foundation

Build auth first because everything else depends on `userId`.

1. Extend `schema.ts` with Auth.js tables + new feature tables
2. Run migration via `drizzle-kit push`
3. Set up `auth.ts` with Auth.js v5 + Drizzle adapter + Google + Credentials providers
4. Create `middleware.ts` for session cookie checks
5. Create `/api/auth/[...nextauth]/route.ts`
6. Create AuthProvider component
7. Add `userId` parameter to existing repositories (bank, JD)
8. Add auth guards to all existing API routes
9. Create sign-in and sign-up pages

**Why first:** Every subsequent feature needs `userId` for data scoping.

### Phase 2: Theme + Layout Shell

Build the shell next so all subsequent pages have a home.

1. Install `next-themes`, create ThemeProvider
2. Create AppShell with sidebar navigation
3. Create route group structure `(public)` and `(authenticated)`
4. Move existing pages into `(authenticated)` group
5. Replace hardcoded color classes with semantic tokens in existing pages
6. Create ThemeToggle component

**Why second:** Every subsequent page needs the navigation shell and theme support.

### Phase 3: Multi-Resume + Editor Migration

Migrate the core resume model from client to server.

1. Create `resume-repository.ts` with CRUD operations
2. Create `/api/resumes` and `/api/resumes/[id]` routes
3. Modify `useResumeStore`: remove persist, add loadResume/saveResume
4. Create `/editor/[id]/page.tsx` that loads resume by ID
5. Create resume bank page (`/resumes`) with card grid
6. Create resume create dialog (upload/template)
7. Migrate onboarding to create first resume in DB

**Why third:** Dashboard and applications both reference resumes.

### Phase 4: Application Tracker + Kanban

Build application tracking with the kanban board.

1. Create `application-repository.ts`
2. Create `/api/applications` and `/api/applications/[id]` routes
3. Build kanban board components (reuse dnd-kit patterns from editor)
4. Create application create dialog
5. Link applications to resumes and JDs
6. Integrate with tailoring flow ("Save as Application" after tailoring)

**Why fourth:** Depends on resumes and JDs existing in the database.

### Phase 5: Dashboard

Build the dashboard last among features since it aggregates data from everything else.

1. Create `/api/dashboard/stats` route with aggregation queries
2. Build dashboard page with stats cards
3. Build activity feed component
4. Build pipeline summary (kanban column counts)

**Why fifth:** Needs resumes, applications, and JDs to have meaningful data to display.

### Phase 6: Settings + Landing Page + Polish

Final integration and polish.

1. Create settings page (profile, API key, theme, defaults)
2. Create landing page (public, marketing)
3. Experience bank dedup + bullet merging
4. Full frontend design review and accessibility audit
5. WCAG compliance pass (contrast, color usage, link purpose)

**Why last:** Settings is low dependency. Landing page is independent. Polish requires all features to exist.

---

## Important Notes for Implementation

### Auth.js + Drizzle + better-sqlite3 Compatibility

Auth.js v5 has an official Drizzle adapter (`@auth/drizzle-adapter`) that works with the existing `better-sqlite3` driver. The adapter uses synchronous APIs which are compatible with `better-sqlite3`. No need to switch to Prisma or libSQL.

**Caveat:** `better-sqlite3` is NOT edge-compatible. Since this app runs on `next start` (not Vercel Edge), this is not a concern. If deploying to Vercel in the future, middleware auth checks would need to read only the cookie (not the database), which is the recommended pattern anyway.

### Existing Data Migration

When adding `user_id` to `experience_bank` and `job_descriptions`, existing rows will have `NULL` for `user_id`. The migration strategy:

1. Add column as nullable: `ALTER TABLE experience_bank ADD COLUMN user_id TEXT`
2. After first user registers, backfill: `UPDATE experience_bank SET user_id = ? WHERE user_id IS NULL`
3. This handles the single-user-to-multi-user transition gracefully

### Session vs JWT Strategy

Use **database sessions** (not JWT) because:
- The app already has SQLite, so no extra infrastructure
- Database sessions can be revoked server-side (important for security)
- No token size limits -- can store arbitrary session data
- Better for server-rendered pages (no token decoding on every request)

Auth.js defaults to JWT. Override with: `session: { strategy: 'database' }` in the config.

---

## Sources

- [Auth.js Drizzle Adapter Official Docs](https://authjs.dev/getting-started/adapters/drizzle) -- HIGH confidence
- [Auth.js SQLite Schema Reference](https://authjs.dev/reference/drizzle-adapter/lib/sqlite) -- HIGH confidence
- [Auth.js Session Protection Patterns](https://authjs.dev/getting-started/session-management/protecting) -- HIGH confidence
- [Next.js Authentication Guide](https://nextjs.org/docs/app/guides/authentication) -- HIGH confidence
- [shadcn/ui Dark Mode with next-themes](https://ui.shadcn.com/docs/dark-mode/next) -- HIGH confidence
- [shadcn/ui Tailwind v4 Migration](https://ui.shadcn.com/docs/tailwind-v4) -- HIGH confidence
- [dnd-kit + Tailwind + shadcn/ui Kanban Board](https://github.com/Georgegriff/react-dnd-kit-tailwind-shadcn-ui) -- MEDIUM confidence (community implementation)
- [LogRocket: Build Kanban Board with dnd-kit](https://blog.logrocket.com/build-kanban-board-dnd-kit-react/) -- MEDIUM confidence
- [WorkOS: Next.js App Router Auth Guide 2026](https://workos.com/blog/nextjs-app-router-authentication-guide-2026) -- MEDIUM confidence
- [CVE-2025-29927 Middleware Bypass Context](https://clerk.com/articles/complete-authentication-guide-for-nextjs-app-router) -- HIGH confidence

---
*Architecture research for: ResumeForge v2 -- auth, multi-resume, application tracking, dashboard, premium UI*
*Researched: 2026-03-16*
