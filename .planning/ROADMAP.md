# Roadmap: ResumeForge

**Created:** 2026-03-09
**Granularity:** Standard (5 phases, 3-5 plans each)
**Core Value:** Given a resume and a job description, produce a meaningfully better-targeted resume through intelligent restructuring, rewriting, and content selection based on the user's full professional inventory.

## Phase Overview

| Phase | Name | Requirements | Delivers |
|-------|------|--------------|----------|
| 1 | Document Model & LaTeX Pipeline | Complete    | 2026-03-09 |
| 2 | Visual Editor | Complete    | 2026-03-09 |
| 3 | PDF Ingestion & Experience Bank | Complete    | 2026-03-11 |
| 4 | AI Tailoring | Complete    | 2026-03-12 |
| 5 | Analysis & Feedback | Complete    | 2026-03-16 |

**Total v1 requirements:** 15
**Mapped:** 15 (100%)

---

## Phase 1: Document Model & LaTeX Pipeline

**Goal:** Establish the foundational data model and PDF generation pipeline that every subsequent phase builds upon.

**Requirements:**
- **EDIT-02**: LaTeX-based PDF generation produces professional, ATS-friendly output
- **EDIT-03**: User can choose from 3-5 ATS-friendly resume templates

**Rationale:** The `ResumeDocument` model is the dependency root -- PDF parsing, AI rewriting, LaTeX generation, and both editors all depend on it. The template-slot architecture must be designed from the start to prevent the critical pitfall of LLM-generated LaTeX syntax errors. Building LaTeX compilation first means every subsequent phase can produce visible PDF output.

**Success Criteria:**
1. User can fill in resume content via a basic form and download a professional PDF
2. User can select between at least 3 distinct ATS-friendly templates and see different PDF output for each
3. Generated PDFs contain selectable text (not images) and pass ATS parseability validation
4. LaTeX compilation completes within 5 seconds for a standard 1-page resume

**Key Risks:**
- LaTeX compilation latency and Docker image size (mitigate with curated TeX Live subset)
- Template design complexity (mitigate with established ATS-friendly LaTeX resume classes)

**Depends on:** Nothing (foundation phase)
**Unlocks:** Phase 2 (editor), Phase 3 (parsing target model), Phase 4 (AI output format)

**Plans:** 4/4 plans complete

Plans:
- [x] 01-01-PLAN.md -- Project scaffold, ResumeDocument data model, Zod schema, test infrastructure (completed 2026-03-09)
- [x] 01-02-PLAN.md -- LaTeX escaping and 3 ATS-friendly templates (Classic, Modern, Minimal) with TDD (completed 2026-03-09)
- [x] 01-03-PLAN.md -- LaTeX compiler service, /api/compile route, ATS parseability validation (completed 2026-03-09)
- [x] 01-04-PLAN.md -- Basic form UI, template selector, PDF download flow, end-to-end verification (built 2026-03-09, checkpoint pending)

---

## Phase 2: Visual Editor

**Goal:** Provide a user-friendly editing experience that hides LaTeX complexity behind a visual interface with live preview.

**Requirements:**
- **EDIT-01**: User can edit resume content through a visual editor (LaTeX hidden behind the scenes)

**Rationale:** The visual editor is the primary editing path for the majority of users (non-technical). It must be built on top of the Phase 1 document model and compiler so that edits flow through to PDF output. This phase makes ResumeForge usable as a standalone resume editor even before AI features land.

**Success Criteria:**
1. User can edit all resume sections (contact, summary, experience, education, skills, certifications) through form-based UI without seeing LaTeX
2. Changes in the visual editor update the PDF preview within 2 seconds
3. User can add, remove, and reorder sections and bullet points via drag-and-drop or explicit controls
4. The editor preserves all content through save/reload cycles without data loss

**Key Risks:**
- Visual editor to LaTeX round-trip fidelity (mitigate by using the document model as source of truth, never parsing LaTeX back)

**Depends on:** Phase 1 (document model, LaTeX pipeline, templates)
**Unlocks:** Phase 3 (parsed resume populates editor), Phase 4 (AI suggestions displayed in editor)

**Plans:** 5/5 plans complete

Plans:
- [x] 02-01-PLAN.md -- shadcn/ui setup + split-pane EditorLayout with resizable panels (completed 2026-03-09)
- [x] 02-02-PLAN.md -- Live PDF preview with iframe, debounced compilation, AbortController (completed 2026-03-09)
- [x] 02-03-PLAN.md -- Section-type-specific form components, shadcn UI replacement (completed 2026-03-09)
- [x] 02-04-PLAN.md -- Drag-and-drop reordering with @dnd-kit (completed 2026-03-09)
- [ ] 02-05-PLAN.md -- Undo/redo with zundo, polish, responsive mobile fallback

