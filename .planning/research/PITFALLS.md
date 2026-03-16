# Pitfalls Research

**Domain:** Adding auth, multi-resume, kanban, premium UI redesign, and dark mode to an existing single-user Next.js resume tailoring app (v2 milestone)
**Researched:** 2026-03-16
**Confidence:** HIGH (based on deep codebase analysis of 80+ source files, verified community patterns, official documentation)

## Critical Pitfalls

### Pitfall 1: Single-Resume Assumption Baked Into Every Layer

**What goes wrong:**
The entire v1 architecture assumes one resume at a time. The Zustand `resume-store` holds a single `document: ResumeDocument` field, persisted to localStorage under the key `resume-forge-storage`. The tailoring store calls `useResumeStore.getState().document` to read "the resume" -- 37 occurrences of `.document` references across the two store files alone. The main `page.tsx` reads `useResumeStore((s) => s.document)` as if there is only ever one. The analysis store (`useAnalysis` hook in `section-list.tsx`) computes scores against a single implicit document. Every API route (`/api/compile`, `/api/tailor`, `/api/parse`) operates on a single document passed in the request body with no resume ID or user ID. The sessionStorage handoff between `/jd` and `/` pages carries tailoring context with no resume identifier. Switching to multi-resume without addressing this assumption at every layer will cause resumes to silently overwrite each other, tailoring results to apply to the wrong resume, and analysis scores to display for a stale document.

**Why it happens:**
This is a natural consequence of building a working v1 product -- the single-resume model was the correct simplification. But the assumption has now propagated into 3 Zustand stores, 44 test files (714+ tests that mock a single document), 10+ components that directly consume `s.document`, the localStorage persistence layer, and the sessionStorage inter-page handoff.

**How to avoid:**
1. Add an `activeResumeId` field to the resume store and refactor it to hold either a `Map<string, ResumeDocument>` or a `documents[]` array with a `currentResumeId` selector.
2. Make `tailoring-store` and `analysis-store` scope their state by `resumeId` -- either by holding per-resume maps or by clearing and reloading when the active resume changes.
3. Update API routes to accept and return `resumeId` for traceability.
4. Migrate localStorage from `resume-forge-storage` (single document) to a versioned schema with `documents[]` array, using Zustand's `version` + `migrate` options.
5. Update the sessionStorage `pendingTailoring` payload to include `resumeId` and validate it on the receiving end.
6. Create a `useActiveResume()` hook that abstracts the multi-resume lookup so components do not need to change their consumption pattern.

**Warning signs:**
- Editing resume A shows analysis scores from resume B
- Accepting a tailoring suggestion mutates the wrong resume
- Opening a second resume tab silently overwrites the first in localStorage
- Tests that mock `useResumeStore` with a single document start failing unpredictably

**Phase to address:**
Data model / schema migration phase (should be the FIRST v2 phase). The multi-resume data model must be in place before dashboard, resume bank, or application tracker UI is built.

---

### Pitfall 2: Adding Auth to an App With No User Context in Data Layer

**What goes wrong:**
The current app has zero concept of a user. There are no `userId` columns in the database (`experience_bank`, `job_descriptions` in `src/lib/db/schema.ts`). There is no middleware protecting routes. The database connection (`src/lib/db/index.ts`) is a global singleton with no user scoping -- `getDb()` returns the same unfiltered connection for everyone. API routes (`/api/bank`, `/api/bank/[id]`, `/api/jd`, `/api/jd/[id]`, `/api/jd/[id]/analyze`, `/api/tailor`, `/api/compile`, `/api/parse`, `/api/bank/seed`) read/write globally. Adding auth (Auth.js v5) without simultaneously adding user scoping to every data access layer means: all users see all experience bank entries, all users see all job descriptions, and a user's data could be read or modified by another authenticated user.

**Why it happens:**
Auth is often implemented as a "login gate" -- add a session check, redirect unauthenticated users to /login, done. But the real work is data isolation: every database query in `bank-repository.ts` and `jd-repository.ts` must filter by `userId`, every API route must extract the user from the session and pass it to the repository layer. The Auth.js SessionProvider and middleware are the easy parts; the hard part is the repository refactor.

**How to avoid:**
1. Add a `users` table (Auth.js manages this via its Drizzle adapter).
2. Add `userId` columns to `experience_bank` and `job_descriptions` tables BEFORE implementing any auth UI. Since these tables have existing data, add the column as nullable first, backfill for a "seed" user, then make it NOT NULL.
3. Add new tables: `resumes` (for multi-resume), `applications` (for kanban tracker).
4. Create a `requireAuth()` helper that extracts the session in API routes and returns 401 if absent.
5. Update `bank-repository.ts` and `jd-repository.ts` to always accept and filter by `userId` -- remove all unscoped queries.
6. Add Auth.js middleware to protect all routes except landing page and auth routes.

