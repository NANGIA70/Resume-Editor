# Project Research Summary

**Project:** ResumeForge v2.0 -- Full Product Experience
**Domain:** AI-powered resume tailoring platform -- expanding from single-user tool to multi-user SaaS
**Researched:** 2026-03-16
**Confidence:** HIGH

## Executive Summary

ResumeForge v2 transforms a working single-user, single-resume editor into a multi-user job search platform. The v1 product (LaTeX-powered resume editing, 4-intensity AI tailoring, experience bank, ATS scoring) is validated and stable with 714+ tests. The v2 milestone adds authentication, multi-resume management, a kanban application tracker, a dashboard hub, dark/light theming, a settings page, a landing page, and experience bank deduplication. The core architectural challenge is migrating resume state from client-side localStorage (Zustand persist) to server-side SQLite while preserving the existing editor, tailoring, and analysis subsystems -- which are extensive and should remain untouched internally.

The recommended approach is to add only 5 new runtime packages (better-auth, bcryptjs, next-themes, date-fns, fuzzball) to the existing validated stack. Better Auth replaces the originally-considered Auth.js v5 as the auth solution -- the Auth.js team officially joined Better Auth in September 2025, making it the forward-looking choice with native Drizzle + SQLite support and no adapter gymnastics. The build order is strictly dependency-driven: auth and database schema first (everything depends on userId), then UI shell and theming (all new pages need these), then multi-resume, then application tracker, then dashboard (which aggregates data from everything else), then settings and polish.

The top risks are: (1) the single-resume assumption is baked into every layer of the codebase -- 3 Zustand stores, 10+ components, all API routes, sessionStorage handoff, and localStorage persistence all assume one resume, and migrating this is the highest-complexity refactor; (2) 177 hardcoded Tailwind color classes across 37 files must be systematically replaced with semantic tokens before dark mode works -- doing this before building new UI pages prevents the debt from growing; (3) existing API routes have zero authentication, and adding auth as a "login gate" without simultaneously adding userId scoping to every database query creates security theater where authenticated users can still access each other's data. All three risks are addressed by making the data model migration and auth the very first v2 phase.

## Key Findings

### Recommended Stack

The v1 stack (Next.js 16, React 19, Tailwind v4, shadcn/ui, Drizzle ORM, better-sqlite3, Zustand, Zod, dnd-kit, nanoid, lucide-react) is fully validated and unchanged. v2 adds a minimal set of 5 runtime packages plus 1 dev dependency.

**New technologies for v2:**
- **better-auth** (^1.5.5): Authentication framework -- native Drizzle + SQLite support, built-in email/password and Google OAuth, TypeScript-first with full type inference. The Auth.js team joined Better Auth in Sep 2025; Better Auth is the recommended path for all new projects. Uses the existing better-sqlite3 Database instance directly with no adapter.
- **bcryptjs** (^2.4.3): Password hashing -- pure JavaScript, Edge-compatible, required peer dependency for better-auth email/password. 12 salt rounds for 2026 security.
- **next-themes** (^0.4.6): Theme switching -- the shadcn/ui-recommended dark mode solution. The project's globals.css already has complete `.dark` CSS variables and `@custom-variant dark` configured. next-themes provides the toggle, localStorage persistence, system preference detection, and FOUC prevention.
- **date-fns** (^4.1.0): Relative time formatting for dashboard activity feed -- tree-shakeable (only `formatDistanceToNow` gets bundled, approximately 2KB). Functional API matches the project's style.
- **fuzzball** (^2.2.3): Fuzzy string matching for experience bank bullet deduplication -- has a purpose-built `fuzzy_dedupe()` function. Token-aware scoring via `token_set_ratio` catches semantically similar bullets in different word orders.

**What does NOT need new packages:** Kanban drag-and-drop (dnd-kit already installed), dashboard layout (shadcn/ui Card), settings forms (shadcn/ui), route protection (better-auth + Next.js 16 proxy.ts), form validation (Zod), IDs (nanoid), icons (lucide-react), animations (tw-animate-css).

**What to avoid:** Auth.js/NextAuth (entering maintenance mode), Prisma (project uses Drizzle), @dnd-kit/react v0.x (unstable), Fuse.js (search, not dedup), argon2 (native bindings break Edge), charting libraries (dashboard stats are simple counts, not charts), TanStack Query/SWR (overkill at this scale).

See [STACK.md](./STACK.md) for full package details, code examples, version compatibility matrix, and rationale.

### Expected Features

