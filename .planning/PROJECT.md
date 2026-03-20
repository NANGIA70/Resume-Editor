# ResumeForge

## What This Is

A full-stack web application that helps job seekers manage multiple resumes, track job applications, and use AI to tailor resumes for specific job descriptions. Features a LaTeX-powered resume editor, experience bank, AI tailoring with 4 intensity levels, ATS analysis, and an application tracking kanban board.

## Core Value

Given a resume and a job description, produce a meaningfully better-targeted resume — not just keyword stuffing, but intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## Current Milestone: v2.0 Full Product Experience

**Goal:** Transform ResumeForge from a single-resume tool into a complete job application platform with authentication, multi-resume management, application tracking, and a premium redesigned UI.

**Progress:** 30/30 requirements complete (Phases 6-11 all shipped 2026-03-20). Phase 11.1 is an inserted quality overhaul, not a new requirement.

**Shipped in v2.0:**
- ✓ Landing page with marketing, before/after carousel, and CTA (Instrument Serif + DM Sans fonts, editorial aesthetic)
- ✓ User authentication (email + Google OAuth via Better Auth, email verification via Resend)
- ✓ Sidebar navigation with collapsible icon rail (Dashboard, Resumes, Applications, Experience Bank, Settings)
- ✓ Dark and light mode with system detection (next-themes, 3-state toggle)
- ✓ Resume Bank — multiple resumes as card grid, CRUD (create/rename/duplicate/delete), DOCX upload
- ✓ Resume tabs in editor for quick-switching between open resumes
- ✓ Editor DB integration — auto-save (2s debounce), dynamic /editor/[id] routes
- ✓ Application Tracker — 6-column kanban board with drag-and-drop, detail drawer, status timeline
- ✓ Per-column search and sort (9 sort options), interview round tracking in timeline
- ✓ Post-tailoring "Track this application?" prompt after PDF download
- ✓ Full color token migration (39 files) for dark/light mode consistency
- ✓ Resume+anvil logo, premium landing page design
- ✓ Dashboard — bento grid with stats cards, pipeline bar, quick actions, recent activity, onboarding
- ✓ Settings page — profile, API key (encrypted), appearance, default template/intensity
- ✓ Experience Bank dedup — fuzzball fuzzy matching, side-by-side merge UI, AI-assisted merge
- ✓ Deep Analysis mode — multi-persona review (recruiter, hiring manager, ATS, domain expert), toggle UI
- ✓ Cover letter generation — table format, LaTeX compilation, editable preview, resume selector

**In Progress:**
- [ ] Phase 11.1: Deep Analysis AI Pipeline Overhaul — fix shallow personas, add judge/arbitrator, eliminate keyword duplication, enforce rules.txt

## Requirements

### Validated (v1.0 — shipped)

- ✓ Upload and parse resume from PDF, LaTeX (.tex), and zip projects
- ✓ LaTeX-based resume editing (visual editor with live PDF preview)
- ✓ Three-option onboarding (upload .tex / upload .zip / start from templates)
- ✓ Paste/input target job description with keyword extraction
- ✓ Four intensity levels: keyword alignment, minor tweaks, balanced restructure, complete restart
- ✓ AI-powered resume analysis and rewriting using Claude API
- ✓ Inline annotations with accept/reject per suggestion
- ✓ Full experience bank with SQLite persistence, CRUD, and auto-seeding
- ✓ AI suggests content swaps from experience bank based on JD relevance
- ✓ Generate polished PDF output via LaTeX rendering (templates + raw LaTeX)
- ✓ ATS heuristic scoring with inline bullet/section indicators
- ✓ Section-by-section feedback with deduction-based scoring
- ✓ Explanation panels with full AI reasoning
- ✓ Real-time score updates with animated counters
- ✓ Comprehensive resume writing rules powering all AI prompts

### Shipped (v2.0 — Phases 6-11, all complete)

