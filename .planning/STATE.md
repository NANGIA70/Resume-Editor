---
gsd_state_version: 1.0
milestone: v2.0
milestone_name: Full Product Experience
current_phase: Phase 11 — Experience Bank Dedup & AI Enhancement (next)
current_plan: Plan 1 of TBD
status: unknown
stopped_at: Phase 10 complete — all 3 plans executed, dashboard and settings verified
last_updated: "2026-03-19T21:40:00.000Z"
progress:
  total_phases: 8
  completed_phases: 6
  total_plans: 21
  completed_plans: 21
---

# Project State: ResumeForge

**Last updated:** 2026-03-19
**Current phase:** Phase 11 — Experience Bank Dedup & AI Enhancement (next)
**Current plan:** Plan 1 of TBD
**Overall status:** 6 of 8 v2 phases complete. All Phase 10 plans done.

## Phase Status

| Phase | Name | Status | Progress |
|-------|------|--------|----------|
| 6 | Auth & Database Foundation | Complete | 4/4 |
| 7 | UI Shell & Theme System | Complete | 3/3 |
| 07.1 | Design Polish | Complete | 3/3 |
| 07.2 | AI-Assisted rawLatex Editing | Complete | 1/1 |
| 8 | Resume Management | Complete | 4/4 |
| 9 | Application Tracker | Complete | 3/3 |
| 10 | Dashboard & Settings | Complete | 3/3 |
| 11 | Experience Bank Dedup & AI Enhancement | Not started | 0/? |

## What Has Been Done

### Phase 6: Auth & Database Foundation
- Plan 06-01: Schema with auth tables, userId columns, Drizzle Kit migrations, AES-256 API key encryption
- Plan 06-02: Better Auth server, client hooks, requireAuth helper, proxy middleware, Resend email verification
- Plan 06-03: userId-scoped repositories, requireAuth on all 9 API routes, first-user backfill function
- Plan 06-04: Auth UI with Login/Sign Up tabs, Google OAuth, verify page

### Phase 7: UI Shell & Theme System
- Plan 07-01: Theme infrastructure (next-themes, ThemeProvider, ThemeToggle), route groups (app)/(auth), shadcn sidebar, CSS specificity fix
- Plan 07-02: Landing page, sidebar navigation, empty state placeholder pages
- Plan 07-03: Color token migration — 39 files migrated from hardcoded Tailwind colors to semantic tokens with dark: variant overrides

### Phase 07.1: Design Polish
- Plan 07.1-01: Logo redesign — hammer+anvil+resume SVG with sparks, shared component
- Plan 07.1-02: Landing page redesign — Instrument Serif + DM Sans fonts, editorial aesthetic, staggered animations, atmospheric backgrounds, before/after resume carousel
- Plan 07.1-03: Editor sidebar fix — flex-based sizing within SidebarInset, semantic error tokens

### Phase 07.2: AI-Assisted rawLatex Editing
- Plan 07.2-01: patch-latex API endpoint (Claude Sonnet), useLatexSync hook, LatexSyncIndicator, compile route simplified

### Phase 8: Resume Management
- Plan 08-01: Resume CRUD backend — resumes table, resume-repository, 6 API routes, DOCX extraction via mammoth
- Plan 08-02: Resume list page UI — card grid with ATS score badges, three-dot CRUD menu, New Resume dialog
- Plan 08-03: Editor DB integration — useAutoSave hook (2s debounce), SaveIndicator, /editor/[id] dynamic route
- Plan 08-04: Editor tabs — Zustand tab store, browser-style tab bar, Cmd+Click multi-tab, rename sync

### Phase 9: Application Tracker
- Plan 09-01: Application tracker backend — applications/applicationEvents tables, repository with CRUD + status transitions + timeline events, 4 API route files, Zustand board store, 31 tests
- Plan 09-02: Kanban board UI — 6-column CSS Grid kanban with @dnd-kit drag-and-drop, colored accent headers, mobile tab bar, DragOverlay feedback, empty state overlay
- Plan 09-03: CRUD dialogs (create/delete), detail drawer (Sheet) with editable fields + status dropdown + notes + timeline, post-tailoring "Track this application?" prompt, interview round entries
- Extra: Per-column search, 9-option sort dropdown, same-status drag fix, sidebar collapse toggle, CSS Grid column layout

## What Is Next

- Phase 10: Dashboard & Settings (DASH-01, DASH-02, DASH-03, SETT-01, SETT-02, SETT-03, SETT-04)

## Decisions Made

