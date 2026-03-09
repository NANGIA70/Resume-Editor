# ResumeForge

## What This Is

A web application that helps job seekers tailor their resumes to specific job descriptions. Users upload their resume (PDF or LaTeX), paste a target job description, choose how aggressively to adapt their resume, and receive an optimized version. It also maintains a full professional experience bank so the AI can strategically select and swap content across applications.

## Core Value

Given a resume and a job description, produce a meaningfully better-targeted resume — not just keyword stuffing, but intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Upload and parse resume from PDF
- [ ] LaTeX-based resume editing (visual editor for most users, raw LaTeX for power users)
- [ ] Paste/input target job description
- [ ] Four intensity levels: keyword alignment, minor tweaks, balanced restructure, complete restart
- [ ] AI-powered resume analysis and rewriting using Claude API
- [ ] Inline annotations showing suggested changes on the original resume
- [ ] Full experience bank (projects, jobs, skills, certifications, education)
- [ ] AI suggests content swaps from experience bank based on JD relevance
- [ ] Generate polished PDF output via LaTeX rendering
- [ ] Both editor paths accessible from the same flow

### Out of Scope

- Chatbot interface for iterative refinement — v2
- Multiple output suggestions/variations side-by-side — v2
- User accounts and authentication — defer until public launch
- Payment/billing — defer until public launch
- Mobile-native app — web-first
- Overleaf direct integration — build our own LaTeX editor instead

## Context

- Target audience is initially the builder and friends, designed to scale to public later
- Users range from non-technical (visual editor path) to LaTeX-savvy (raw editor path)
- Resume formatting matters — LaTeX backend ensures professional PDF output
- The experience bank is a key differentiator: the AI knows everything about the user, not just what's on the current resume
- Four intensity levels give users control over how much the AI changes:
  1. **Keyword alignment** — inject relevant keywords, minimal structural change
  2. **Minor** — tweak bullet point wording, keep structure intact
  3. **Balanced** — restructure sections, rewrite language, swap some content from experience bank
  4. **Complete restart** — rebuild the resume from scratch using the experience bank, optimized for the JD

## Constraints

- **AI Provider**: Claude (Anthropic) API for all analysis and rewriting
- **Tech Stack**: Next.js + React frontend and full-stack framework
- **LaTeX**: Need server-side LaTeX compilation for PDF generation
- **No Auth for v1**: Designed for small trusted group initially

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Claude API over OpenAI | User preference, strong at structured writing tasks | — Pending |
| Next.js + React | Full-stack capability, SSR for performance, large ecosystem | — Pending |
| Build own LaTeX editor vs Overleaf integration | More control, simpler architecture, no third-party dependency | — Pending |
| Four intensity levels (keyword/minor/balanced/restart) | Gives users fine-grained control, covers spectrum from light touch to full rebuild | — Pending |
| Experience bank as core feature | Differentiator — AI can suggest swaps only if it knows the full inventory | — Pending |

---
*Last updated: 2026-03-09 after initialization*
