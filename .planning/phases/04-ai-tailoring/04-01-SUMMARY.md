---
phase: 04-ai-tailoring
plan: 01
subsystem: database, ai, api
tags: [sqlite, drizzle, claude-haiku, zod, rest-api, job-description, keyword-extraction]

requires:
  - phase: 03-pdf-ingestion
    provides: "SQLite database with Drizzle ORM, experience bank repository pattern, Anthropic client singleton"
provides:
  - "JobDescription TypeScript types (JDAnalysis, JDRequirement, JDPriority, MatchScoreBreakdown)"
  - "jobDescriptions Drizzle schema table with JSON columns for keywords and analysis"
  - "jdRepository CRUD with analysis cache invalidation"
  - "Claude Haiku JD analysis pipeline with few-shot prompt and keyword extraction"
  - "6 REST API endpoints for JD CRUD and re-analysis"
  - "Zod validation schemas for JD input and updates"
affects: [04-ai-tailoring, 05-analysis-feedback]

tech-stack:
  added: [claude-haiku-4-5-20250315]
  patterns: [analysis-cache-invalidation, auto-analysis-on-create, jd-repository-pattern]

key-files:
  created:
    - src/types/job-description.ts
    - src/lib/db/jd-schema.ts
    - src/lib/db/jd-repository.ts
    - src/lib/ai/prompts/jd-analyze.ts
    - src/lib/ai/jd-analyzer.ts
    - src/app/api/jd/route.ts
    - src/app/api/jd/[id]/route.ts
    - src/app/api/jd/[id]/analyze/route.ts
    - src/__tests__/jd-repository.test.ts
    - src/__tests__/jd-analyzer.test.ts
    - src/__tests__/jd-api.test.ts
  modified:
    - src/lib/db/schema.ts
    - src/lib/db/index.ts

key-decisions:
  - "Claude Haiku for JD analysis -- cost-efficient extraction task at ~$0.005/call"
  - "Analysis cache invalidation on content or keyword change -- prevents stale analysis"
  - "Auto-analysis on JD create with graceful degradation -- analysis failure does not block JD creation"
  - "Few-shot examples in system prompt -- 2 examples for format adherence"
  - "Flat deduplicated keyword extraction -- lowercase, sorted, combining hard/soft skills and keywords"

patterns-established:
  - "jdRepository pattern: mirrors bankRepository with findAll, findById, create, update, archive, updateAnalysis"
  - "Analysis caching: store Claude output alongside source data, invalidate on content change"
  - "Prompt caching via cache_control: { type: 'ephemeral' } on system messages"

requirements-completed: [INPT-02, TAIL-02]

duration: 45min
completed: 2026-03-11
---

# Phase 4 Plan 01: JD Storage & Analysis Pipeline Summary

**SQLite-backed job description CRUD with Claude Haiku keyword extraction, analysis caching with automatic invalidation, and 6 REST API endpoints -- 52 new tests across 3 test files**

## Performance

- **Duration:** 45 min
- **Started:** 2026-03-11T18:20:37Z
- **Completed:** 2026-03-11T23:05:44Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments
- Full JD TypeScript type system covering JobDescription, JDAnalysis, JDRequirement, JDPriority, and MatchScoreBreakdown
- Drizzle ORM schema extension with jobDescriptions table (auto-created alongside experience_bank)
- Repository with CRUD + smart cache invalidation (analysis set to null when content or keywords change)
- Claude Haiku analysis pipeline with few-shot system prompt, prompt caching, and keyword extraction
- 6 API endpoints: POST/GET /api/jd, GET/PUT/DELETE /api/jd/[id], POST /api/jd/[id]/analyze
- Auto-analysis on JD creation with graceful degradation (JD still created if analysis fails)
- Comprehensive Zod validation for creation and update inputs

## Task Commits

Each task was committed atomically:

1. **Task 1: JD types, schema, repository, Zod validation** - `ab2acac` (feat)
2. **Task 2: JD analysis prompt and Claude Haiku integration** - `4f38f4f` (feat)
3. **Task 3: JD CRUD API routes** - `382cdf5` (feat)

## Files Created/Modified
- `src/types/job-description.ts` - TypeScript interfaces for JD domain (JobDescription, JDAnalysis, JDRequirement, JDPriority, IntensityLevel, MatchScoreBreakdown)
- `src/lib/db/schema.ts` - Extended with jobDescriptions Drizzle table
- `src/lib/db/index.ts` - Added job_descriptions table auto-creation SQL
- `src/lib/db/jd-schema.ts` - Zod schemas for JD validation (create, update, full)
- `src/lib/db/jd-repository.ts` - CRUD data access with cache invalidation logic
- `src/lib/ai/prompts/jd-analyze.ts` - System prompt with 2 few-shot examples and JSON schema
- `src/lib/ai/jd-analyzer.ts` - Claude Haiku analysis orchestration with keyword extraction
- `src/app/api/jd/route.ts` - POST (create + auto-analyze) and GET (list) endpoints
- `src/app/api/jd/[id]/route.ts` - GET, PUT, DELETE endpoints for single JD
- `src/app/api/jd/[id]/analyze/route.ts` - POST endpoint for re-analysis
- `src/__tests__/jd-repository.test.ts` - 25 tests for repository CRUD, cache invalidation, Zod
- `src/__tests__/jd-analyzer.test.ts` - 11 tests for analyzer with mocked Claude client
- `src/__tests__/jd-api.test.ts` - 16 tests for all 6 API endpoints

## Decisions Made
- Used Claude Haiku (claude-haiku-4-5-20250315) for JD analysis rather than Sonnet -- simple extraction task, cost-efficient at ~$0.005/call
- Analysis cache invalidation compares JSON-stringified keywords for change detection
- Auto-analysis on POST /api/jd with try/catch -- analysis failure returns JD without analysis (201, not 500)
- Keyword extraction lowercases and deduplicates across hardSkills, softSkills, and keywords arrays
- Prompt caching via cache_control: { type: 'ephemeral' } on system messages for cost optimization

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- JD storage and analysis pipeline complete, ready for 04-02 (Tailoring prompt templates + API)
- JDAnalysis types and MatchScoreBreakdown types ready for match score computation
- jdRepository available for tailoring flow to read JD + analysis

---
*Phase: 04-ai-tailoring*
*Completed: 2026-03-11*
