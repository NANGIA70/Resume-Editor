# Roadmap: ResumeForge

**Created:** 2026-03-09
**Granularity:** Standard
**Core Value:** Given a resume and a job description, produce a meaningfully better-targeted resume through intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## Milestones

- :white_check_mark: **v1.0 Core Resume Tailoring** - Phases 1-5 (shipped 2026-03-16)
- :white_check_mark: **v2.0 Full Product Experience** - Phases 6-11 (shipped 2026-03-20)

## Phases

<details>
<summary>v1.0 Core Resume Tailoring (Phases 1-5) - SHIPPED 2026-03-16</summary>

- [x] **Phase 1: Document Model & LaTeX Pipeline** - Foundation data model and PDF generation
- [x] **Phase 2: Visual Editor** - Form-based editing with live PDF preview
- [x] **Phase 3: PDF Ingestion & Experience Bank** - Upload parsing and professional inventory
- [x] **Phase 4: AI Tailoring** - 4-intensity AI rewriting with experience bank integration
- [x] **Phase 5: Analysis & Feedback** - ATS scoring, section feedback, explanation panels

**Stats:** 5 phases, 28 plans, 15 requirements, 714+ tests

**v2.0 Stats:** 6 phases + 3 inserted (07.1, 07.2, 11.1), 28+ plans, 30 requirements (all complete), 800+ tests

</details>

### v2.0 Full Product Experience (Phases 6-11)

**Milestone Goal:** Transform ResumeForge from a single-resume tool into a complete job application platform with authentication, multi-resume management, application tracking, and a premium redesigned UI.

- [x] **Phase 6: Auth & Database Foundation** - User accounts, session management, userId-scoped data access, schema migration
- [x] **Phase 7: UI Shell & Theme System** - Landing page, sidebar navigation, dark/light mode, color token migration
- [x] **Phase 8: Resume Management** - Multi-resume card grid, CRUD, editor migration, DOCX upload, resume tabs
- [x] **Phase 9: Application Tracker** - Kanban board with 6 columns, drag-and-drop, application CRUD
- [x] **Phase 10: Dashboard & Settings** - Stats cards, pipeline summary, quick actions, profile/API key/theme/defaults settings
- [x] **Phase 11: Experience Bank Dedup & AI Enhancement** - Fuzzy dedup with merge UI, deep analysis mode, cover letter generation
- [x] **Phase 11.1: Deep Analysis AI Pipeline Overhaul (INSERTED)** - Fix shallow personas, add judge/arbitrator, eliminate keyword duplication, enforce rules.txt

## Phase Details

### Phase 6: Auth & Database Foundation
**Goal**: Users can securely create accounts and log in, and all existing data becomes user-scoped with a migration-safe database schema
**Depends on**: Phase 5 (v1 complete)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05
**Success Criteria** (what must be TRUE):
  1. User can create an account with email and password, then log in and see their data
  2. User can sign in with Google OAuth and land on the authenticated app
  3. User session persists across browser refresh without requiring re-login
  4. Unauthenticated visitors are redirected to login when accessing any protected route
  5. User can log out and cannot access protected routes until logging in again
**Plans:** 4 plans
Plans:
- [x] 06-01-PLAN.md — Schema, migrations, encryption module, Zustand persist versioning
- [x] 06-02-PLAN.md — Better Auth server config, client hooks, route handler, proxy, email template
- [x] 06-03-PLAN.md — API route auth-wrapping, repository userId scoping, backfill
- [x] 06-04-PLAN.md — Auth UI (login/signup page, verify page, checkpoint)

### Phase 7: UI Shell & Theme System
**Goal**: The application has a polished public-facing landing page and all authenticated pages share a consistent sidebar layout with full dark/light mode support
**Depends on**: Phase 6 (auth determines public vs. authenticated route groups)
**Requirements**: SHELL-01, SHELL-02, SHELL-03, SHELL-04
**Success Criteria** (what must be TRUE):
  1. Unauthenticated visitor sees a landing page with value proposition, before/after example, and a clear sign-up CTA
  2. Authenticated user sees a sidebar with navigation to Dashboard, Resumes, Applications, Experience Bank, and Settings
  3. User can toggle between dark and light mode, and the choice persists across sessions
  4. All existing v1 components and all new v2 pages render correctly in both dark and light mode (no hardcoded colors breaking contrast)
