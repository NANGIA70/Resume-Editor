# ResumeForge

## What This Is

A full-stack web application that helps job seekers manage multiple resumes, track job applications, and use AI to tailor resumes for specific job descriptions. Features a LaTeX-powered resume editor, experience bank, AI tailoring with 4 intensity levels, ATS analysis, and an application tracking kanban board.

## Core Value

Given a resume and a job description, produce a meaningfully better-targeted resume — not just keyword stuffing, but intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## Current Milestone: v2.0 Full Product Experience

**Goal:** Transform ResumeForge from a single-resume tool into a complete job application platform with authentication, multi-resume management, application tracking, and a premium redesigned UI.

**Target features:**
- Landing page with marketing and CTA
- Email + Google OAuth authentication
- Dashboard with activity feed, stats, and application pipeline
- Resume Bank (multiple base resumes)
- Application Tracker (kanban board: Saved → Applied → Interview → Offer/Rejected)
- Resume tabs in editor for quick-switching
- Full frontend redesign (premium, dark+light mode, WCAG accessible)
- Settings page (profile, API key, theme, defaults)
- Experience bank dedup + bullet merging across versions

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

### Active (v2.0)

- [ ] Landing page with value proposition and CTA
- [ ] User authentication (email + Google OAuth)
- [ ] Dashboard with activity feed, stats, and application pipeline
- [ ] Resume Bank (multiple base resumes as cards)
- [ ] Application Tracker (kanban board with drag-and-drop)
- [ ] Resume tabs in editor for quick-switching
- [ ] Full frontend design overhaul (premium, dark+light mode)
- [ ] Settings page (profile, API key, theme, defaults)
- [ ] Experience bank dedup + bullet merging across versions
- [ ] Dark mode across all screens

### Out of Scope

- Chatbot interface for iterative refinement — future
- Multiple output suggestions/variations side-by-side — future
- Payment/billing — defer until public launch
- Mobile-native app — web-first
- Overleaf direct integration — build our own LaTeX editor instead
- Word/DOCX file upload — future
- Multi-agent persona-based tailoring — future architecture

## Context

- v1.0 complete: 5 phases, 28 plans, 15 requirements, 714+ tests
- Target audience expanding from builder+friends to public users (hence auth)
- Premium/exclusive meets friendly SaaS design direction
- Dark AND light mode required
- Accessibility: WCAG compliant (contrast, color usage, link purpose)
- User journey mapped in .planning/USER-JOURNEY.md
- All design skills available: frontend-design, ui-ux-pro-max, contrast-checker, web-design-guidelines, composition-patterns, react-best-practices

## Constraints

- **AI Provider**: Claude (Anthropic) API for all analysis and rewriting
- **Tech Stack**: Next.js + React + Tailwind + shadcn/ui
- **LaTeX**: Server-side LaTeX compilation via pdflatex (BasicTeX)
- **Database**: SQLite + Drizzle ORM (experience bank, JDs, applications)
- **Auth**: NextAuth or similar for email + Google OAuth
- **Design**: Must use installed design skills for quality and accessibility

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Claude API over OpenAI | User preference, strong at structured writing tasks | ✓ Good |
| Next.js + React | Full-stack capability, SSR for performance, large ecosystem | ✓ Good |
| Build own LaTeX editor vs Overleaf | More control, simpler architecture, no dependency | ✓ Good |
| Four intensity levels | Fine-grained control, covers spectrum from light to full rebuild | ✓ Good |
| Experience bank as core feature | Differentiator — AI knows full inventory | ✓ Good |
| LaTeX-first approach (rawLatex) | Users keep their own formatting, broader template support | ✓ Good |
| SQLite + Drizzle ORM | Simple, server-side, queryable, no external DB needed | ✓ Good |
| Deduction-based scoring | More accurate than additive — penalizes issues vs rewarding good | ✓ Good |
| Premium design with dark+light mode | Appeals to both technical and non-technical users | — Pending |
| Email + Google OAuth | Covers most users, standard auth flow | — Pending |
| Kanban for application tracking | Visual, intuitive, familiar pattern | — Pending |
| Resume tabs in editor | Quick-switching without leaving editor context | — Pending |

---
*Last updated: 2026-03-16 after v2.0 milestone start*