| Decision | Date | Context |
|----------|------|---------|
| better-auth over Auth.js | 2026-03-16 | Auth.js team joined Better Auth; native Drizzle+SQLite |
| 5 new packages only | 2026-03-16 | better-auth, bcryptjs, next-themes, date-fns, fuzzball |
| Premium design dark+light | 2026-03-16 | Competitive differentiator; WCAG compliant |
| Kanban for applications | 2026-03-16 | 6 fixed columns, dnd-kit (already installed) |
| Proxy uses getSessionCookie not auth | 2026-03-17 | Avoids better-sqlite3 in Edge Runtime |
| Resend graceful missing API key | 2026-03-17 | Logs warning + URL for local dev without email config |
| userId as first param in repos | 2026-03-18 | Makes forgetting it a compile error, defense in depth |
| findById checks id AND userId | 2026-03-18 | Prevents cross-user access by guessing entry IDs |
| Vague auth error messages | 2026-03-18 | Never reveal if email exists or which credential was wrong |
| Instrument Serif + DM Sans font pair | 2026-03-19 | Distinctive serif display + refined sans body |
| Hard-delete for resumes (not soft-delete) | 2026-03-19 | Resumes are user documents, not archivable reference data |
| Optimistic CRUD with revert on failure | 2026-03-19 | Immediate UI feedback, full refetch on API error |
| Zustand subscribe() over useEffect for auto-save | 2026-03-19 | Fires on store mutations directly, avoids React re-render overhead |
| CSS Grid for kanban columns | 2026-03-19 | Columns fill exact container height; flexbox scroll containers don't constrain cross-axis |
| Separate occurredAt + createdAt on events | 2026-03-19 | Users can adjust dates; system audit trail preserved |
| Interview rounds as custom timeline events | 2026-03-19 | eventType column distinguishes status_change vs interview_round vs note |
| Context-dependent initial status | 2026-03-19 | From kanban → Saved; from post-tailoring → Applied |
| Sort dropdown over cycling button | 2026-03-19 | 9 labeled options with checkmark, not blind cycling |
| getDashboardData extracted for testability | 2026-03-19 | Shared function callable from API route and tests, no HTTP mocking needed |
| Profile route: name only, email via client-side | 2026-03-19 | Better Auth changeEmail handles verification flow; server route only updates name |
| Per-user Anthropic: non-cached new instance | 2026-03-19 | Prevents key leakage between users; shared singleton as fallback |

## Roadmap Evolution

- Phase 07.1 inserted after Phase 7: Design Polish — Landing Page, Logo, Theme Quality (URGENT)
- Phase 07.2 inserted after Phase 07.1: AI-Assisted rawLatex Editing

## Accumulated Context

- Next.js 16 + React 19 + Tailwind v4 + shadcn/ui (base-ui, NOT Radix)
- SQLite + Drizzle ORM for persistence, Drizzle Kit for migrations
- Better Auth for authentication (email+password, Google OAuth, email verification via Resend)
- Zustand for client state (resume store, tailoring store, analysis store, editor tabs store, application store)
- All UI components use semantic tokens for dark/light mode
- Use render prop pattern (NOT asChild) for base-ui components
- For navigation links styled as buttons, use <Link> with Tailwind classes (NOT <Button>)
- @dnd-kit for drag-and-drop (separate DndContext per route — editor vs kanban)
- CSS Grid for kanban columns (flexbox scroll containers don't constrain cross-axis height)

## Performance Metrics

| Phase-Plan | Duration | Tasks | Files |
|------------|----------|-------|-------|
| 06-01 | ~10min | 3 | 12 |
| 06-02 | 5min | 2 | 8 |
| 06-03 | 8min | 2 | 22 |
| 06-04 | 2min | 2 | 5 |
| 07-01 | 12min | 2 | 34 |
| 07-03 | 17min | 2 | 40 |
| 07.1-01 | 3min | 1 | 1 |
| 07.1-02 | 8min | 2 | 3 |
| 07.1-03 | 3min | 1 | 2 |
| 07.2-01 | 5min | 2 | 6 |
| 08-01 | 6min | 2 | 15 |
| 08-02 | 4min | 2 | 5 |
| 08-03 | 5min | 2 | 8 |
| 08-04 | 5min | 3 | 6 |
| 09-01 | 5min | 2 | 10 |
| 09-02 | 4min | 2 | 7 |
| 09-03 | 7min | 3 | 9 |
| 10-01 | 5min | 2 | 15 |

## Blockers

None currently.

## Session Continuity

- **Stopped at:** Phase 10 complete — all 3 plans executed, dashboard and settings verified
- **Resume with:** `/gsd:execute-phase 10` for Plan 10-02 (Dashboard UI)

## Future Ideas (captured during testing)

- Interview steps within application detail drawer — DONE (added in Phase 9 as custom timeline events)
- rawLatex sync overhaul — resume formatting, add/remove bullets/sections not working properly (needs future phase)
- Grounded quantification suggestions — instead of generic "add quantification", show a concrete rewrite of the actual bullet (Phase 11)

---
*State initialized: 2026-03-09*
*Milestone v2.0 roadmap: 2026-03-16*
*Last comprehensive update: 2026-03-19*