**Must have (table stakes) -- v2.0 launch:**
- Email + password authentication with Google OAuth
- Protected routes with session persistence
- Landing page with marketing CTA
- Sidebar navigation (replaces current ad-hoc header links)
- Dark mode + light mode + system theme detection
- Resume bank (multi-resume card grid with CRUD)
- Application tracker with 6-column kanban board (Saved, Applied, Phone Screen, Onsite, Offer, Rejected)
- Dashboard with stats cards, pipeline summary, and quick actions
- Settings page (profile, API key encryption, theme preference, defaults)
- Resume tabs in editor for quick-switching between open resumes

**Should have (differentiators) -- v2.x after core stabilizes:**
- Dashboard activity feed with relative timestamps
- Experience bank dedup + bullet merging with fuzzy matching
- Application notes + status change timeline
- Dashboard stats with week-over-week trends
- Empty state guidance with contextual CTAs
- Keyboard shortcuts / command palette (Cmd+K)

**Defer to v3+:**
- Real-time collaboration / resume sharing
- Chrome extension for job saving
- Email notifications / follow-up reminders
- Calendar integration
- Custom kanban columns
- Additional OAuth providers beyond Google
- Billing / payments (explicitly out of scope per PROJECT.md)

**Competitive positioning:** None of the three direct competitors (Teal, Huntr, ApplyArc) offer dark mode. ResumeForge's experience bank, 4-intensity tailoring, and inline diff annotations remain unique. v2 adds the organizational layer that transforms a powerful single-session tool into a daily-use job search platform.

See [FEATURES.md](./FEATURES.md) for full feature landscape, dependency graph, competitor matrix, and prioritization.

### Architecture Approach

The architecture remains a Next.js monolith with SQLite, extended with route groups to separate public pages (landing, auth) from authenticated pages (dashboard, editor, resumes, applications, settings). A shared AppShell layout provides sidebar navigation for all authenticated routes. The critical migration is replacing Zustand's `persist` middleware (localStorage) with explicit load/save via API routes -- the database becomes the single source of truth, Zustand becomes a runtime cache. Existing editor components (50+ files) continue reading from `useResumeStore.document` unchanged; only the hydration source changes (API fetch instead of localStorage rehydration). Every database query passes through a repository layer that requires `userId` as the first parameter -- defense-in-depth against the known Next.js middleware bypass vulnerability (CVE-2025-29927).

**Major components:**
1. **Auth Layer** -- better-auth with `toNextJsHandler` for route handlers, `getSessionCookie` for Next.js 16 proxy.ts, `createAuthClient()` for React hooks
2. **Data Access Layer (Repositories)** -- user-scoped repositories for resumes, applications, experience bank, JDs, and settings. Every function requires `userId`. No unscoped queries permitted.
3. **Resume Store (Modified)** -- Zustand without persist; `loadResume(id)` fetches from API, debounced `saveResume()` writes to API. `activeResumeId` enables multi-resume support.
4. **Kanban Board** -- Single DndContext wrapping all 6 columns (NOT nested per-column DndContext), SortableContext within each column, closestCorners collision detection, optimistic updates with server reconciliation
5. **Theme System** -- next-themes ThemeProvider with `attribute="class"`, CSS variables already defined in globals.css. Systematic color token migration across 37 existing files.
6. **Dashboard** -- Aggregation queries across resumes and applications tables. Stats cards, pipeline summary, activity feed (optional enhancement).

See [ARCHITECTURE.md](./ARCHITECTURE.md) for full system diagrams, schema evolution, data flow changes, component boundaries, and project structure.

### Critical Pitfalls

1. **Single-resume assumption baked into every layer** -- 3 Zustand stores, 10+ components, all API routes, sessionStorage handoff, and localStorage persistence all assume one resume. Migrating to multi-resume requires adding `activeResumeId`, scoping tailoring and analysis stores per resume, updating API routes to accept resumeId, and creating a versioned Zustand persist migration. This must be the first thing addressed.

2. **No user context in the database** -- zero userId columns exist. Adding auth as a login gate without user-scoping every query means all users see all data. Auth and data isolation must be implemented as a single unit: add userId to existing tables, create requireAuth() helper, update all 10 API route files, and test every route with no session cookie.

3. **177 hardcoded color references across 37 files** -- `bg-gray-50`, `bg-white`, `text-gray-900`, etc. are not responsive to dark mode. The shadcn/ui CSS variable infrastructure is already in place but custom components do not use it. A systematic audit replacing hardcoded colors with semantic tokens (bg-background, text-foreground, border-border, etc.) must happen before building new v2 UI so new components use the correct system from day one.

