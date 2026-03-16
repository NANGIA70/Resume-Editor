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
*Archive created: 2026-03-16*
