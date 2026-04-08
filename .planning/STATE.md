---
gsd_state_version: 1.0
milestone: v2.0
milestone_name: Full Product Experience
current_phase: Phase 13 — Tech Debt Cleanup
current_plan: Plan 2 of 2 complete (cover letter UI + view toggle)
status: phase-complete
stopped_at: Completed 13-02-PLAN.md (cover letters page, view toggle)
last_updated: "2026-04-08T17:45:26Z"
progress:
  total_phases: 11
  completed_phases: 9
  total_plans: 37
  completed_plans: 37
---

# Project State: ResumeForge

**Last updated:** 2026-04-08
**Current phase:** Phase 13 — Tech Debt Cleanup
**Current plan:** Plan 2 of 2 complete (cover letter UI + view toggle)
**Overall status:** Phase 13 complete. All 2 plans done.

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
| 11 | Experience Bank Dedup & AI Enhancement | Complete | 4/4 |
| 11.1 | Deep Analysis AI Pipeline Overhaul (INSERTED) | Complete | 4/4 |
| 12 | Resume Lineage Tree | Complete | 7/7 |
| 13 | Tech Debt Cleanup | Complete | 2/2 |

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

### Phase 10: Dashboard & Settings
- Plan 10-01: Schema migration, settings repository, all API routes (dashboard + settings + profile + API key), per-user Anthropic client
- Plan 10-02: Settings page UI (profile, API key, appearance, defaults sections)
- Plan 10-03: Dashboard page UI (bento grid, stats, pipeline bar, quick actions, recent activity, onboarding)