4. **DndContext conflict between editor and kanban** -- the editor uses nested DndContext (entries never cross sections), but the kanban requires a SINGLE DndContext for cross-column drag. Copying the editor's pattern for kanban columns will silently break cross-column movement. Route isolation (separate pages) prevents interference.

5. **Zustand localStorage persistence breaking during store migration** -- the current persist config has no `version` number. Changing the store shape without a versioned migration causes silent data loss. Must add `version: 1` BEFORE any schema changes, then provide a `migrate` function for the v2 shape. Data loss for a resume app is unforgivable.

6. **SQLite schema migration with existing data** -- current DB init uses raw `CREATE TABLE IF NOT EXISTS` which cannot evolve existing schemas. Must switch to Drizzle Kit migrations. Adding `NOT NULL userId` requires the SQLite create-copy-drop-rename pattern since `ALTER TABLE ADD COLUMN NOT NULL` fails on existing rows.

See [PITFALLS.md](./PITFALLS.md) for all 7 critical pitfalls plus technical debt patterns, integration gotchas, performance traps, security mistakes, UX pitfalls, and recovery strategies.

## Implications for Roadmap

Based on combined research, the suggested phase structure strictly respects the dependency chain discovered across all four research files. Six phases, each delivering working functionality.

### Phase 1: Auth + Database Foundation + Data Model Migration
**Rationale:** Auth is the foundational dependency -- every per-user feature depends on userId. The data model migration (multi-resume, userId columns, Drizzle Kit migrations) must happen simultaneously because auth without data isolation is security theater, and multi-resume support must be in the data model before any UI references it. Zustand persist versioning must happen here, before the store shape changes.
**Delivers:** User registration (email + Google OAuth), session management, protected routes, userId-scoped data access on all existing API routes, new database schema (auth tables + resumes + applications + user_settings), Drizzle Kit migration system replacing raw CREATE TABLE statements, Zustand persist migration from v1 to v2 shape.
**Addresses:** Auth (P1), DB schema (P1), user data isolation, multi-resume data model
**Avoids:** Pitfalls 1 (single-resume assumption), 2 (no user context), 5 (Zustand migration), 6 (SQLite migration)
**Stack:** better-auth, bcryptjs

### Phase 2: UI Shell + Theme System + Landing Page
**Rationale:** Every new v2 page needs the sidebar navigation and theme support. Building the shell second means all subsequent pages are created within the correct layout and color system from the start. The hardcoded color audit must happen here -- before new components are built -- to prevent the debt from growing. The landing page is independent of auth and should be built alongside the shell.
**Delivers:** AppShell layout with collapsible sidebar navigation, ThemeProvider integration, systematic color token migration (177 references across 37 files), dark/light/system theme toggle, landing page with marketing CTA, route group structure separating public and authenticated pages, authenticated-user redirect from landing to dashboard.
**Addresses:** Navigation sidebar (P1), dark/light mode (P1), landing page (P1), theme toggle
**Avoids:** Pitfall 4 (hardcoded colors)
**Stack:** next-themes

### Phase 3: Multi-Resume Management + Editor Migration
**Rationale:** The resume bank is the core v2 value proposition and depends on the auth + schema from Phase 1 and the navigation shell from Phase 2. Dashboard and applications both reference resumes, so this must come before either. The resume store migration (remove persist, add loadResume/saveResume via API) is the critical integration point -- editor components remain internally unchanged.
**Delivers:** Resume bank page with card grid (name, date, ATS score badge, CRUD actions), resume create dialog (upload or start from template), editor loads resume by ID from URL (`/editor/[id]`), debounced auto-save to database, resume tabs in editor for quick-switching, modified JD page with resume picker for tailoring.
**Addresses:** Resume bank (P1), resume tabs (P1), multi-resume editor migration
**Avoids:** Pitfall 1 (single-resume assumption -- resolved at store and API level)

### Phase 4: Application Tracker + Kanban Board
**Rationale:** The kanban board depends on both resumes and JDs existing in the database (each application links a resume variant to a JD). This is the second core v2 value proposition. dnd-kit is already installed and tested; the kanban uses the same library with a different architecture (single DndContext for cross-column drag).
**Delivers:** Kanban board with 6 columns (Saved, Applied, Phone Screen, Onsite, Offer, Rejected), drag-and-drop between columns with optimistic updates, application cards showing company, role, match score, and linked resume, application create dialog, "Save as Application" integration after tailoring flow.
**Addresses:** Application tracker (P1), kanban board, match score on cards
**Avoids:** Pitfall 3 (DndContext conflict -- single DndContext wrapping all columns, route-isolated from editor)