**Plans:** 3 plans
Plans:
- [x] 07-01-PLAN.md — Theme infrastructure, route restructuring into (app)/(auth) groups
- [x] 07-02-PLAN.md — Landing page, sidebar navigation, empty-state pages
- [x] 07-03-PLAN.md — Color token migration across 39 component files

### Phase 07.1: Design Polish — Landing Page, Logo, Theme Quality (INSERTED)

**Goal:** Elevate the landing page, logo, and editor to premium design quality with distinctive typography, bold aesthetics, atmospheric depth, and polished light/dark mode across all pages
**Requirements**: POLISH-LOGO, POLISH-LANDING, POLISH-EDITOR, POLISH-SIDEBAR
**Depends on:** Phase 7
**Plans:** 3/3 plans complete

Plans:
- [x] 07.1-01-PLAN.md — Shared LogoMark component (resume+anvil SVG, used in sidebar and landing page)
- [x] 07.1-02-PLAN.md — Landing page redesign with distinctive typography, bold aesthetic, staggered animations
- [x] 07.1-03-PLAN.md — Editor sidebar resize conflict fix and dark mode verification

### Phase 07.2: AI-Assisted rawLatex Editing (INSERTED)

**Goal:** [Urgent work - to be planned]
**Requirements**: TBD
**Depends on:** Phase 7.1
**Plans:** 1/1 plans complete

Plans:
- [x] TBD (run /gsd:plan-phase 07.2 to break down) (completed 2026-03-19)

### Phase 8: Resume Management
**Goal**: Users can manage multiple base resumes as a card collection, upload DOCX files, and switch between open resumes via tabs in the editor
**Depends on**: Phase 6 (userId-scoped resume storage), Phase 7 (sidebar navigation, theme system for new components)
**Requirements**: RESM-01, RESM-02, RESM-03, RESM-04, INPT-04
**Success Criteria** (what must be TRUE):
  1. User can view all their resumes as a card grid showing name, last modified date, and ATS score badge
  2. User can create a new resume by uploading a PDF, uploading a DOCX, uploading a LaTeX file, or starting from a template
  3. User can duplicate, rename, and delete a resume from the card grid without leaving the page
  4. User can open multiple resumes and switch between them via tabs in the editor without losing unsaved changes
  5. Editor loads a specific resume by URL and auto-saves changes to the database (not localStorage)
**Plans:** 4/4 plans complete
Plans:
- [x] 08-01-PLAN.md — DB schema, repository, API routes, DOCX extraction
- [x] 08-02-PLAN.md — Resume card grid page, new resume dialog, CRUD actions
- [x] 08-03-PLAN.md — Editor migration to /editor/[id], auto-save, store changes
- [x] 08-04-PLAN.md — Editor tabs (tab bar, tab store, wiring)

### Phase 9: Application Tracker
**Goal**: Users can track job applications through a visual kanban board from initial save through final outcome
**Depends on**: Phase 8 (applications link to resumes), Phase 6 (applications link to JDs already in DB from v1)
**Requirements**: APPL-01, APPL-02, APPL-03, APPL-04
**Success Criteria** (what must be TRUE):
  1. User can create an application by linking a resume and a job description, with the application appearing in the Saved column
  2. User can view all applications as a kanban board with 6 columns: Saved, Applied, Phone Screen, Onsite, Offer, Rejected
  3. User can drag an application card between columns and the status change persists after page refresh
  4. Each application card displays company name, role title, match score badge, and last activity timestamp
**Plans:** 3/3 plans complete
Plans:
- [x] 09-01-PLAN.md — DB schema, repository, API routes, Zustand store (backend foundation)
- [x] 09-02-PLAN.md — Kanban board UI with DnD columns, cards, drag feedback, mobile tabs
- [x] 09-03-PLAN.md — CRUD dialogs, detail drawer, timeline, post-tailoring prompt

