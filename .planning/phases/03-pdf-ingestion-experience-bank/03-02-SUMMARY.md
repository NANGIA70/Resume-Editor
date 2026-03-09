---
phase: 03-pdf-ingestion-experience-bank
plan: 02
subsystem: api, ai, pdf
tags: [pdf-parse, anthropic-sdk, claude-sonnet, structured-output, resume-parsing]

# Dependency graph
requires:
  - phase: 01-document-model-latex-pipeline
    provides: ResumeDocument type model and Zod schema (parse target)
provides:
  - PDF text extraction via pdf-parse v1.1.1
  - Anthropic SDK client singleton
  - Claude structured output system prompt and JSON schema for resume parsing
  - Parse result enrichment producing valid ResumeDocument
  - POST /api/parse endpoint accepting PDF uploads
affects: [03-pdf-ingestion-experience-bank, 04-ai-tailoring]

# Tech tracking
tech-stack:
  added: ["@anthropic-ai/sdk ^0.78.0"]
  patterns: ["Singleton AI client", "Structured output with JSON schema", "Parse-then-enrich pipeline", "TDD RED-GREEN for API routes"]

key-files:
  created:
    - src/lib/pdf/extractor.ts
    - src/lib/ai/client.ts
    - src/lib/ai/prompts/resume-parse.ts
    - src/lib/ai/enrichment.ts
    - src/app/api/parse/route.ts
    - src/__tests__/pdf-extractor.test.ts
    - src/__tests__/enrichment.test.ts
    - src/__tests__/parse-api.test.ts
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "Stable messages.create API with output_config.format for structured output (not beta API)"
  - "@vitest-environment node for API route tests (jsdom cannot handle multipart FormData)"
  - "Claude Sonnet (claude-sonnet-4-20250514) for cost-efficient resume parsing"

patterns-established:
  - "AI client singleton: getAnthropicClient() caches Anthropic instance"
  - "Parse-then-enrich: Claude returns minimal JSON, enrichment adds IDs/defaults/timestamps"
  - "API route tests use @vitest-environment node for proper Request/FormData support"

requirements-completed: [INPT-01]

# Metrics
duration: 7min
completed: 2026-03-09
---

# Phase 3 Plan 02: PDF Text Extraction + Claude Parsing Summary

**PDF text extraction pipeline with pdf-parse v1.1.1, Claude Sonnet structured output, and enrichment into valid ResumeDocument with 40 new tests**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-09T18:38:11Z
- **Completed:** 2026-03-09T18:44:45Z
- **Tasks:** 2
- **Files created:** 8

## Accomplishments
- PDF text extractor with image-based PDF detection and text normalization
- Anthropic SDK singleton client with environment-based API key
- System prompt and JSON schema for Claude structured output resume parsing
- Enrichment module that converts Claude parse output into valid ResumeDocument with generated IDs, visibility flags, order indices, and timestamps
- POST /api/parse endpoint handling file validation, extraction, Claude API call, and enrichment
- 40 new tests (16 extractor, 14 enrichment, 10 API route) all passing
- Full suite: 199 passing, 0 regressions

## Task Commits

Each task was committed atomically with TDD RED-GREEN:

1. **Task 1: PDF extractor and enrichment (TDD):**
   - `c24a264` (test) - RED: failing tests for PDF extractor and enrichment
   - `5febd52` (feat) - GREEN: implement PDF extractor, AI client, prompts, and enrichment modules

2. **Task 2: POST /api/parse route (TDD):**
   - `008b5ea` (test) - RED: failing tests for POST /api/parse route
   - `35bbeff` (feat) - GREEN: implement POST /api/parse endpoint with validation and Claude structured output

## Files Created/Modified
- `src/lib/pdf/extractor.ts` - PDF text extraction, image-based detection, text normalization
- `src/lib/ai/client.ts` - Anthropic SDK singleton with API key from env
- `src/lib/ai/prompts/resume-parse.ts` - System prompt and JSON schema for structured output
- `src/lib/ai/enrichment.ts` - Converts Claude parse result to full ResumeDocument
- `src/app/api/parse/route.ts` - POST endpoint for PDF upload and parsing
- `src/__tests__/pdf-extractor.test.ts` - 16 tests for extractor functions
- `src/__tests__/enrichment.test.ts` - 14 tests for enrichment module
- `src/__tests__/parse-api.test.ts` - 10 tests for API route (all error/success paths)
- `package.json` - Added @anthropic-ai/sdk dependency

## Decisions Made
- Used stable `messages.create` API with `output_config.format` (not beta API) for structured JSON output
- Added `@vitest-environment node` comment to parse-api tests because jsdom cannot properly handle multipart FormData on Request objects
- Claude Sonnet (claude-sonnet-4-20250514) selected for cost-efficient parsing per research recommendations

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] jsdom FormData incompatibility in API route tests**
- **Found during:** Task 2 (parse API test GREEN phase)
- **Issue:** jsdom environment does not support multipart FormData parsing on Request objects, causing all tests to get "Invalid form data" 400 responses
- **Fix:** Added `// @vitest-environment node` directive to parse-api.test.ts to use Node.js environment instead of jsdom for this test file
- **Files modified:** src/__tests__/parse-api.test.ts
- **Verification:** All 10 parse API tests pass in node environment
- **Committed in:** 35bbeff

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Minor test environment fix. No scope creep.

## Issues Encountered
None beyond the jsdom deviation described above.

## User Setup Required

**External services require manual configuration.** The Anthropic API key must be configured:

| Variable | Source |
|----------|--------|
| ANTHROPIC_API_KEY | [Anthropic Console -> API Keys](https://console.anthropic.com/settings/keys) |

Add to `.env.local`:
```
ANTHROPIC_API_KEY=sk-ant-...
```

## Next Phase Readiness
- PDF extraction and parsing pipeline complete, ready for 03-03 (Upload UI + Parse Review Flow)
- Enrichment module produces valid ResumeDocument that can be loaded directly into the Zustand store
- All modules export clean interfaces for consumption by the upload UI

---
*Phase: 03-pdf-ingestion-experience-bank*
*Completed: 2026-03-09*