### Phase 5: Dashboard + Activity Feed
**Rationale:** Dashboard aggregates data from resumes and applications -- building it earlier would show only empty states. By Phase 5, the resume bank and application tracker provide meaningful data to display. The activity feed is an enhancement that requires logging instrumentation across features built in Phases 3-4.
**Delivers:** Dashboard page with stats cards (total resumes, active applications, avg match score), application pipeline summary (counts per status), quick action buttons ("New Resume", "New Application"), activity feed with relative timestamps (date-fns), F-pattern information hierarchy.
**Addresses:** Dashboard (P1), activity feed (P2), pipeline summary
**Stack:** date-fns

### Phase 6: Settings + Experience Dedup + Polish
**Rationale:** Settings page has low dependencies (just auth). Experience bank dedup is the most complex v2 feature and becomes meaningful only after users have parsed multiple resumes. Polish (empty states, keyboard shortcuts, accessibility audit) requires all features to exist.
**Delivers:** Settings page (profile, encrypted API key storage, theme preference, default template/intensity), experience bank dedup with fuzzy matching (fuzzball), merge UI for duplicate bullets, empty state guidance across all pages, WCAG accessibility pass.
**Addresses:** Settings (P1), experience dedup (P2), empty states (P2)
**Avoids:** Pitfall related to API key exposure (server-side encrypted storage, not localStorage)
**Stack:** fuzzball

### Phase Ordering Rationale

- **Auth first because everything depends on userId.** The dependency graph is unambiguous: resume bank, applications, dashboard, settings, and experience dedup all require user identity. Building any UI feature before auth wastes effort on unscoped data.
- **Theme system before feature pages.** Every new page and component built after Phase 2 inherits correct dark mode support automatically. Building theme last means retrofitting every component (the 37-file audit would grow to 60+).
- **Resumes before applications.** Each application links to a resume. The resume bank must exist in the database before applications can reference it via foreign keys.
- **Applications before dashboard.** Dashboard stats aggregate from resumes AND applications. Building dashboard before its data sources yields empty screens.
- **Dedup last.** Meaningful only after multiple resumes have been parsed and the experience bank has accumulated entries from different sources. The fuzzy matching algorithm (fuzzball) needs real data to tune the threshold.
- **Pitfalls drive sequencing.** The three highest-risk pitfalls (single-resume assumption, no user context, store migration) are all addressed in Phase 1. The color audit (fourth-highest risk) is addressed in Phase 2. This front-loads risk mitigation.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1:** Better Auth integration with Next.js 16 proxy.ts (newer pattern replacing middleware.ts). Drizzle Kit migration system for evolving existing SQLite tables with data. Zustand persist versioned migration for the resume store shape change.
- **Phase 3:** Resume store migration from localStorage-persist to API-backed load/save. Debounced auto-save strategy. Resume tab memory management (loading multiple full ResumeDocuments simultaneously).
- **Phase 4:** dnd-kit kanban architecture with single DndContext for cross-column drag. Optimistic update + revert pattern for drag-and-drop. closestCorners vs. rectIntersection collision detection for tall columns.
- **Phase 6:** Fuzzball threshold tuning for resume bullet dedup (default 85 may need adjustment). Merge UI design for side-by-side bullet comparison. Encrypted API key storage pattern.

Phases with standard patterns (lower research overhead):
- **Phase 2:** next-themes integration is 3 files of boilerplate (shadcn/ui documents it exactly). Color token migration is mechanical (grep and replace). Sidebar navigation is a standard shadcn/ui pattern.
- **Phase 5:** Dashboard is standard aggregation queries + shadcn/ui Card components. Activity feed is a reverse-chronological list with date-fns formatting. No novel technical challenges.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All 5 new packages verified on npm with current versions. Better Auth's Auth.js consolidation confirmed via official blog post. Compatibility with existing stack (Drizzle, better-sqlite3, Next.js 16, React 19) verified in official docs. Intentionally minimal -- only 5 new runtime dependencies. |
| Features | HIGH | Competitor analysis covers Teal, Huntr, ApplyArc, and Built In with current feature sets. Feature dependencies mapped as a directed graph. MVP scope is well-defined with clear P1/P2/P3 tiers. Dark mode is confirmed as a competitive differentiator (no competitor offers it). |
| Architecture | HIGH | Based on deep codebase analysis of 80+ source files. Every integration point between new features and existing architecture is mapped. Schema evolution, data flow changes, component boundaries, and project structure are fully specified. Build order respects verified dependency chains. |
| Pitfalls | HIGH | Grounded in actual codebase analysis (specific line numbers, file counts, grep results). DndContext behavior confirmed via library maintainer statements on GitHub. SQLite limitations verified against official documentation. Security concerns (CVE-2025-29927 middleware bypass) sourced from official advisories. |

