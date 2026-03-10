---
phase: 03-pdf-ingestion-experience-bank
plan: 04
subsystem: api, parsing
tags: [latex, tex, zip, jszip, rawLatex, dual-compile, extractor]

requires:
  - phase: 03-pdf-ingestion-experience-bank (plan 01-02)
    provides: Database, PDF parsing pipeline, Anthropic SDK client, enrichment module
provides:
  - rawLatex field on ResumeDocument for preserving user's original LaTeX source
  - Dual compile path in /api/compile (rawLatex direct OR template rendering)
  - .tex file text extraction for Claude parsing
  - .zip LaTeX project extraction with main file identification
  - Updated /api/parse accepting .pdf, .tex, and .zip files
affects: [03-05-choice-ui, 04-ai-tailoring]

tech-stack:
  added: [jszip]
  patterns: [dual-compile-path, regex-based-tex-extraction, zip-main-file-detection]

key-files:
  created:
    - src/lib/tex/extractor.ts
    - src/lib/tex/zip-extractor.ts
    - src/__tests__/dual-compile.test.ts
    - src/__tests__/tex-extractor.test.ts
    - src/__tests__/zip-extractor.test.ts
  modified:
    - src/types/resume.ts
    - src/lib/resume/schema.ts
    - src/app/api/compile/route.ts
    - src/app/api/parse/route.ts
    - src/lib/ai/enrichment.ts
    - src/__tests__/enrichment.test.ts
    - next.config.ts
    - package.json

key-decisions:
  - "Regex-based tex extraction over unified-latex AST: simpler, no heavy dependency, sufficient for Claude parsing"
  - "JSZip for zip extraction: mature library, async API, handles nested structures"
  - "rawLatex attached via enrichment module: single path for both .tex and .zip uploads"
  - "Dynamic import for zip-extractor in parse route: avoids loading JSZip until needed"

patterns-established:
  - "Dual compile path: check rawLatex first, fall through to template rendering"
  - "File type routing in parse endpoint: extension-based dispatch to PDF/TeX/ZIP handlers"
  - "Preferred main file detection: main.tex > resume.tex > first with documentclass"

requirements-completed: [INPT-01]

duration: 6min
completed: 2026-03-10
---

# Phase 3 Plan 4: LaTeX-First Infrastructure Summary

**rawLatex field on ResumeDocument with dual compile path, regex-based .tex text extractor, and JSZip .zip project extraction for LaTeX resume uploads**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-10T20:26:48Z
- **Completed:** 2026-03-10T20:33:33Z
- **Tasks:** 3
- **Files modified:** 14

## Accomplishments
- Added optional `rawLatex` field to ResumeDocument interface and Zod schema, enabling compile-from-source when users upload their own LaTeX
- Implemented dual compile path in `/api/compile`: rawLatex bypasses template lookup and generation, compiling directly from the user's source
- Built regex-based .tex text extractor that strips LaTeX commands and produces readable text for Claude parsing
- Built .zip LaTeX project extractor using JSZip that finds the main .tex file by `\documentclass` detection with preference for `main.tex`/`resume.tex`
- Updated `/api/parse` to accept `.tex` and `.zip` files alongside `.pdf`, routing to appropriate extraction pipelines
- Updated enrichment module to attach rawLatex to parsed documents for .tex and .zip uploads
- 47 new tests across 4 test files, all passing with zero regressions

## Task Commits

Each task was committed atomically (TDD: test + feat):

1. **Task 1: rawLatex field and dual compile path** - `b19ad00` (test) + `9e387ad` (feat)
2. **Task 2: .tex text extractor and enrichment update** - `65a59bd` (test) + `e2c7286` (feat)
3. **Task 3: .zip project extractor** - `2aa4dfe` (test) + `4677c0b` (feat)

## Files Created/Modified
- `src/types/resume.ts` - Added optional rawLatex field to ResumeDocument
- `src/lib/resume/schema.ts` - Added rawLatex to Zod schema
- `src/app/api/compile/route.ts` - Dual compile path: rawLatex direct OR template rendering
- `src/app/api/parse/route.ts` - Expanded to accept .pdf, .tex, and .zip files
- `src/lib/ai/enrichment.ts` - Accepts optional rawLatex parameter, attaches to document
- `src/lib/tex/extractor.ts` - Regex-based LaTeX text extraction for Claude parsing
- `src/lib/tex/zip-extractor.ts` - JSZip-based zip extraction with main file detection
- `src/__tests__/dual-compile.test.ts` - 7 tests for dual compile path
- `src/__tests__/tex-extractor.test.ts` - 14 tests for tex extraction
- `src/__tests__/zip-extractor.test.ts` - 9 tests for zip extraction
- `src/__tests__/enrichment.test.ts` - 3 new tests for rawLatex parameter (17 total)
- `next.config.ts` - Added jszip to serverExternalPackages
- `package.json` - Added jszip dependency

## Decisions Made
- Used regex-based text extraction instead of unified-latex AST parser -- simpler, no heavy dependency, produces good enough readable text for Claude to parse structured data from
- Chose JSZip for zip extraction -- mature, well-maintained, async API, handles nested directory structures
- Dynamic import for zip-extractor in parse route to avoid loading JSZip until a .zip upload actually occurs
- rawLatex attached via enrichment module (single code path for both .tex and .zip) rather than in the route handler

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- LaTeX-first infrastructure complete, ready for Plan 03-05 (choice-based onboarding UI)
- Users can now upload .tex/.zip files through the API and get back ResumeDocument with rawLatex preserved
- The compile endpoint will use rawLatex directly when present, producing PDF from the user's original source

---
*Phase: 03-pdf-ingestion-experience-bank*
*Completed: 2026-03-10*