---

## Phase 3: PDF Ingestion & Experience Bank

**Goal:** Enable users to import existing resumes and build a comprehensive professional inventory that powers intelligent AI tailoring.

**Requirements:**
- **INPT-01**: User can upload a resume as PDF and have it parsed into structured data
- **INPT-03**: User can create and manage a full experience bank (projects, jobs, skills, certifications, education)

**Rationale:** PDF upload is the user's natural entry point -- they already have a resume. The experience bank is the core differentiator: the AI can only suggest content swaps if it knows the user's full professional inventory. These are tightly coupled because parsed resume content seeds the experience bank, giving users an immediate populated bank rather than requiring manual entry of everything.

**Success Criteria:**
1. User can upload a PDF resume and see it parsed into the visual editor with sections correctly identified
2. User can review and correct any parsing errors before accepting the parsed result
3. User can create, edit, and delete experience bank entries across all categories (projects, jobs, skills, certifications, education)
4. Parsed resume content auto-populates the experience bank with entries the user can review and keep or discard
5. Experience bank entries persist across sessions and are available for AI tailoring in Phase 4

**Key Risks:**
- PDF text extraction accuracy varies across resume formats (mitigate with test corpus, graceful fallbacks, user review step)
- Image-based PDFs return no text (mitigate with early detection and clear user messaging)

**Depends on:** Phase 1 (document model as parse target), Phase 2 (editor to display parsed content)
**Unlocks:** Phase 4 (experience bank feeds AI content selection)

**Plans:** 6/6 plans complete

Plans:
- [x] 03-01-PLAN.md -- Database setup + experience bank model (SQLite + Drizzle ORM, types, repository, CRUD API routes) (completed 2026-03-09)
- [x] 03-02-PLAN.md -- PDF text extraction + Claude parsing (pdf-parse extractor, Anthropic SDK, structured output, /api/parse) (completed 2026-03-09)
- [x] 03-03-PLAN.md -- Upload UI + parse review flow (react-dropzone, progress indicator, review banner, accept/discard) (completed 2026-03-10)
- [x] 03-04-PLAN.md -- LaTeX-first infrastructure (rawLatex field, dual compile path, .tex/.zip extractors, 47 tests) (completed 2026-03-10)
- [x] 03-05-PLAN.md -- Choice-based onboarding UI (3-option getting started, configurable dropzone, persisted state, 15 tests) (completed 2026-03-10)
- [x] 03-06-PLAN.md -- Experience bank UI + seeding from parsed resume (completed 2026-03-11, checkpoint pending)

---

## Phase 4: AI Tailoring

**Goal:** Deliver the core value proposition -- AI-powered resume tailoring with multiple intensity levels, experience bank integration, and granular user control over every suggestion.

**Requirements:**
- **INPT-02**: User can paste or type a target job description
- **TAIL-01**: User can receive AI-powered content rewriting of their resume via Claude API
- **TAIL-02**: User can see a match score showing how well their resume aligns with the JD
- **TAIL-03**: User can choose from four intensity levels: keyword alignment, minor tweaks, balanced restructure, complete restart
- **TAIL-04**: AI suggests content swaps from the experience bank based on JD relevance
- **TAIL-05**: User can see inline change annotations and accept/reject each suggestion individually

**Rationale:** This phase is the heart of ResumeForge and depends on all prior phases: the document model (Phase 1) defines the AI's output format, the editor (Phase 2) displays suggestions, and the experience bank (Phase 3) provides the content inventory for intelligent selection. Each intensity level requires its own prompt template. The diff/annotation engine must ship with the initial AI feature to establish user trust -- users need to see and control every change.

**Success Criteria:**
1. User can paste a job description and receive a tailored version of their resume within 30 seconds
2. User can select each of the four intensity levels and see meaningfully different output for the same resume/JD pair
3. User can see a numeric match score that changes based on tailoring intensity and accepted suggestions
4. User can view inline annotations showing what changed and accept or reject each suggestion individually
5. At balanced and restart intensity levels, the AI suggests content swaps from the experience bank with clear attribution to the source entry

**Key Risks:**
- AI hallucination of fabricated experience (mitigate with anti-hallucination prompts, source attribution, diff-based review)
- Indistinguishable intensity levels (mitigate with separate prompt templates per level)
- Claude API cost explosion (mitigate with Sonnet for simple tasks, context pre-filtering, prompt caching)

**Depends on:** Phase 1 (output format), Phase 2 (suggestion display), Phase 3 (experience bank, JD input)
**Unlocks:** Phase 5 (analysis and feedback layer)

**Plans:** 7/7 plans complete