- ✓ Email + Google OAuth authentication with email verification
- ✓ Session persistence, route protection, defense-in-depth auth
- ✓ Landing page with value proposition, before/after examples, and CTA
- ✓ Sidebar navigation with collapsible icon rail
- ✓ Dark and light mode with system detection and theme toggle
- ✓ All 39 files migrated to semantic color tokens
- ✓ Resume card grid (Resume Bank) with CRUD operations
- ✓ DOCX upload and parsing via mammoth
- ✓ Editor tabs for multi-resume quick-switching
- ✓ Auto-save to database (2s debounce)
- ✓ Application kanban board with 6 columns and drag-and-drop
- ✓ Application detail drawer with timeline, notes, interview rounds
- ✓ Post-tailoring application tracking prompt
- ✓ Dashboard with stats cards, pipeline summary, quick actions, onboarding
- ✓ Settings page (profile, API key management, theme, defaults)
- ✓ Experience bank dedup + side-by-side merge UI with AI assistance
- ✓ Deep Analysis mode (multi-persona AI review: recruiter, HM, ATS, domain expert)
- ✓ Cover letter generation (table format, LaTeX compilation, editable preview)

### In Progress (Phase 11.1 — Quality Overhaul)

- [ ] Deep Analysis AI Pipeline Overhaul — fix shallow personas, add judge/arbitrator pass, eliminate keyword duplication, prevent meaning changes, enforce resume writing rules

### Out of Scope

- Chatbot interface for iterative refinement — future (priority 1)
- Raw LaTeX editor for power users — future (priority 2)
- LinkedIn profile import — future (priority 3)
- Multiple output variations side-by-side — future (priority 4)
- Payment/billing — defer until public launch (priority 5)
- Mobile-native app — web-first
- Overleaf direct integration — build our own LaTeX editor

## Context

- v1.0 complete: 5 phases, 28 plans, 15 requirements, 714+ tests
- v2.0 complete: 9 phases shipped (6, 7, 07.1, 07.2, 8, 9, 10, 11), 30/30 requirements done; Phase 11.1 quality overhaul in progress
- Target audience expanding from builder+friends to public users
- Premium/exclusive meets friendly SaaS design direction
- Instrument Serif (display) + DM Sans (body) font pairing
- Dark AND light mode with warm off-white (#f8f7f4) light base
- Accessibility: WCAG compliant (contrast, color usage, link purpose)
- User journey mapped in .planning/USER-JOURNEY.md
- All design skills available: frontend-design, ui-ux-pro-max, contrast-checker, web-design-guidelines

## Constraints

- **AI Provider**: Claude (Anthropic) API — Haiku for extraction, Sonnet for generation
- **Tech Stack**: Next.js 16 + React 19 + Tailwind v4 + shadcn/ui (base-ui, NOT Radix)
- **LaTeX**: Server-side compilation via pdflatex (BasicTeX)
- **Database**: SQLite + Drizzle ORM with Drizzle Kit migrations
- **Auth**: Better Auth (email+password, Google OAuth, email verification via Resend)
- **State**: Zustand stores (resume, tailoring, analysis, editor tabs, application)
- **Design**: Must use installed design skills for quality and accessibility
- **Components**: Use render prop pattern (NOT asChild) for base-ui components

## Key Decisions

| Decision | Rationale | Status |
|----------|-----------|--------|
| Claude API over OpenAI | Strong at structured writing tasks | ✓ Shipped |
| Next.js + React | Full-stack, SSR, large ecosystem | ✓ Shipped |
| Build own LaTeX editor vs Overleaf | More control, no dependency | ✓ Shipped |
| Four intensity levels | Fine-grained control | ✓ Shipped |
| Experience bank as core feature | Differentiator — AI knows full inventory | ✓ Shipped |
| LaTeX-first approach (rawLatex) | Users keep formatting | ✓ Shipped |
| SQLite + Drizzle ORM | Simple, queryable, no external DB | ✓ Shipped |
| Deduction-based scoring | More accurate than additive | ✓ Shipped |
| Better Auth over Auth.js | Native Drizzle+SQLite, Auth.js team joined | ✓ Shipped |
| Premium design dark+light mode | Competitive differentiator | ✓ Shipped |
| Instrument Serif + DM Sans fonts | Distinctive, avoids generic AI aesthetics | ✓ Shipped |
| Email + Google OAuth | Covers most users | ✓ Shipped |
| Kanban for application tracking | Visual, intuitive, 6 fixed columns | ✓ Shipped |
| Resume tabs in editor | Quick-switching without leaving context | ✓ Shipped |
| CSS Grid for kanban columns | Flex scroll doesn't constrain cross-axis height | ✓ Shipped |
| Deep Analysis mode (multi-persona AI) | Premium toggle before tailoring intensity | ✓ Shipped |
| Cover letter generation (table format) | Leverage experience bank + JD | ✓ Shipped |

---
*Last updated: 2026-03-20 after Phase 11 complete — all v2 requirements shipped; Phase 11.1 quality overhaul in progress*