### Phase 10: Dashboard & Settings
**Goal**: Users have a central hub showing their job search progress at a glance and can configure all personal preferences
**Depends on**: Phase 8 (resume data for stats), Phase 9 (application data for pipeline)
**Requirements**: DASH-01, DASH-02, DASH-03, SETT-01, SETT-02, SETT-03, SETT-04
**Success Criteria** (what must be TRUE):
  1. Dashboard displays stats cards for total resumes, active applications, and average match score with real data
  2. Dashboard shows application pipeline summary with counts per stage matching the kanban board
  3. User can click quick action buttons on the dashboard to create a new resume or new application
  4. User can view and edit their profile name and email on the settings page
  5. User can manage their Claude API key with encrypted server-side storage and masked display in the UI
**Plans:** 3/3 plans executed
Plans:
- [x] 10-01-PLAN.md — Schema migration, settings repository, all API routes (dashboard + settings + profile + API key), per-user Anthropic client
- [x] 10-02-PLAN.md — Settings page UI (profile, API key, appearance, defaults sections)
- [x] 10-03-PLAN.md — Dashboard page UI (bento grid, stats, pipeline bar, quick actions, recent activity, onboarding)

### Phase 11: Experience Bank Dedup & AI Enhancement
**Goal**: The experience bank intelligently detects and merges duplicate entries, and users can access advanced AI features including multi-persona deep analysis and cover letter generation
**Depends on**: Phase 8 (multiple parsed resumes populate the experience bank with potential duplicates), Phase 10 (settings for API key management)
**Requirements**: EXPB-01, EXPB-02, AITL-01, AITL-02, AITL-03
**Success Criteria** (what must be TRUE):
  1. System surfaces near-duplicate experience entries when a user has parsed multiple resumes, with a count badge in the experience bank navigation
  2. User can review duplicate pairs in a side-by-side comparison and merge them into a single canonical entry
  3. User can toggle "Deep Analysis" mode before tailoring, which runs multi-persona review (recruiter, hiring manager, ATS, domain expert) and produces richer suggestions
  4. User can generate a cover letter from their resume, experience bank, and target JD, formatted in their personal table template
**Plans:** 4/4 plans executed
Plans:
- [x] 11-01-PLAN.md — Dedup detection backend (fuzzball), merge API, dedup store, sidebar badge
- [x] 11-02-PLAN.md — Dedup merge UI (side-by-side comparison, bullet-level controls, AI merge)
- [x] 11-03-PLAN.md — Deep Analysis multi-persona pipeline, toggle UI, progress stepper, insights panel
- [x] 11-04-PLAN.md — Cover letter generation (table + prose formats), LaTeX compilation, editable preview

## Progress

**Execution Order:** Phases execute in numeric order: 6 -> 7 -> 8 -> 9 -> 10 -> 11

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Document Model & LaTeX Pipeline | v1.0 | 4/4 | Complete | 2026-03-09 |
| 2. Visual Editor | v1.0 | 5/5 | Complete | 2026-03-09 |
| 3. PDF Ingestion & Experience Bank | v1.0 | 6/6 | Complete | 2026-03-11 |
| 4. AI Tailoring | v1.0 | 7/7 | Complete | 2026-03-12 |
| 5. Analysis & Feedback | v1.0 | 6/6 | Complete | 2026-03-16 |
| 6. Auth & Database Foundation | v2.0 | 4/4 | Complete | 2026-03-18 |
| 7. UI Shell & Theme System | v2.0 | 3/3 | Complete | 2026-03-18 |
| 07.1 Design Polish | v2.0 | 3/3 | Complete | 2026-03-19 |
| 07.2 AI-Assisted rawLatex Editing | v2.0 | 1/1 | Complete | 2026-03-19 |
| 8. Resume Management | v2.0 | 4/4 | Complete | 2026-03-19 |
| 9. Application Tracker | v2.0 | 3/3 | Complete | 2026-03-19 |
| 10. Dashboard & Settings | v2.0 | 3/3 | Complete | 2026-03-19 |
| 11. Experience Bank Dedup & AI Enhancement | v2.0 | 4/4 | Complete | 2026-03-20 |
| 11.1 Deep Analysis AI Pipeline Overhaul | v2.0 | 4/4 | Complete | 2026-03-25 |
| 12. Resume Lineage Tree | | 7/7 | Complete | 2026-04-07 |
| 13. Tech Debt Cleanup | | 1/2 | In Progress | |

