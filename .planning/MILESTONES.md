# Milestones: ResumeForge

## v1.0 — Core Resume Tailoring (Complete)

**Shipped:** 2026-03-16
**Phases:** 1–5 (28 plans)
**Requirements:** 15/15 complete
**Tests:** 714+

### What Shipped

- Document model + LaTeX pipeline with 3 ATS-friendly templates
- Visual editor with live PDF preview, drag-and-drop, undo/redo
- PDF/LaTeX/zip upload with Claude-powered parsing
- Experience bank with SQLite persistence, CRUD, auto-seeding from parsed resume
- AI tailoring with 4 intensity levels (keyword → restart), experience bank integration
- JD input with keyword extraction, pre-filter, match scoring
- Inline diff annotations with accept/reject per suggestion
- ATS heuristic scoring (16 checks, 3 severity levels)
- Section-by-section feedback with deduction-based scoring
- Explanation panels with full AI reasoning
- Real-time animated score updates

### Key Decisions

- Claude API (Haiku for JD analysis, Sonnet for tailoring/parsing)
- Next.js + React + Tailwind + shadcn/ui
- SQLite + Drizzle ORM
- LaTeX-first approach (rawLatex preserved)
- Deduction-based scoring over additive
- Client-side ATS scoring for instant feedback

---

## v2.0 — Full Product Experience (Complete)

**Started:** 2026-03-16
**Shipped:** 2026-03-20
**Phases:** 6–11 + 2 inserted (07.1, 07.2) = 9 phases total
**Requirements:** 30/30 complete
**Plans:** 28 shipped across all phases

### What Has Shipped

**Phase 6: Auth & Database Foundation** (4 plans, 2026-03-18)
- Better Auth with email+password + Google OAuth + Resend email verification
- Drizzle Kit migrations replacing raw SQL
- userId-scoped repositories, requireAuth on all API routes
- AES-256-GCM encrypted API key storage
- Auth UI with Login/Sign Up tabs, premium design

**Phase 7: UI Shell & Theme System** (3 plans, 2026-03-18)
- next-themes with ThemeProvider, 3-state ThemeToggle (light/dark/system)
- Route groups: (app) for authenticated, (auth) for login/signup
- Sidebar navigation with collapsible icon rail (shadcn Sidebar)
- Landing page with hero, feature cards, CTA
- Color token migration: 39 files from hardcoded colors to semantic tokens

**Phase 07.1: Design Polish** (3 plans, 2026-03-19)
- Resume+anvil SVG logo with sparks, shared component
- Landing page redesign: Instrument Serif + DM Sans, editorial aesthetic, staggered animations, before/after resume carousel with 3 role examples
- Editor sidebar fix: flex-based sizing within SidebarInset

**Phase 07.2: AI-Assisted rawLatex Editing** (1 plan, 2026-03-19)
- Claude Sonnet-powered LaTeX patching (replaces fragile regex)
- useLatexSync hook for auto-detecting structural changes
- Simplified compile route (no AI calls for fast compilation)

**Phase 8: Resume Management** (4 plans, 2026-03-19)
- Resumes table with userId-scoped CRUD, 6 API route handlers
- DOCX extraction via mammoth
- Resume card grid with ATS score badges, three-dot CRUD menu, New Resume dialog
- Dynamic /editor/[id] with 2s debounced auto-save to database
- Editor tabs: Zustand store, browser-style tab bar, Cmd+Click multi-tab

**Phase 9: Application Tracker** (3 plans, 2026-03-19)
- Applications + applicationEvents tables with status transitions
- 6-column CSS Grid kanban board with @dnd-kit drag-and-drop
- Mobile tab bar (one column at a time on small screens)
- Detail drawer (Sheet) with editable fields, status dropdown, notes, timeline
- Interview round tracking as custom timeline events
- Per-column search (company/role) and sort (9 options)
- Post-tailoring "Track this application?" prompt
- Sidebar collapse/expand toggle on all pages

**Phase 10: Dashboard & Settings** (3 plans, 2026-03-20)
- Settings repository with userId-scoped CRUD, per-user Anthropic client
- Settings page: profile name/email, API key (AES-256 encrypted, masked), appearance, default template/intensity
- Dashboard: bento grid layout, stats cards (resumes, applications, match score), pipeline bar, quick actions, recent activity, onboarding card

**Phase 11: Experience Bank Dedup & AI Enhancement** (4 plans, 2026-03-20)
- Dedup detection: fuzzball token_set_ratio, category pre-grouping (job-to-job, project-to-project), scan/merge API routes, Zustand dedup store, sidebar amber badge
- Dedup review UI: side-by-side comparison panel, bullet-level merge controls, AI-assisted merge suggestions
- Deep Analysis pipeline: multi-persona review (recruiter, hiring manager, ATS, domain expert), Promise.allSettled for partial results, context prepended to tailor message
- Cover letter generation: table format (user's personal template), LaTeX compilation, editable preview, resume selector dialog, buildCoverLetterLatex shared client-side

### In Progress (Phase 11.1 — Quality Overhaul)

**Phase 11.1: Deep Analysis AI Pipeline Overhaul (INSERTED)** — Context gathered 2026-03-20, ready to plan
- Problems identified: shallow persona prompts, no judge/arbitrator pass, keyword duplication across personas, meaning changes not caught, rules.txt not enforced
- Run `/gsd:plan-phase 11.1` to generate implementation plans

### Key Decisions (v2.0)

- Better Auth over Auth.js (native Drizzle+SQLite support)
- Instrument Serif + DM Sans font pairing (avoiding generic AI aesthetics)
- Warm off-white light mode base (#f8f7f4) for premium feel
- CSS Grid for kanban columns (flexbox scroll doesn't constrain cross-axis)
- Context-dependent initial status (Saved from kanban, Applied from post-tailoring)
- Interview rounds as custom event types in timeline
- 9-option sort dropdown over cycling button
- Per-user Anthropic client instances (non-cached, prevents key leakage between users)
- fuzzball token_set_ratio for dedup (order-insensitive, handles abbreviations)
- Promise.allSettled for multi-persona pipeline (partial results usable if one persona fails)
- buildCoverLetterLatex shared client-side (preview rebuild without extra API call)

---
*Archive created: 2026-03-16*
*v2.0 complete: 2026-03-20*
*Phase 11.1 inserted: 2026-03-20*
