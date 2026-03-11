---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
current_phase: Phase 3 -- PDF Ingestion & Experience Bank
current_plan: 03-06 (checkpoint pending)
status: in_progress
stopped_at: "03-06 Tasks 1-2 complete, Task 3 checkpoint:human-verify pending"
last_updated: "2026-03-11T03:48:18Z"
progress:
  total_phases: 5
  completed_phases: 2
  total_plans: 15
  completed_plans: 15
---

# Project State: ResumeForge

**Last updated:** 2026-03-11
**Current phase:** Phase 3 -- PDF Ingestion & Experience Bank
**Current plan:** 03-06 (checkpoint pending)
**Overall status:** In progress

## Phase Status

| Phase | Name | Status | Progress |
|-------|------|--------|----------|
| 1 | Document Model & LaTeX Pipeline | Complete | 100% (4/4 plans) |
| 2 | Visual Editor | Complete | 100% (5/5 plans) |
| 3 | PDF Ingestion & Experience Bank | In progress | 100% (6/6 plans, checkpoint pending) |
| 4 | AI Tailoring | Not started | 0% |
| 5 | Analysis & Feedback | Not started | 0% |

## What Has Been Done

- Project initialized with PROJECT.md
- 15 v1 requirements defined in REQUIREMENTS.md
- Research completed (stack, features, architecture, pitfalls) -- see research/SUMMARY.md
- Roadmap created with 5 phases covering all 15 requirements
- **Phase 1 complete:** Document model, LaTeX pipeline, templates, basic form UI, Zustand store
- **Phase 2 complete:** Visual editor with shadcn/ui, live PDF preview, section forms, drag-and-drop, undo/redo, responsive layout
- **Plan 03-01 complete:** SQLite database via Drizzle ORM, experience bank types, repository CRUD, Zod validation, REST API (6 endpoints), 32 new tests
- **Plan 03-02 complete:** PDF text extraction pipeline (pdf-parse), Anthropic SDK client, Claude structured output for resume parsing, enrichment into ResumeDocument, POST /api/parse endpoint, 40 new tests
- **Plan 03-03 complete:** Upload UI with react-dropzone, parse review flow, progress indicator, accept/discard
- **Plan 03-04 complete:** rawLatex field on ResumeDocument, dual compile path, .tex text extractor, .zip project extractor (JSZip), /api/parse expanded for .pdf/.tex/.zip, 47 new tests
- **Plan 03-05 complete:** 3-option onboarding screen (Upload .tex, Upload LaTeX zip, Start from Templates), configurable ResumeDropzone accept prop, onboardingComplete persisted state, 15 new tests
- **Plan 03-06 complete (checkpoint pending):** Experience bank UI at /bank with category tabs, CRUD forms, entry cards; bank seed dialog after parse acceptance; 33 new tests

## What Is Next

**Immediate:** Verify 03-06 checkpoint (experience bank + seeding flow end-to-end)
- After verification: Phase 3 complete, ready for Phase 4 (AI Tailoring)

## Decisions Made