**Warning signs:**
- A new user logs in and sees experience bank entries from another user
- API routes return 200 with data even when no session cookie is present
- Tests pass because they never test user scoping
- The "reset to sample" button populates globally visible data

**Phase to address:**
Auth + database migration phase (FIRST or SECOND v2 phase). Auth and user scoping must be implemented together as a unit -- auth without data isolation is security theater.

---

### Pitfall 3: DndContext Conflict Between Existing Editor and New Kanban

**What goes wrong:**
The v1 editor already uses @dnd-kit extensively: `section-list.tsx` has a top-level `DndContext` for section reordering with NESTED `DndContext` instances per section for entry reordering (lines 104-168). It uses `closestCenter` collision detection, `restrictToVerticalAxis` modifier, and `KeyboardSensor` + `PointerSensor`. The kanban board will need its own `DndContext` for cross-column card dragging. The critical issue: nested `DndContext` instances do NOT propagate events upward -- the library maintainer has confirmed (GitHub Discussion #766) this is by design and will not change. A kanban board requires cross-container drag (moving cards between columns), which DEMANDS a SINGLE `DndContext` wrapping ALL sortable columns. If you try to nest per-column `DndContext` instances (matching the editor's per-section pattern), cross-column drag will silently fail.

**Why it happens:**
The v1 editor's nested `DndContext` pattern works correctly because entries never move between sections. Developers see this working pattern and naturally replicate it for the kanban ("one DndContext per column"). But a kanban fundamentally requires cross-column drag, which is the opposite architecture. The @dnd-kit Issue #1344 confirms that `onDragEnd` reports the wrong sortable context in nested setups.

**How to avoid:**
1. For the kanban board: use a SINGLE `DndContext` wrapping ALL columns, with one `SortableContext` per column. Handle all cross-column logic in a single `onDragEnd` handler that identifies source/destination columns.
2. Keep the editor's existing nested `DndContext` pattern unchanged -- it works for its use case.
3. Place the editor and kanban on completely separate routes (`/editor`, `/applications`) so their `DndContext` trees never coexist.
4. Ensure item IDs are globally unique across ALL sortable contexts (e.g., prefix kanban card IDs with `app-` to avoid collision with editor IDs like `entry-xxxxx` and `sec-xxxxx`).
5. If the root layout ever wraps both, ensure no shared `DndContext` provider exists at the layout level.

**Warning signs:**
- Dragging a kanban card fires `onDragEnd` but `over.data.current.sortable` always reports the first column
- Cards drag within a column but cannot be moved between columns
- Console warnings about duplicate IDs in sortable contexts
- Drag overlay renders in the wrong position when crossing column boundaries

**Phase to address:**
Application tracker / kanban phase. Must be designed with awareness of the existing @dnd-kit patterns. Route isolation is the simplest prevention.

---

### Pitfall 4: Dark Mode Retrofit With 177+ Hardcoded Color References Across 37 Files

**What goes wrong:**
The codebase has 177 occurrences of hardcoded Tailwind color classes (`bg-gray-50`, `bg-white`, `text-gray-900`, `bg-blue-600`, `border-gray-200`, `text-blue-700`, etc.) across 37 files (34 in `src/components/` and 3 in `src/app/`). These are NOT responsive to dark mode -- they render light-mode colors regardless of the `.dark` class on `<html>`. The `globals.css` already defines a complete `.dark {}` block with oklch CSS variables (lines 85-117), and the `@custom-variant dark (&:is(.dark *))` directive is already configured (line 5). The shadcn/ui dark mode infrastructure is fully in place -- but NONE of the application-level components use it. Components like `page.tsx` use `bg-gray-50`, `border-gray-200`, `bg-white`, `text-gray-900` instead of `bg-background`, `border-border`, `bg-card`, `text-foreground`. A half-finished dark mode where shadcn/ui primitives adapt but application components remain hardcoded looks broken and worse than no dark mode at all.

**Why it happens:**
During v1 rapid development, hardcoded colors are faster and more intuitive: `bg-gray-50` communicates intent more clearly than `bg-muted` when theming is not a concern. The shadcn/ui components themselves use semantic tokens correctly (they were installed with dark mode support), but the custom application components wrapping them do not. The problem is invisible until you toggle to dark mode.

**How to avoid:**
1. Before building any new v2 UI, do a systematic color audit: replace ALL hardcoded Tailwind color classes across all 37 files with semantic tokens from shadcn/ui's design system.
2. The color mapping is mechanical and well-defined:
   - `bg-gray-50` -> `bg-muted`
   - `bg-white` -> `bg-background` or `bg-card`
   - `text-gray-900` -> `text-foreground`
   - `text-gray-700` -> `text-foreground` or `text-muted-foreground`
   - `text-gray-500` / `text-gray-600` -> `text-muted-foreground`
   - `border-gray-200` / `border-gray-300` -> `border-border`
   - `bg-blue-600` -> `bg-primary`
   - `text-blue-700` -> `text-primary`
   - `bg-blue-50` -> `bg-primary/10` or `bg-accent`
   - `border-blue-300` -> `border-primary/30`
   - `bg-red-*` / `text-red-*` -> `bg-destructive` / `text-destructive`
3. Install `next-themes` and create a `ThemeProvider` wrapping the app with `attribute="class"`, `defaultTheme="system"`, `enableSystem`, and `disableTransitionOnChange`.
4. Add `suppressHydrationWarning` to the `<html>` tag in `layout.tsx` (currently missing -- the layout has no hydration warning suppression).
5. Run a verification grep after the audit: `grep -r "bg-gray\|bg-white\|text-gray\|border-gray\|bg-blue\|text-blue" src/` should return zero results.

**Warning signs:**
- White rectangles appearing against dark backgrounds
- Text becoming invisible (dark text on dark background)
- Buttons and badges still showing light-mode blue/gray colors in dark mode
- The shadcn/ui dialog component adapts to dark mode but the content inside does not

**Phase to address:**
UI redesign / theming phase. This MUST happen before new features are built so that all new components use the correct token system from the start. The existing 37 files are a fixed, known scope; every new component added before this audit increases the debt.

---

### Pitfall 5: Zustand localStorage Persistence Breaking During Store Schema Migration

**What goes wrong:**
The resume store persists to localStorage under key `resume-forge-storage` with this shape: `{ document: ResumeDocument, onboardingComplete: boolean }` (see `resume-store.ts` line 469, partialize at line 469). Crucially, the persist options have NO `version` number set. When v2 changes the store shape (multi-resume documents array, active resume ID, user preferences, settings), existing users' localStorage will contain the OLD shape. Zustand's persist middleware will attempt to rehydrate this stale data. Without a version number, the middleware has no way to detect the mismatch. The default shallow merge means: new fields will be `undefined`, old fields may conflict with new types, and the temporal middleware (zundo) may break because historical states have the old shape. Worst case: the user's single resume document is silently lost.

**Why it happens:**
Zustand's persist middleware is forgiving by design -- it shallow-merges stored state with initial state. This works when you only ADD new fields. It breaks when you RENAME fields (`document` -> `documents`), RESTRUCTURE data (object -> array), or REMOVE fields. The current store was designed for a single-user v1 with no migration path.

**How to avoid:**
1. BEFORE changing the store shape, ship a release that adds `version: 1` to the current persist options. This sets a baseline version in localStorage for all existing users.
2. When changing the shape for v2, increment to `version: 2` and provide a `migrate` function:
   ```typescript
   migrate: (persistedState: any, version: number) => {
     if (version === 0 || version === 1) {
       // Transform v1 shape to v2
       return {
         documents: [persistedState.document],
         activeResumeId: persistedState.document?.id,
         onboardingComplete: persistedState.onboardingComplete,
       };
     }
     return persistedState;
   }
   ```
3. Test the migration with actual v1 localStorage snapshots: serialize the current store state, then verify the migrate function produces valid v2 state.
4. Handle the edge case where `version` is undefined (pre-versioning users) -- treat it as version 0.
5. Consider migrating resume persistence from localStorage to the database once auth is in place, using a custom Zustand `PersistStorage` adapter.

**Warning signs:**
- Users report their resume disappeared after updating to v2
- Console errors about `undefined` properties on the document object
- The onboarding screen shows again for existing users (because `onboardingComplete` was lost in migration)
- Undo/redo (zundo temporal) breaks because historical states have the old shape

**Phase to address:**
Data model migration phase (FIRST v2 phase). Version the persistence BEFORE any schema changes are made. This is a prerequisite -- not optional.

---

### Pitfall 6: Database Schema Migration With Existing Data and SQLite Limitations

**What goes wrong:**
The current SQLite database has two tables (`experience_bank`, `job_descriptions`) with no `userId` column. Adding `userId` as NOT NULL will fail on existing rows because SQLite rejects `ALTER TABLE ... ADD COLUMN ... NOT NULL` without a DEFAULT value. Beyond userId, v2 needs new tables: `users`, `accounts`, `sessions`, `verification_tokens` (for Auth.js), `resumes`, `applications`. The current DB initialization in `src/lib/db/index.ts` (lines 43-78) uses raw `CREATE TABLE IF NOT EXISTS` SQL -- this approach does NOT handle schema evolution. If the table already exists with the old schema, the CREATE TABLE is a no-op, and new columns are never added. This means: existing users' databases will never get `userId` columns, new tables will be created but old tables remain stuck at v1 schema.

**Why it happens:**
v1 used a pragmatic approach: auto-create tables on first run, no formal migration system. Drizzle Kit is in `devDependencies` and has a `drizzle.config.ts` pointing to the schema, but the actual app uses raw SQL for table creation rather than Drizzle's migration runner. This works for greenfield deployment but breaks the moment you need to evolve the schema with existing data.

**How to avoid:**
1. Adopt Drizzle Kit's migration system: use `drizzle-kit generate` to create SQL migration files in `./drizzle/`, and `drizzle-kit migrate` to apply them.
2. Remove the raw `CREATE TABLE IF NOT EXISTS` statements from `initDb()` -- replace with Drizzle's migration runner at startup.
3. For adding `userId` to existing tables: create a two-step migration:
   - Step 1: `ALTER TABLE experience_bank ADD COLUMN user_id TEXT` (nullable)
   - Step 2: `UPDATE experience_bank SET user_id = 'seed-user-id' WHERE user_id IS NULL`
   - Step 3: Create new table with NOT NULL constraint, copy data, drop old, rename (SQLite standard pattern for altering constraints)
4. Test migrations against a copy of the production database (`.data/resumeforge.db`), not just empty databases.
5. Back up the database file before running any migration.
6. Remember SQLite limitations: no `ALTER COLUMN`, no `DROP COLUMN` before SQLite 3.35.0 -- complex changes require the create-copy-drop-rename pattern. Drizzle Kit handles this automatically in generated migrations.

**Warning signs:**
- `ALTER TABLE ADD COLUMN NOT NULL` errors during migration
- New columns silently missing because `CREATE TABLE IF NOT EXISTS` no-ops on existing tables
- Foreign key constraint violations when inserting new records
- Tests pass on fresh in-memory databases but fail on databases with existing data

**Phase to address:**
Database migration phase (FIRST v2 phase). Must happen before any feature that requires new schema.

---

### Pitfall 7: Auth.js v5 Integration Specifics With Next.js 16 and SQLite

**What goes wrong:**
Auth.js v5 has specific integration requirements that are easy to get wrong: (1) The Drizzle adapter requires you to manually add Auth.js tables (users, accounts, sessions, verification_tokens) to your schema -- it does NOT auto-create them. (2) The Credentials provider (email/password) does NOT work with database sessions by default -- you must use JWT strategy. (3) In Next.js 16, `middleware.ts` has been renamed to `proxy.ts`, which changes where auth checks go. (4) The `<html>` tag must have `suppressHydrationWarning` when using next-themes + SessionProvider, or you get hydration errors. (5) Cookie size limits (4KB) can silently truncate large JWT sessions. (6) Edge runtime compatibility requires splitting auth config into `auth.config.ts` (edge-safe) and `auth.ts` (full, with adapter), because `better-sqlite3` (the current DB driver) cannot run at the edge.

**Why it happens:**
Auth.js v5 is a major rewrite that looks simple in tutorials but has sharp edges in production. The combination of Credentials + OAuth providers, SQLite (not a typical production DB for auth), and Next.js 16's middleware changes creates a matrix of compatibility issues. Most tutorials show either Credentials-only or OAuth-only, not both together.

**How to avoid:**
1. Use JWT strategy for sessions (not database sessions) since Credentials provider requires it. OAuth sessions will also use JWT for consistency.
2. Split auth config: `auth.config.ts` for edge-compatible options (providers, pages, callbacks), `auth.ts` for the full config with Drizzle adapter.
3. Add Auth.js tables to `src/lib/db/schema.ts` manually, matching the Drizzle adapter's expected schema exactly.
4. Add `suppressHydrationWarning` to the `<html>` tag in `layout.tsx`.
5. Wrap the app in both `SessionProvider` (Auth.js) and `ThemeProvider` (next-themes) at the root layout level.
6. Test auth flow end-to-end: sign up with email, sign in with Google, session persistence across page reloads, protected API routes returning 401 without session.
7. Set `AUTH_SECRET` in environment variables (32+ byte random string).

**Warning signs:**
- Sessions disappear on page refresh (missing AUTH_SECRET)
- "Hydration mismatch" errors in console after adding SessionProvider
- Credentials login works but Google OAuth fails (or vice versa)
- API routes work in development but fail in production (edge runtime vs. Node runtime mismatch)
- `better-sqlite3` error when auth middleware tries to run at the edge

**Phase to address:**
Auth phase (FIRST or SECOND v2 phase). Auth is foundational -- every subsequent feature depends on it.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Keep localStorage for resume persistence after adding auth | No migration needed, works immediately | Data not tied to user account, lost on browser clear, no cross-device sync, localStorage 5MB limit exceeded with multiple resumes + rawLatex | Never once auth exists. Data must move server-side. |
| Add dark mode classes per-component instead of systematic audit first | Can ship feature-by-feature, looks done faster | Patchwork appearance (some components adapt, others dont), inconsistent tokens, every new component must manually verify both themes, 37 files remain broken | Only for 1-2 components during prototyping phase |
| Skip Zustand version migration, just reset localStorage on v2 | Zero migration code, simpler implementation | Users lose their resume data and onboarding state on first v2 load -- unacceptable for a resume app | Never. Data loss for a resume is unforgivable. |
| Use separate DndContext per kanban column | Easier per-column implementation, matches editor pattern | Cross-column drag will never work -- this is architecturally impossible with nested DndContext | Never. Cross-column drag is a core kanban requirement. |
| Add userId columns as nullable and never enforce NOT NULL | Avoids complex SQLite migration (create-copy-drop-rename) | Orphaned data without user association, queries without WHERE userId return all users data, security vulnerability | Only during the migration transition window (hours, not weeks) |
| Keep raw CREATE TABLE IF NOT EXISTS for DB init | Simple, no migration tooling to learn | Schema evolution impossible, new columns silently missing on existing databases, completely blocks v2 features | Never for v2. Must switch to Drizzle Kit migrations. |
| Store API key in localStorage instead of server-side | Quick settings implementation, no database needed | API key visible in browser DevTools, survives after logout, accessible by malicious scripts | Never. API keys must be server-side only. |

## Integration Gotchas

Common mistakes when connecting to external services and libraries in v2.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Auth.js v5 + Credentials provider | Using database sessions -- Credentials provider returns no user ID for the adapter to store | Use JWT strategy (`session: { strategy: "jwt" }`) for Credentials; JWT works with both Credentials and OAuth |
| Auth.js v5 + Next.js 16 `<html>` tag | Not adding `suppressHydrationWarning` to `<html>` tag in layout.tsx | Always add it -- next-themes and SessionProvider both modify the element client-side, causing hydration mismatch |
| Auth.js v5 + existing API routes | Forgetting to protect existing routes (`/api/bank`, `/api/jd`, `/api/tailor`, `/api/compile`, `/api/parse`, `/api/bank/seed`, `/api/health`) | Create a `requireAuth()` wrapper and apply to ALL 8 existing API routes; test each with curl and no session cookie |
| Auth.js v5 + Drizzle adapter | Assuming the adapter auto-creates auth tables in SQLite | Manually add users, accounts, sessions, verification_tokens tables to your Drizzle schema and generate a migration |
| Auth.js v5 + better-sqlite3 at edge | Putting adapter config in middleware (edge runtime cannot load better-sqlite3) | Split config: `auth.config.ts` (edge-safe, no adapter) for middleware; `auth.ts` (full, with Drizzle adapter) for API routes |
| next-themes + Tailwind v4 | Using `darkMode: 'class'` in tailwind.config (v3 pattern) | Tailwind v4 uses `@custom-variant dark (&:is(.dark *))` -- already configured in globals.css line 5; do not add conflicting config |
| next-themes + shadcn/ui | Setting `attribute="data-theme"` instead of `attribute="class"` | shadcn/ui CSS variables respond to the `.dark` class, not data attributes; must use `attribute="class"` |
| @dnd-kit kanban + editor | Copying the editors nested DndContext pattern for kanban columns | Editor nests DndContext because entries dont cross sections; kanban needs a SINGLE DndContext for cross-column drag |
| Zustand persist + SSR (Next.js) | Store rehydration causes hydration mismatch between server and client render | Use a `hasHydrated` flag pattern or `onRehydrateStorage` callback; do not render persisted state on first server render |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Loading all resumes into Zustand store at once | Slow initial hydration, high memory, laggy tab switching | Load only metadata (name, date, template, ATS score) for resume bank cards; load full document (with rawLatex) only when editing | 10+ resumes, each with rawLatex averaging 10-50KB |
| Re-running ATS analysis on every keystroke for all open resume tabs | UI jank, high CPU usage from useAnalysis hook running in section-list.tsx | Scope analysis to the ACTIVE resume tab only; analysis hook must check activeResumeId before computing | 3+ resume tabs open simultaneously |
| Fetching entire experience bank on dashboard load | Slow dashboard, unnecessary API call, large payload | Dashboard needs only counts and 3-5 recent items; add pagination or limit to the bank API | 100+ experience bank entries |
| Rendering all kanban cards in all columns at once | Janky scroll, slow column transitions, high DOM node count | Virtualize kanban columns with >20 cards; or paginate within columns | 50+ total application cards across all columns |
| SQLite file locking under concurrent auth sessions | Write timeouts, "database is locked" errors on multi-user deployment | WAL mode already enabled (good); add connection pooling/retry logic; consider moving to PostgreSQL if deploying multi-instance | 5+ simultaneous users performing write operations |
| localStorage quota exceeded with multiple resumes | Silent persistence failure, store falls back to defaults, user loses data | Move resume data to server-side database once auth exists; localStorage should only cache the active session | 5+ resumes with rawLatex + history state from zundo |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Existing API routes accessible without authentication after adding auth UI | Any user can read/modify any other users resumes and experience bank via direct API calls | Add `requireAuth()` to ALL 8 existing API routes; test with curl/Postman without session cookie; all must return 401 |
| Claude API key exposed in client-visible settings page | API key visible in browser, abused by third parties, cost explosion | Settings page stores key server-side only; render masked version (`sk-ant-...xxxx`) to client; API calls use server-side key |
| User ID from client request body instead of server session | User spoofing -- attacker sends another users userId in request body | ALWAYS extract userId from `auth()` server-side session, never trust client-provided userId in request body |
| No rate limiting on AI endpoints after public launch | Cost explosion from abuse (Claude API is expensive at $3-$15/million tokens) | Add per-user rate limiting on `/api/tailor` and `/api/parse` before or alongside auth launch |
| Soft delete without access scoping | "Deleted" resumes and experience bank entries still accessible via direct API calls by other users | All queries (including soft-deleted records) must filter by userId |
| Session token in localStorage instead of httpOnly cookie | XSS attack can steal session token | Auth.js uses httpOnly cookies by default -- do not override this to store in localStorage |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Forcing re-onboarding after adding auth | Existing v1 users lose their localStorage resume and must re-upload everything after creating an account | Detect existing localStorage data on first login; offer to migrate it into the new users account; one-time import flow |
| Dark mode toggle without system preference support | Users who set OS to dark mode see light mode by default until they find the toggle | Default to `system` theme (`defaultTheme="system"` + `enableSystem` in next-themes); let users override to light/dark explicitly in settings |
| Kanban board without keyboard navigation | WCAG accessibility violation; screen reader users cannot manage applications | @dnd-kit has built-in `KeyboardSensor` support (already used in editor); enable it for kanban with appropriate `coordinateGetter` |
| Resume bank cards showing too much information | Visual overload; users cannot scan quickly to find the resume they want | Card shows only: name, last edited date, ATS score badge. Full details on click/expand. Follow USER-JOURNEY.md spec. |
| Application tracker without bulk status updates | Users with 20+ applications must drag each card individually to update status | Add multi-select checkboxes + "Move to [column]" dropdown alongside drag-and-drop |
| Settings changes not reflecting immediately | User toggles dark mode or changes default template, nothing happens until page reload | Use reactive Zustand store for user preferences; next-themes handles theme changes instantly if used correctly |
| No visual feedback during resume switching | User clicks a resume tab, nothing visibly changes for 500ms while store updates | Add a brief loading skeleton or transition animation when switching activeResumeId; preload the next resumes data |
| Landing page shown to authenticated users | Returning users must click through marketing page every visit | Auth middleware should redirect authenticated users from `/` to `/dashboard` immediately |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Authentication:** Login/logout works, but existing API routes (`/api/bank`, `/api/bank/[id]`, `/api/jd`, `/api/jd/[id]`, `/api/jd/[id]/analyze`, `/api/tailor`, `/api/compile`, `/api/parse`, `/api/bank/seed`) are still unprotected -- test every route with no session cookie, all must return 401
- [ ] **Multi-resume store:** Can create multiple resumes, but `tailoring-store.ts` still calls `useResumeStore.getState().document` (singular, 4 call sites) -- verify tailoring scopes to the active resume via activeResumeId
- [ ] **Multi-resume store:** Store migration works for new shape, but zundo temporal history contains old-shape snapshots -- verify undo/redo does not crash after migration
- [ ] **Dark mode:** Toggle works and new components look right, but 37 existing files have 177 hardcoded color references -- run grep verification, must return zero matches
- [ ] **Dark mode:** CSS variables adapt, but the `<html>` tag in layout.tsx is missing `suppressHydrationWarning` -- verify no hydration errors in production build
- [ ] **Kanban drag-and-drop:** Cards drag within columns, but cross-column drag does not work -- test moving a card from "Applied" to "Interview" column
- [ ] **Database migration:** New tables exist, but existing `experience_bank` rows have NULL userId -- verify backfill ran and NOT NULL constraint is enforced
- [ ] **Database migration:** `initDb()` still has raw CREATE TABLE IF NOT EXISTS SQL -- verify it has been replaced with Drizzle migration runner
- [ ] **Settings persistence:** Theme preference saves to localStorage, but does not survive logout/login on another device -- verify preferences stored in database
- [ ] **Resume tabs:** Tabs render and switch, but analysis panel (`useAnalysis` hook) still computes against the previous resume -- verify ATS scores update on tab switch
- [ ] **Landing page:** Looks great, but authenticated users still see it -- verify middleware redirects to `/dashboard`
- [ ] **Experience bank dedup:** Duplicate detection works, but merge deletes source entries that may be referenced by `bankEntryId` in existing resume entries -- verify referential integrity
- [ ] **SessionStorage handoff:** `pendingTailoring` in sessionStorage has no `resumeId` -- verify tailoring applies to the correct resume when multiple are open

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Users lose localStorage data during Zustand store migration | HIGH | No recovery possible for lost data. Prevention is the ONLY option. Implement versioned migration and test exhaustively before shipping. As mitigation: add an "Export Resume as JSON" feature before v2 ships so users have a backup path. |
| Hardcoded colors missed in dark mode audit | LOW | Run grep for hardcoded color patterns; fix incrementally per component. Users will report specific broken screens. Visual regression in dark mode will catch these. |
| Unprotected API routes discovered after auth launch | HIGH | Immediately add auth middleware to all routes. Audit server access logs for unauthorized data access. Rotate any exposed Claude API keys. Notify affected users if PII was accessed. |
| Wrong resume mutated by tailoring in multi-resume mode | MEDIUM | Zundo undo/redo can recover recent state. If persisted to database, restore from backup. Add `resumeId` validation assertion to the suggestion applier to prevent recurrence. |
| Database migration fails on production SQLite file | MEDIUM | SQLite databases are single files -- restore from backup. Always `cp .data/resumeforge.db .data/resumeforge.db.bak` before migrations. Test migration on a copy first. |
| DndContext conflicts between editor and kanban | LOW | The two features are on separate routes; conflicts only possible if both are in the same layout. Fix by ensuring route-level isolation. No data loss involved. |
| Auth.js hydration errors in production | LOW | Add `suppressHydrationWarning` to `<html>` tag. If persistent, verify SessionProvider and ThemeProvider ordering in layout. No data loss. |
| SQLite locked under concurrent writes | MEDIUM | WAL mode should prevent most issues. If persistent: add retry logic with exponential backoff, or migrate to PostgreSQL for multi-instance deployments. |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Single-resume assumption (store, API, session) | Phase 1: Data Model + Auth | `useResumeStore` supports multiple documents; `activeResumeId` propagates to tailoring and analysis stores; API routes accept resumeId |
| No user context in database | Phase 1: Data Model + Auth | All database queries filter by userId; query without userId returns error or empty; curl to API routes without session returns 401 |
| Zustand localStorage persistence breaking | Phase 1: Data Model + Auth | Snapshot test: serialize v1 localStorage, run migrate function, verify v2 shape is valid and complete |
| Database migration with existing data | Phase 1: Data Model + Auth | Run migration against copy of production `.data/resumeforge.db`; all rows have valid userId; no NULL userId in NOT NULL columns |
| Auth.js v5 integration edge cases | Phase 1: Data Model + Auth | Email signup, Google OAuth, session persistence across reload, protected routes all work end-to-end |
| Hardcoded colors (177 occurrences in 37 files) | Phase 2: UI Redesign + Theming | `grep -r "bg-gray\|bg-white\|text-gray\|border-gray\|bg-blue\|text-blue" src/` returns zero matches |
| DndContext conflict in kanban | Phase 3: Application Tracker | Cards drag between columns; `onDragEnd` reports correct source and destination column; no interference with editor on separate route |
| SessionStorage handoff breaking with multi-resume | Phase 3 or 4: Editor Updates | Start tailoring for Resume A, switch to Resume B, verify tailoring does not apply to B; `pendingTailoring` payload includes and validates resumeId |
| Unprotected existing API routes | Phase 1: Data Model + Auth | Automated test: call each of the 8 existing API routes with no session; all return 401 Unauthorized |
| Settings not persisting server-side | Phase 4 or 5: Settings | Log out, log in on different browser/device; verify theme, default template, API key mask are all preserved |
| Landing page not redirecting authenticated users | Phase 2: UI Redesign (landing page) | Authenticated user navigates to `/`; verify HTTP redirect to `/dashboard` |
| Experience bank dedup creating orphaned references | Phase 4 or 5: Experience Bank Dedup | Merge two entries; verify all resume entries with `bankEntryId` pointing to the deleted entry are updated to the merged entry |

## Sources

- [Auth.js v5 Migration Guide](https://authjs.dev/getting-started/migrating-to-v5) -- official migration documentation for NextAuth v5
- [Auth.js Next.js Reference](https://authjs.dev/reference/nextjs) -- official Next.js integration guide
- [shadcn/ui Dark Mode with Next.js](https://ui.shadcn.com/docs/dark-mode/next) -- official dark mode setup with next-themes
- [shadcn/ui Theming](https://ui.shadcn.com/docs/theming) -- CSS custom properties system
- [Tailwind CSS Dark Mode](https://tailwindcss.com/docs/dark-mode) -- official v4 dark mode documentation
- [Tailwind v4 Dark Mode Breaking Changes](https://github.com/tailwindlabs/tailwindcss/discussions/16517) -- community-reported upgrade issues
- [next-themes Browser Preference Override Bug (v4)](https://github.com/tailwindlabs/tailwindcss/discussions/17810) -- `@custom-variant` fix
- [ThemeProvider Hydration Error in Next.js 15+](https://github.com/shadcn-ui/ui/issues/5552) -- suppressHydrationWarning requirement
- [@dnd-kit: Events Dont Propagate Across DndContext Boundaries](https://github.com/clauderic/dnd-kit/discussions/766) -- maintainer confirmation
- [@dnd-kit: Nested SortableContexts onDragEnd Reports Wrong Context](https://github.com/clauderic/dnd-kit/issues/1344) -- confirmed bug
- [@dnd-kit: Parent DndContext for Cross-List Drag](https://github.com/clauderic/dnd-kit/issues/1570) -- architecture guidance
- [Drizzle ORM Migrations](https://orm.drizzle.team/docs/migrations) -- official migration documentation
- [Zustand Persist Middleware Reference](https://zustand.docs.pmnd.rs/reference/middlewares/persist) -- version and migrate options
- [Zustand: Migration on First Persist](https://github.com/pmndrs/zustand/discussions/1717) -- community migration patterns
- [Zustand: Persist Rehydration Merge Issue](https://dev.to/atsyot/solving-zustand-persisted-store-re-hydtration-merging-state-issue-1abk) -- function disappearing after rehydration
- [Building Optimal User Database Model](https://www.donedone.com/blog/building-the-optimal-user-database-model-for-your-application) -- multi-user schema design
- [How to Store Authentication Data in a Database](https://www.red-gate.com/blog/how-to-store-authentication-data-in-a-database-part-1) -- auth schema best practices
- Codebase analysis: `src/lib/store/resume-store.ts` (473 lines), `src/lib/store/tailoring-store.ts` (285 lines), `src/lib/store/analysis-store.ts` (60 lines), `src/lib/db/schema.ts` (42 lines), `src/lib/db/index.ts` (117 lines), `src/app/page.tsx` (245 lines), `src/app/layout.tsx` (34 lines), `src/app/globals.css` (129 lines), `src/components/editor/section-list.tsx` (224 lines), `src/components/editor/sortable-entry.tsx` (72 lines), `src/types/resume.ts` (77 lines), `drizzle.config.ts`, `package.json`

---
*Pitfalls research for: ResumeForge v2 -- adding auth, multi-resume, kanban, premium UI, and dark mode to existing v1 single-user app*
*Researched: 2026-03-16*