**Overall confidence:** HIGH

### Gaps to Address

- **Better Auth vs. Auth.js discrepancy across research files:** STACK.md recommends Better Auth (with strong rationale about the Auth.js team joining Better Auth). ARCHITECTURE.md and PITFALLS.md were written referencing Auth.js v5. The STACK.md recommendation should be followed -- Better Auth is the forward-looking choice. During Phase 1 planning, use Better Auth documentation exclusively and ignore Auth.js-specific patterns from ARCHITECTURE.md (e.g., `@auth/drizzle-adapter`, `SessionProvider`, JWT vs. database session choice). Better Auth has its own Drizzle integration and session management.
- **Session strategy (JWT vs. database):** ARCHITECTURE.md recommends database sessions (revocable, no size limits). PITFALLS.md warns that Auth.js Credentials provider requires JWT. With Better Auth, this decision may differ. Resolve during Phase 1 implementation by following Better Auth's recommended defaults.
- **Existing data migration for single-user to multi-user:** The strategy for backfilling userId on existing experience_bank and job_descriptions rows is sketched but needs testing against the actual production database file. Must test against a copy of `.data/resumeforge.db` before running in production.
- **Resume store loading state:** When transitioning from localStorage (instant hydration) to API-backed loading, there will be a brief period where `document` is null. Components that assume `document` is always defined (10+ components that consume `s.document`) may need null guards or a loading skeleton. Scope this during Phase 3 planning.
- **Kanban card ordering within columns:** The `applications` table schema includes a `position` integer for ordering, but the exact reordering algorithm (on drag within a column) needs specification. Fractional indexing or sequential integers with rebalancing -- resolve during Phase 4 planning.
- **Encrypted API key storage:** The settings page needs server-side encryption for Claude API keys. The specific encryption approach (AES-256-GCM with BETTER_AUTH_SECRET as key material, or a dedicated encryption key) needs specification during Phase 6 planning.

## Sources

### Primary (HIGH confidence)
- [Better Auth official docs](https://better-auth.com/docs/installation) -- installation, Drizzle adapter, Next.js integration
- [Auth.js joins Better Auth announcement](https://better-auth.com/blog/authjs-joins-better-auth) -- ecosystem consolidation (Sep 2025)
- [Better Auth 1.5 release](https://better-auth.com/blog/1-5) -- latest features, CLI
- [next-themes GitHub](https://github.com/pacocoursey/next-themes) -- v0.4.6, React 19 support
- [shadcn/ui dark mode docs](https://ui.shadcn.com/docs/dark-mode/next) -- official next-themes recommendation
- [date-fns npm](https://www.npmjs.com/package/date-fns) -- v4.1.0, tree-shaking
- [fuzzball GitHub](https://github.com/nol13/fuzzball.js) -- fuzzy_dedupe, scoring algorithms
- [Auth.js Drizzle Adapter](https://authjs.dev/getting-started/adapters/drizzle) -- reference for migration patterns
- [Next.js Authentication Guide](https://nextjs.org/docs/app/guides/authentication) -- framework auth patterns
- [Drizzle ORM Migrations](https://orm.drizzle.team/docs/migrations) -- schema evolution
- [@dnd-kit DndContext event propagation](https://github.com/clauderic/dnd-kit/discussions/766) -- maintainer confirmation of boundary behavior
- [CVE-2025-29927 middleware bypass](https://clerk.com/articles/complete-authentication-guide-for-nextjs-app-router) -- security advisory context
- Codebase analysis: 80+ source files analyzed for integration points, dependency chains, and migration requirements

### Secondary (MEDIUM confidence)
- [better-auth vs nextauth vs clerk comparison](https://supastarter.dev/blog/better-auth-vs-nextauth-vs-clerk) -- comparative analysis
- [dnd-kit + Tailwind + shadcn/ui kanban](https://github.com/Georgegriff/react-dnd-kit-tailwind-shadcn-ui) -- community kanban implementation
- [LogRocket: Build Kanban Board with dnd-kit](https://blog.logrocket.com/build-kanban-board-dnd-kit-react/) -- kanban architecture patterns
- Competitor product analysis: Teal, Huntr, ApplyArc, Built In -- feature sets, pricing, UX patterns

### Tertiary (LOW confidence)
- Dark mode adoption statistics (82% mobile users) -- marketing/survey data, directionally accurate
- Hybrid auth conversion improvement (8.5%) -- single source, not independently verified

---
*Research completed: 2026-03-16*
*Ready for roadmap: yes*