| Decision | Date | Context |
|----------|------|---------|
| 5-phase roadmap structure | 2026-03-09 | Derived from requirement dependencies: foundation -> editor -> input -> AI -> analysis |
| Linear phase dependency | 2026-03-09 | Each phase builds on the previous; no parallel phase execution |
| INPT-02 (JD input) in Phase 4 | 2026-03-09 | JD input only has value when AI tailoring is ready; co-locate with its consumers |
| Zod v4 over v3 | 2026-03-09 | Latest version, backward-compatible API, future-proof |
| Next.js at project root | 2026-03-09 | Single project structure, not frontend/backend split |
| Static fixture IDs | 2026-03-09 | Deterministic test behavior over random nanoid generation |
| escape-latex as base escaping layer | 2026-03-09 | npm package handles 10 special chars; custom layer adds smart quote normalization |
| Helpers extraction for templates | 2026-03-09 | Shared helpers.ts eliminates duplication across Classic/Modern/Minimal templates |
| pdf-parse v1.1.1 over v2 | 2026-03-09 | v2 has breaking class-based API; v1 function-call API is simpler and stable |
| Direct pdflatex via child_process | 2026-03-09 | Local dev uses direct pdflatex; Docker containerization deferred to deployment |
| Zustand with persist for state | 2026-03-09 | Simpler API than React Context; built-in localStorage support via persist middleware |
| Native HTML + Tailwind for Phase 1 form | 2026-03-09 | Functional form over polished UI; component library deferred to Phase 2 |
| react-resizable-panels v4 API | 2026-03-09 | v4 uses orientation/id instead of direction/autoSaveId; shadcn wrapper matches |
| Vitest jest-dom setup file | 2026-03-09 | Added src/test-setup.ts for component testing matchers project-wide |
| lodash.debounce for compilation hook | 2026-03-09 | Reliable debouncing with cancel support; avoids custom setTimeout implementation |
| Signal-based abort tracking in tests | 2026-03-09 | Checking signal.aborted instead of mocking AbortController class avoids Vitest constructor issues |
| SectionEntryForm dispatcher pattern | 2026-03-09 | Central switch on section.type routes to type-specific form; experience/volunteer share form, awards/publications/custom share fallback |
| Skills form shows category + skills only | 2026-03-09 | No org/location/dates for skills entries, matching Phase 1 user fix |
| Inline SVG grip icons for DnD | 2026-03-09 | Avoids adding new icon library dependency for drag handles |
| Nested DndContext per section | 2026-03-09 | Scopes entry drag operations correctly within each section |
| persist(temporal(store)) middleware order | 2026-03-09 | temporal wraps base for history, persist wraps temporal for localStorage; history excluded from persistence |
| lodash.throttle at 500ms for undo history | 2026-03-09 | Groups rapid keystrokes into single undo steps; prevents unbounded history during typing |
| Mobile tabbed toggle layout | 2026-03-09 | Simpler than stacked vertical; editor OR preview on narrow viewports |
| Raw better-sqlite3 transactions for bulkCreate | 2026-03-09 | Drizzle async transactions incompatible with synchronous better-sqlite3; use native transactions |
| Database in .data/ directory | 2026-03-09 | Keeps SQLite file organized and gitignored, separate from source |
| JSON columns for bullets/skills | 2026-03-09 | Avoids over-normalization; full round-trip fidelity with simple schema |
| getDb() singleton with initDb(':memory:') | 2026-03-09 | Production uses file-based SQLite; tests use in-memory for speed and isolation |
| Stable output_config.format for structured output | 2026-03-09 | Use messages.create with output_config.format (not beta API) for Claude JSON schema output |
| @vitest-environment node for API route tests | 2026-03-09 | jsdom cannot handle multipart FormData on Request objects; use node environment |
| Claude Sonnet for resume parsing | 2026-03-09 | claude-sonnet-4-20250514 is 5x cheaper than Opus and sufficient for structured extraction |
| Regex-based tex extraction over unified-latex | 2026-03-10 | Simpler, no heavy dependency, sufficient for producing readable text for Claude |
| JSZip for zip extraction | 2026-03-10 | Mature library, async API, handles nested directory structures |
| Dynamic import for zip-extractor | 2026-03-10 | Avoids loading JSZip until a .zip upload occurs |
| onboardingComplete in persist partialize | 2026-03-10 | Survives page reload; stored alongside document in localStorage |
| PDF upload as subtle link below main options | 2026-03-10 | Legacy path available but de-emphasized in favor of LaTeX-first onboarding |
| Native HTML select for bank category form | 2026-03-11 | Simpler controlled behavior than shadcn base-ui Select for forms |
| Client-side category filtering | 2026-03-11 | Entries already loaded; avoid redundant API calls on tab change |
| showSeedDialog as ephemeral state | 2026-03-11 | Not persisted to localStorage; only relevant immediately after parse acceptance |

## Blockers

None currently.

## Session Continuity

- **Stopped at:** 03-06 Tasks 1-2 complete, Task 3 checkpoint:human-verify pending
- **Resume with:** Verify bank + seeding flow (03-06 Task 3), then Phase 3 complete

---
*State initialized: 2026-03-09*
*Last plan completed: 03-06 (2026-03-11, checkpoint pending)*