### Phase 11: Experience Bank Dedup & AI Enhancement
- Plan 11-01: Dedup detection — fuzzball fuzzy matching, detectDuplicates with category pre-grouping, scan/merge API routes, Zustand dedup store, sidebar amber badge
- Plan 11-02: Dedup review UI — side-by-side comparison panel, bullet-level merge controls, AI-assisted merge suggestions
- Plan 11-03: Deep Analysis multi-persona pipeline — recruiter/hiring manager/ATS/domain expert personas, Promise.allSettled, context prepended to tailor prompt
- Plan 11-04: Cover letter generation — table format (user's personal template), LaTeX compilation, editable preview, resume selector dialog, buildCoverLetterLatex shared client-side

## What Is Next

- Phase 11.1: Deep Analysis AI Pipeline Overhaul — COMPLETE (all 4 plans done)
  - Plan 01 DONE: Bug fixes (Keep Both, resume name) + quality constraints in all tailoring prompts
  - Plan 02 DONE: Persona prompt overhaul -- 4 domain-expert frameworks with structured JSON output types
  - Plan 03 DONE: Opus judge/arbitrator pipeline, gap report UI, confidence gating, editor orchestration
  - Plan 04 DONE: Cover letter quality overhaul -- structured editors, live preview, full Overleaf template
- Phase 12 COMPLETE: Resume Lineage Tree (7 plans, including 2 gap closure)
  - Plan 01 DONE: Lineage schema + repository (parentResumeId, coverLetters table, tree queries, buildTree)
  - Plan 02 DONE: Clone-on-tailor flow + API routes (clone/tree/children/cover-letter CRUD, parent breadcrumb)
  - Plan 03 DONE: Tree visualization page
  - Plan 04 DONE: Diff view and cherry-pick (side-by-side comparison, word-level highlighting, cherry-pick)
  - Plan 05 DONE: Cover letter post-tailoring flow (smart gap disclosure, kanban badge, auto-archive)
  - Plan 06 DONE: [GAP] Fix cover letter one-page overflow + child naming cascade
  - Plan 07 DONE: [GAP] Cherry-pick undo/revert capability (undo stack, Ctrl+Z, undo button)
- Phase 13 COMPLETE: Tech Debt Cleanup (2/2 plans done)
  - Plan 01 DONE: Auth guard middleware, orphaned route removal, Accordion fix, TODO stubs
  - Plan 02 DONE: Cover letters list page, sidebar nav, resumes grid/lineage view toggle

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
| fuzzball token_set_ratio for entry dedup | 2026-03-19 | Order-insensitive comparison handles "Acme Corp" vs "Acme Corporation" |
| Category pre-grouping in dedup | 2026-03-19 | Only compare job-to-job, project-to-project — avoids cross-type false positives |
| Ephemeral dedup Zustand store | 2026-03-19 | Scan results are transient, no persistence needed |
| buildCoverLetterLatex shared client-side | 2026-03-20 | Preview LaTeX rebuild without extra API call |
| Resume selector in cover letter dialog | 2026-03-20 | User picks which resume, not auto-selected |
| Promise.allSettled for multi-persona pipeline | 2026-03-20 | Partial results usable if one persona fails |
| Deep analysis context prepended to tailor message | 2026-03-20 | Context before JD content for better signal ordering |
| Keep Both bug: missing resolvePair call | 2026-03-20 | onClick fired but didn't update Zustand store; pair persisted in UI |
| base-ui SelectItem explicit label prop | 2026-03-20 | Ensures reliable value-to-label resolution for display text |
| Quality Constraints: 5 subsections in all prompts | 2026-03-20 | keyword dedup, char budget, meaning preservation, banned verb, placement |
| Discriminated union for persona review types | 2026-03-20 | PersonaReview = RecruiterReview | HiringManagerReview | DomainExpertReview | ATSReview; type-safe narrowing |
| Per-persona JSON schema in prompts | 2026-03-20 | Each prompt embeds its own schema matching TypeScript interface; no shared RESPONSE_FORMAT |
| Structured content as source of truth for cover letters | 2026-03-25 | CoverLetterResult stores typed structuredContent; LaTeX built on-demand for PDF download |
| HTML preview approximating LaTeX output | 2026-03-25 | Styled HTML (serif, centered header, table) since pdflatex cannot run in browser |
| lmodern replaces charter font | 2026-03-25 | BasicTeX lacks charter; lmodern universally available |
| Self-referential FK for resume lineage | 2026-03-31 | parentResumeId on resumes table; client-side tree assembly via buildTree() |
| Delete protection for parent resumes | 2026-03-31 | hasChildren check before allowing delete; only leaf nodes can be deleted |
| Existing JD repo/schema reused for lineage | 2026-03-31 | jobDescriptions table + jdRepository already existed; no duplication |
| Clone-then-navigate via sessionStorage handoff | 2026-03-31 | Parent editor clones, stores pendingTailoringChild, navigates to child; child picks up and starts tailoring |
| Fallback to in-place tailoring on clone failure | 2026-03-31 | Graceful degradation if clone API unavailable |
| Empty child auto-delete on clear | 2026-03-31 | clearTailoring deletes child if no suggestions were generated |
| Bullet matching: ID-first then text similarity | 2026-04-01 | Match by bullet ID when available, fall back to >30% text similarity threshold |
| Unified diff content in both panels | 2026-04-01 | Same grouped content rendered in both scroll containers for alignment |
| Proportional scroll sync | 2026-04-01 | scrollTop ratio between panels, not absolute pixel matching |
| Smart gap disclosure in CL prompts | 2026-04-02 | Only mention gaps that REMAIN in tailored resume; post-tailoring CL uses child not parent |
| Lazy auto-archive on findAll | 2026-04-02 | autoArchiveStale() called from findAll(); inner join with applications table for rejected 30+ days |
| preSelectedResumeId for CL dialog | 2026-04-02 | Reuse CoverLetterDialog across post-tailor prompt, toolbar, child card menu with pre-selection |
| Client-side delete protection | 2026-04-02 | Check tree node children before API call for immediate UI feedback |
| 3 rows max for CL table (was 4) | 2026-04-07 | 4 rows + header + intro + gap overflows at 12pt with 1-inch margins |
| Server-side root ancestor in clone API | 2026-04-07 | findRootAncestor() prevents suffix cascading on re-tailoring |
| Snapshot-before-mutation undo pattern | 2026-04-07 | Deep clone target doc before cherry-pick API write; max 10 entries to limit memory |
| Undo failure retry via stack push-back | 2026-04-07 | On undo API failure, push entry back to stack so user can retry |
| middleware.ts with explicit route-group matcher | 2026-04-08 | config.matcher targets (app) route patterns instead of broad negative lookahead |
| formatRelativeDate over date-fns | 2026-04-08 | date-fns not installed; use project's existing formatRelativeDate from utils |
| Indented list for lineage view toggle | 2026-04-08 | Lightweight depth-based margin list instead of full React Flow for embedded view |
| callbackURL param for auth redirect | 2026-04-08 | Aligned with better-auth conventions for post-login redirect |
| Controlled Accordion via useEffect sync | 2026-04-08 | sectionIds.join(',') as dependency key for efficient change detection |

## Roadmap Evolution

- Phase 07.1 inserted after Phase 7: Design Polish — Landing Page, Logo, Theme Quality (URGENT)
- Phase 07.2 inserted after Phase 07.1: AI-Assisted rawLatex Editing
- Phase 11.1 inserted after Phase 11: Deep Analysis AI Pipeline Overhaul (URGENT) — shallow persona prompts, no judge/arbitrator, keyword duplication, meaning changes, rules.txt not respected
- Phase 12 added: Resume Lineage Tree — non-destructive tailoring with parent/child resume graph, full tree visualization, auto-create child on tailor, diff view, cover letter from tailored child

## Accumulated Context

- Next.js 16 + React 19 + Tailwind v4 + shadcn/ui (base-ui, NOT Radix)
- SQLite + Drizzle ORM for persistence, Drizzle Kit for migrations
- Better Auth for authentication (email+password, Google OAuth, email verification via Resend)
- Zustand for client state (resume store, tailoring store, analysis store, editor tabs store, application store, dedup store)
- All UI components use semantic tokens for dark/light mode
- Use render prop pattern (NOT asChild) for base-ui components
- For navigation links styled as buttons, use <Link> with Tailwind classes (NOT <Button>)
- @dnd-kit for drag-and-drop (separate DndContext per route — editor vs kanban)
- CSS Grid for kanban columns (flexbox scroll containers don't constrain cross-axis height)
- fuzzball for fuzzy string matching (dedup detection, server-side only)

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
| 10-02 | ~8min | 3 | 9 |
| 10-03 | ~6min | 2 | 8 |
| 11-01 | 5min | 2 | 8 |
| 11-02 | ~8min | 2 | 7 |
| 11-03 | 12min | 2 | 12 |
| 11-04 | 7min | 2 | 9 |
| 11.1-01 | 7min | 2 | 6 |
| 11.1-02 | 6min | 2 | 4 |
| 11.1-04 | ~15min | 3 | 8 |
| 12-01 | 15min | 2 | 14 |
| 12-02 | 6min | 2 | 10 |
| 12-04 | 7min | 2 | 7 |
| 12-05 | 12min | 2 | 16 |
| 12-06 | 2min | 2 | 5 |
| 12-07 | 2min | 2 | 3 |
| 13-01 | 2min | 2 | 5 |
| 13-02 | 4min | 2 | 3 |

## Blockers

None currently.

## Session Continuity

- **Stopped at:** Completed 13-02-PLAN.md (cover letters page, sidebar nav, view toggle)
- **Resume with:** Next phase planning

## Future Ideas (captured during testing)

- Interview steps within application detail drawer — DONE (added in Phase 9 as custom timeline events)
- rawLatex sync overhaul — resume formatting, add/remove bullets/sections not working properly (needs future phase)
- Grounded quantification suggestions — instead of generic "add quantification", show a concrete rewrite of the actual bullet — DONE (shipped in Phase 11 deep analysis)
- Model tier switch in settings (cheap: Haiku+Sonnet vs premium: Sonnet+Opus) — per-user preference for AI cost control
- "Generate Cover Letter" option post-tailoring — DONE (shipped in Phase 11)
- Resume Lineage Tree (Phase 11.2, future insertion) — tailored versions as children of source resumes, tree/graph visualization under each base resume card, parent_resume_id FK, auto-create child on tailor (never modify original in place). Solves: destructive sequential tailoring, resume bloat, loss of original. — NOW Phase 12, planned
- Two-pass judge pipeline (compile-verify-trim) — Judge generates suggestions freely → apply all to resume copy → compile LaTeX → parse .log for Overfull \hbox warnings → fire targeted Sonnet trim calls for overflowing bullets with exact char budget + JD context + intensity. Preserves good suggestions instead of auto-demoting to "keep". Like a human editor: write best version, check fit, trim only what overflows.
- Deep Analysis without JD (plain resume quality check) — Run the multi-persona analysis pipeline against the resume alone, no job description. Evaluates general resume quality: bullet strength, quantification, clarity, structure, ATS-friendliness. Separate button from the JD-based deep analysis. Useful for improving a base resume before targeting specific jobs.

---
*State initialized: 2026-03-09*
*Milestone v2.0 roadmap: 2026-03-16*
*Last comprehensive update: 2026-03-20*

## Known Bugs (to fix in 11.1 or separate)

- ~~Cover letter LaTeX compilation fails — only generates body.tex content~~ FIXED in 11.1-04 (full Overleaf template with eso-pic, lmodern, fontawesome5)
- ~~Cover letter preview shows raw LaTeX~~ FIXED in 11.1-04 (structured editors with live HTML preview)
- ~~Keep Both button in dedup review panel doesn't work~~ FIXED in 11.1-01 (missing resolvePair call)
- ~~Resume dropdown in cover letter dialog shows raw ID instead of name~~ FIXED in 11.1-01 (label prop + placeholder)