Plans:
- [x] 04-01-PLAN.md -- JD storage + analysis pipeline (SQLite schema, repository CRUD, Claude Haiku analysis, 6 API endpoints, 52 tests) (completed 2026-03-11)
- [x] 04-02-PLAN.md -- Tailoring prompt templates + API (4 intensity-level prompts with anti-hallucination, tailoring service, validator, /api/tailor endpoint, 77 tests) (completed 2026-03-12)
- [x] 04-03-PLAN.md -- Keyword pre-filter + match score (topK=15, weighted score 0-100, abbreviation matching, 49 tests) (completed 2026-03-12)
- [x] 04-04-PLAN.md -- Diff/annotation engine + suggestion state (jsdiff word/line diff, suggestion applier, tailoring Zustand store, 44 tests) (completed 2026-03-12)
- [x] 04-05-PLAN.md -- JD input UI + tailoring flow UI (/jd page, keyword editor, intensity selector, saved JD list, 17 tests) (completed 2026-03-12)
- [x] 04-06-PLAN.md -- Match score UI + inline diff UI (score badge, breakdown panel, inline diff bullets, swap cards, tailoring toolbar, LaTeX diff, 30 tests) (completed 2026-03-12)
- [x] 04-07-PLAN.md -- Integration tests + human checkpoint (20 integration tests, 585 total tests pass, checkpoint pending) (completed 2026-03-12)

---

## Phase 5: Analysis & Feedback

**Goal:** Provide actionable, explainable feedback that helps users understand and improve their resume's effectiveness beyond raw AI suggestions.

**Requirements:**
- **ANLZ-01**: User receives ATS compatibility checks on their resume
- **ANLZ-02**: User receives section-by-section feedback (summary, experience, skills, education)
- **ANLZ-03**: Each AI suggestion includes an explanation of why the change was recommended
- **ANLZ-04**: ATS score updates in real-time as the user edits

**Rationale:** Analysis features transform ResumeForge from a black-box AI tool into an educational coaching experience. ATS checks address user anxiety about automated filtering. Section-by-section feedback gives targeted improvement guidance. Explanation annotations build trust by making the AI's reasoning transparent. Real-time score updates create a satisfying feedback loop that encourages iterative improvement. These features layer on top of the complete tailoring pipeline from Phase 4.

**Success Criteria:**
1. User can see ATS compatibility warnings (missing sections, formatting issues, keyword gaps) with specific fix suggestions
2. User receives distinct feedback for each resume section with actionable improvement recommendations
3. Every AI suggestion displays a human-readable explanation of why the change was recommended
4. The ATS score visibly updates within 3 seconds of the user making an edit, without requiring a manual refresh

**Key Risks:**
- Real-time scoring latency (mitigate with client-side heuristic scoring for instant feedback, server-side AI scoring on debounced updates)
- Explanation quality (mitigate with structured output schemas that require Claude to provide reasoning)

**Depends on:** Phase 4 (AI tailoring pipeline, match scoring, annotation infrastructure)
**Unlocks:** v1 release readiness

**Plans:** 6/6 plans complete

Plans:
- [x] 05-01-PLAN.md -- ATS heuristic scoring engine (16 checks, 3 severity levels, shared analysis types, 41 TDD tests) (completed 2026-03-16)
- [x] 05-02-PLAN.md -- Section-level analysis engine (dual-mode scoring, concrete fix suggestions, 33 TDD tests) (completed 2026-03-16)
- [x] 05-03-PLAN.md -- ATS check UI components (AnimatedCounter, ATSScoreBadge, ATSIndicator, ATSDetailPanel, 22 TDD tests) (completed 2026-03-16)
- [x] 05-04-PLAN.md -- Section feedback UI (SectionScoreBar, SectionFeedbackPanel, progressive disclosure, 16 TDD tests) (completed 2026-03-16)
- [x] 05-05-PLAN.md -- Explanation panel + truncation fix (ExplanationPanel, ConfidenceBadge, InlineDiffBullet update, 14 TDD tests) (completed 2026-03-16)
- [x] 05-06-PLAN.md -- Integration + verification (analysis store, useAnalysis hook, editor integration, AnimatedCounter upgrade, 15 integration tests, 714 total tests) (completed 2026-03-16)

---

## Dependency Graph

```
Phase 1: Document Model & LaTeX Pipeline
    |
    v
Phase 2: Visual Editor
    |
    v
Phase 3: PDF Ingestion & Experience Bank
    |
    v
Phase 4: AI Tailoring
    |
    v
Phase 5: Analysis & Feedback
    |
    v
  [v1 Release]
```

## Requirement Traceability Matrix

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

**Coverage: 15/15 (100%)**

---
*Roadmap created: 2026-03-09*
*Derived from: REQUIREMENTS.md, research/SUMMARY.md*
