---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
current_phase: Phase 4 -- AI Tailoring
current_plan: 04-07
status: in_progress
stopped_at: "Completed 04-06-PLAN.md"
last_updated: "2026-03-12T01:13:30Z"
progress:
  total_phases: 5
  completed_phases: 3
  total_plans: 22
  completed_plans: 21
---

# Project State: ResumeForge

**Last updated:** 2026-03-12
**Current phase:** Phase 4 -- AI Tailoring
**Current plan:** 04-07
**Overall status:** In progress

## Phase Status

| Phase | Name | Status | Progress |
|-------|------|--------|----------|
| 1 | Document Model & LaTeX Pipeline | Complete | 100% (4/4 plans) |
| 2 | Visual Editor | Complete | 100% (5/5 plans) |
| 3 | PDF Ingestion & Experience Bank | Complete | 100% (6/6 plans) |
| 4 | AI Tailoring | In progress | 86% (6/7 plans) |
| 5 | Analysis & Feedback | Not started | 0% |

## What Has Been Done

- Project initialized with PROJECT.md
- 15 v1 requirements defined in REQUIREMENTS.md
- Research completed (stack, features, architecture, pitfalls) -- see research/SUMMARY.md
- Roadmap created with 5 phases covering all 15 requirements
- **Phase 1 complete:** Document model, LaTeX pipeline, templates, basic form UI, Zustand store
- **Phase 2 complete:** Visual editor with shadcn/ui, live PDF preview, section forms, drag-and-drop, undo/redo, responsive layout
- **Phase 3 complete:** SQLite database, experience bank CRUD, PDF/LaTeX parsing, upload UI, onboarding, bank seeding
- **Plan 04-01 complete:** JD types, Drizzle schema (jobDescriptions table), jdRepository CRUD with analysis cache invalidation, Claude Haiku analysis pipeline with few-shot prompt, 6 REST API endpoints, Zod validation, 52 new tests
- **Plan 04-02 complete:** Four intensity-level Claude Sonnet prompt templates (keyword/minor/balanced/restart) with anti-hallucination constraints, tailoring service with post-processing validator, POST /api/tailor endpoint, 77 new tests
- **Plan 04-03 complete:** Keyword-based bank pre-filtering (topK=15), client-side match score (0-100) with weighted breakdown (hard skills 0.35, soft skills 0.15, keywords 0.30, structure 0.20), importance weighting, abbreviation matching, 49 new tests
- **Plan 04-04 complete:** Word-level diff engine (jsdiff diffWords/diffLines), immutable suggestion applier for all 4 action types (rewrite/add/remove/keep) with Zod validation, separate tailoring Zustand store with accept/reject lifecycle and cross-store resume integration, 44 new tests
- **Plan 04-05 complete:** /jd page with JD input form, editable keyword tags, 4-level intensity selector, saved JD list, JD API hooks, "Tailor Resume" nav link, 17 new tests
- **Plan 04-06 complete:** Match score badge with expandable breakdown, inline diff bullets with accept/reject controls, swap suggestion cards, tailoring toolbar, LaTeX diff view, editor integration, 30 new tests

## What Is Next

**Immediate:** Execute 04-07 (Integration + human checkpoint)
- Wire up full tailoring flow end-to-end
- Human verification of complete tailoring UI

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
| Claude Haiku for JD analysis | 2026-03-11 | Cost-efficient extraction task at ~$0.005/call; Sonnet unnecessary for keyword extraction |
| Analysis cache invalidation on content/keyword change | 2026-03-11 | Prevents stale analysis; JSON-stringified keyword comparison for change detection |
| Auto-analysis on JD create with graceful degradation | 2026-03-11 | Analysis failure returns JD without analysis (201, not 500); can retry via /analyze endpoint |
| Few-shot examples in JD analysis prompt | 2026-03-11 | 2 examples improve format adherence per Anthropic best practices |
| Flat deduplicated keyword extraction | 2026-03-11 | Lowercase, sorted, combining hard/soft skills and keywords arrays |
| Case-insensitive substring matching for pre-filter | 2026-03-12 | Simple, fast, sufficient for v1; embeddings deferred |
| Abbreviation lookup table for tech terms | 2026-03-12 | 15+ bidirectional mappings (JS/JavaScript, k8s/Kubernetes, etc.) |
| Match score weights: 0.35/0.15/0.30/0.20 | 2026-03-12 | Hard skills most impactful, structure least; configurable later |
| Importance multipliers: required 2x, preferred 1x, nice-to-have 0.5x | 2026-03-12 | Differentiates must-have vs optional skills in scoring |
| Pure client-side computation for pre-filter and match score | 2026-03-12 | Zero API calls; instant feedback on resume changes |
| Claude Sonnet for all tailoring calls | 2026-03-12 | claude-sonnet-4-20250514 sufficient quality at lower cost than Opus |
| Separate prompt file per intensity level | 2026-03-12 | Distinct scope/authority/constraints per level, not parameterized |
| Validator strips invalid suggestions (graceful degradation) | 2026-03-12 | Returns valid subset with warnings rather than rejecting entire result |
| sourceId required on all add actions at balanced/restart | 2026-03-12 | Anti-hallucination traceability for generated content |
| Data-first prompt ordering | 2026-03-12 | JD -> resume -> bank -> instructions; matches Anthropic best practices |
| 4096 max_tokens for keyword/minor, 8192 for balanced/restart | 2026-03-12 | Lighter levels need less output space; heavier levels need more |
| Separate Zustand store for tailoring state | 2026-03-12 | useTailoringStore is ephemeral (no persist), separate from resume store; clears on reload |
| Suggestion key pattern sectionId:entryId:bulletId | 2026-03-12 | Unique identifier for per-suggestion decision tracking in the decisions map |
| structuredClone for immutable document mutation | 2026-03-12 | Suggestion applier never mutates original doc; deep clone -> mutate -> validate -> return |
| Soft remove via visible=false for remove action | 2026-03-12 | Preserves bullet data for clean revert; no data loss on reject |
| String.replace with graceful fallback for rawLatex | 2026-03-12 | Attempts text replacement in raw LaTeX; no-op if original not found |
| sessionStorage for tailoring state handoff | 2026-03-12 | /jd page stores JD+keywords+intensity in sessionStorage; tailoring-store integration deferred to 04-07 |
| Dot-based visual magnitude indicator for intensity | 2026-03-12 | 1-4 colored dots (green/yellow/orange/red) convey change magnitude at a glance |
| @testing-library/user-event for component tests | 2026-03-12 | Realistic keyboard/click simulation; more accurate than fireEvent for user interactions |
| TailoredBullet wrapper pattern for conditional diff overlay | 2026-03-12 | Wraps existing bullet form controls; renders diff when suggestion exists, passes through children otherwise |
| TailoringToolbar auto-hides when no suggestions | 2026-03-12 | Returns null when suggestions.length === 0; no visual noise when not tailoring |
| LatexDiffView in preview panel below PDF | 2026-03-12 | Shows below iframe when toggled; only available when document has rawLatex |
| Score color coding: emerald > 70, amber 40-70, red < 40 | 2026-03-12 | Industry-standard color coding for match quality |

## Blockers

None currently.

## Session Continuity

- **Stopped at:** Completed 04-06-PLAN.md
- **Resume with:** Execute 04-07 (Integration + human checkpoint)

---
*State initialized: 2026-03-09*
*Last plan completed: 04-06 (2026-03-12)*