## Dependency Graph

```
v1.0 (Phases 1-5) [Complete]
    |
    v
Phase 6: Auth & Database Foundation
    |
    v
Phase 7: UI Shell & Theme System
    |
    v
Phase 07.1: Design Polish (INSERTED)
    |
    v
Phase 8: Resume Management -------+
    |                              |
    v                              v
Phase 9: Application Tracker      |
    |                              |
    +------------------------------+
    |
    v
Phase 10: Dashboard & Settings
    |
    v
Phase 11: Experience Bank Dedup & AI Enhancement [Complete]
    |
    v
Phase 11.1: Deep Analysis AI Pipeline Overhaul (INSERTED) [Complete]
    |
    v
Phase 12: Resume Lineage Tree [Complete]
    |
    v
Phase 13: Tech Debt Cleanup [Complete]
    |
    v
  [v2.x Release]
```

## Requirement Traceability Matrix

### v1 (Complete)

| Requirement | Description | Phase |
|-------------|-------------|-------|
| EDIT-02 | LaTeX PDF generation | 1 |
| EDIT-03 | ATS-friendly templates | 1 |
| EDIT-01 | Visual editor | 2 |
| INPT-01 | PDF upload and parsing | 3 |
| INPT-03 | Experience bank | 3 |
| INPT-02 | JD text input | 4 |
| TAIL-01 | AI rewriting via Claude API | 4 |
| TAIL-02 | Match score | 4 |
| TAIL-03 | Four intensity levels | 4 |
| TAIL-04 | Content swap suggestions | 4 |
| TAIL-05 | Inline annotations accept/reject | 4 |
| ANLZ-01 | ATS compatibility checks | 5 |
| ANLZ-02 | Section-by-section feedback | 5 |
| ANLZ-03 | Explanation annotations | 5 |
| ANLZ-04 | Real-time ATS score updates | 5 |

**v1 Coverage: 15/15 (100%)**

### v2 (Complete)

| Requirement | Description | Phase |
|-------------|-------------|-------|
| AUTH-01 | Sign up with email/password | 6 |
| AUTH-02 | Sign in with Google OAuth | 6 |
| AUTH-03 | Session persistence across refresh | 6 |
| AUTH-04 | Redirect unauthenticated to login | 6 |
| AUTH-05 | Log out | 6 |
| SHELL-01 | Landing page with CTA | 7 |
| SHELL-02 | Sidebar navigation | 7 |
| SHELL-03 | Dark/light mode with system detection | 7 |
| SHELL-04 | Theme toggle in navigation | 7 |
| POLISH-LOGO | Distinctive resume+anvil logo | 07.1 |
| POLISH-LANDING | Premium landing page redesign | 07.1 |
| POLISH-EDITOR | Editor dark mode and layout quality | 07.1 |
| POLISH-SIDEBAR | Sidebar resize conflict with editor | 07.1 |
| RESM-01 | Resume card grid (Resume Bank) | 8 |
| RESM-02 | Create new resume (upload or template) | 8 |
| RESM-03 | Duplicate, edit, delete resume | 8 |
| RESM-04 | Resume tabs in editor | 8 |
| INPT-04 | DOCX upload and parsing | 8 |
| APPL-01 | Create application linked to resume + JD | 9 |
| APPL-02 | Kanban board view | 9 |
| APPL-03 | Drag between kanban columns | 9 |
| APPL-04 | Application card display | 9 |
| DASH-01 | Dashboard stats cards | 10 |
| DASH-02 | Application pipeline summary | 10 |
| DASH-03 | Dashboard quick actions | 10 |
| SETT-01 | Profile management | 10 |
| SETT-02 | API key management (encrypted) | 10 |
| SETT-03 | Theme preference persistence | 10 |
| SETT-04 | Default template and intensity | 10 |
| EXPB-01 | Detect near-duplicate entries | 11 |
| EXPB-02 | Review and merge duplicates | 11 |
| AITL-01 | Toggle Deep Analysis mode | 11 |
| AITL-02 | Multi-persona deep analysis review | 11 |
| AITL-03 | Cover letter generation | 11 |

**v2 Coverage: 34/34 (100%)**

### Phase 12: Resume Lineage Tree

| Requirement | Description | Plan |
|-------------|-------------|------|
| LINEAGE-SCHEMA | Schema migration (parentResumeId, sourceJdId, archivedAt, cover_letters table) | 12-01 |
| LINEAGE-TREE-REPO | Tree query repository methods (findChildren, findRootAncestor, cloneForTailoring) | 12-01 |
| LINEAGE-CLONE | Clone-on-tailor with auto-naming and cancel cleanup | 12-02 |
| LINEAGE-EDITOR-CONTEXT | Parent breadcrumb in editor for child resumes | 12-02 |
| LINEAGE-TREE-VIZ | Full interactive tree visualization page with React Flow | 12-03 |
| LINEAGE-CARD-GRID | Grouped card layout with expandable children on /resumes | 12-03 |
| LINEAGE-DIFF | Side-by-side diff with word-level highlighting and cherry-pick | 12-04 |
| LINEAGE-COVER-LETTER | Post-tailoring cover letter with smart gap disclosure | 12-05 |
| LINEAGE-TRACKER-LINK | Resume badge on kanban card and detail drawer | 12-05 |
| LINEAGE-ARCHIVE | Auto-archive stale children and delete protection | 12-05 |
| LINEAGE-JD-ENTITY | Standalone job description table and repository | 12-01 |
| LINEAGE-JD-LINK | Link applications to JDs, save JD on tailor, show in drawer | 12-05 |

**Phase 12 Coverage: 12/12 (100%)**

### Phase 12: Resume Lineage Tree

**Goal:** Non-destructive tailoring via parent/child resume graph. Full interactive tree visualization, auto-create child on tailor, diff view between any two nodes, cover letter generation from tailored child resume.
**Requirements**: LINEAGE-SCHEMA, LINEAGE-TREE-REPO, LINEAGE-CLONE, LINEAGE-EDITOR-CONTEXT, LINEAGE-TREE-VIZ, LINEAGE-CARD-GRID, LINEAGE-DIFF, LINEAGE-COVER-LETTER, LINEAGE-TRACKER-LINK, LINEAGE-ARCHIVE, LINEAGE-JD-ENTITY, LINEAGE-JD-LINK
**Depends on:** Phase 11.1
**Success Criteria** (what must be TRUE):
  1. Tailoring creates a child resume clone instead of modifying the original (non-destructive)
  2. User can view full resume lineage as a left-to-right tree on /lineage page
  3. Resume card grid groups tailored children under parent cards with expandable sections
  4. User can compare any two resumes side-by-side with bullet-level diff and cherry-pick
  5. Cover letter generation uses the tailored child resume with smart gap disclosure
  6. Kanban cards show which resume was used, with click-to-open
  7. Stale children auto-archive after 30 days of Rejected/Withdrawn status
**Plans:** 7 plans (5 complete + 2 gap closure)

Plans:
- [x] 12-01-PLAN.md — Schema migration (lineage columns + cover_letters table), repository extensions, shared types
- [x] 12-02-PLAN.md — Clone-on-tailor flow, API routes (clone/tree/children/cover-letters), editor parent breadcrumb
- [x] 12-03-PLAN.md — Lineage tree page (React Flow + dagre), grouped card grid, sidebar nav
- [x] 12-04-PLAN.md — Side-by-side diff/compare view with cherry-pick
- [x] 12-05-PLAN.md — Post-tailor cover letter prompt, kanban resume badge, auto-archive, delete protection
- [x] 12-06-PLAN.md — [GAP] Fix cover letter one-page overflow + child naming cascade
- [x] 12-07-PLAN.md — [GAP] Cherry-pick undo/revert capability

### Phase 13: Tech Debt Cleanup

**Goal:** Close all tech debt from v2.0 milestone audit: client-side auth guard, cover letter persistence UI, orphaned API routes, grid/lineage view toggle, Accordion warning fix, and remove dead code.
**Requirements**: DEBT-AUTH-GUARD, DEBT-CL-PERSIST, DEBT-ORPHAN-ROUTES, DEBT-VIEW-TOGGLE, DEBT-UI-POLISH
**Depends on:** Phase 12
**Success Criteria** (what must be TRUE):
  1. Unauthenticated users are redirected to /auth before seeing any protected page
  2. Cover letters are viewable and manageable from a dedicated page
  3. No orphaned API routes exist
  4. Resumes page has grid/lineage view toggle
  5. No Accordion console warnings in editor
**Plans:** 2 plans

Plans:
- [x] 13-01-PLAN.md — Auth guard middleware, orphaned route cleanup, Accordion fix, TODO stubs
- [x] 13-02-PLAN.md — Cover letters list page, sidebar nav update, resumes view toggle

### Phase 13: Tech Debt Cleanup — Requirement Traceability

| Requirement | Description | Plan |
|-------------|-------------|------|
| DEBT-AUTH-GUARD | Client-side auth guard middleware for (app) routes | 13-01 |
| DEBT-ORPHAN-ROUTES | Remove orphaned /api/resumes/tree and /api/resumes/[id]/children | 13-01 |
| DEBT-UI-POLISH | Fix Accordion warning, add TODO stubs for future AI features | 13-01 |
| DEBT-CL-PERSIST | Cover letter CRUD persistence UI (wire existing API routes) | 13-02 |
| DEBT-VIEW-TOGGLE | Grid/lineage view toggle on /resumes page | 13-02 |

**Phase 13 Coverage: 5/5 (100%)**

---
*Roadmap created: 2026-03-09*
*v2.0 roadmap added: 2026-03-16*
*Phase 07.1 planned: 2026-03-18*
*Phase 08 planned: 2026-03-18*
*Phase 09 planned: 2026-03-19*
*Phase 10 planned: 2026-03-19*
*Phase 11 planned: 2026-03-19*
*Phase 11 complete: 2026-03-20*
*Phase 11.1 inserted: 2026-03-20*
*Phase 11.1 planned: 2026-03-20*
*Phase 12 planned: 2026-03-25*
*Phase 12 gap closure: 2026-04-07*
*Phase 13 planned: 2026-04-08*
*Derived from: REQUIREMENTS.md, research/SUMMARY.md*

### Phase 11.1: Deep Analysis AI Pipeline Overhaul (INSERTED)

**Goal:** Overhaul the deep analysis AI pipeline to produce substantively better tailoring — fix shallow persona prompts, add a judge/arbitrator pass, eliminate keyword duplication, prevent meaning changes, and enforce resume writing rules throughout. Also fix cover letter compilation and editor quality, and fix Keep Both / resume name bugs.
**Requirements**: BUGFIX-KEEPBOTH, BUGFIX-RESUME-NAME, STD-TAILORING-CONSTRAINTS, PERSONA-RECRUITER, PERSONA-HM, PERSONA-DOMAIN, PERSONA-ATS, JUDGE-PIPELINE, GAP-REPORT, CONFIDENCE-GATING, VOICE-PRESERVATION, PIPELINE-ARCHITECTURE, COVERLETTER-LATEX, COVERLETTER-STRUCTURED-EDITOR, COVERLETTER-PREVIEW
**Depends on:** Phase 11
**Success Criteria** (what must be TRUE):
  1. Deep Analysis toggle ON replaces standard tailoring -- Opus judge generates final per-bullet suggestions directly
  2. Interactive gap report shown after personas, user controls which gaps to address
  3. Suggestions have confidence badges (high/medium/low) and per-suggestion reasoning traces
  4. Standard tailoring (toggle OFF) enforces no-duplicate-keyword, character budget, meaning preservation constraints
  5. Cover letter compilation uses full Overleaf template with structured editors and live preview
  6. Keep Both button in dedup works, resume dropdown shows names not IDs
**Plans:** 4 plans

Plans:
- [x] 11.1-01-PLAN.md — Bug fixes (Keep Both, resume name) + standard tailoring prompt constraints
- [x] 11.1-02-PLAN.md — Persona prompt overhaul (Recruiter decision tree, HM impact scoring, Domain Expert role rubrics, ATS keyword mapping)
- [x] 11.1-03-PLAN.md — Opus judge pipeline, interactive gap report, confidence gating, voice preservation, editor orchestration
- [x] 11.1-04-PLAN.md — Cover letter quality overhaul (full Overleaf template, structured editors, live preview)
