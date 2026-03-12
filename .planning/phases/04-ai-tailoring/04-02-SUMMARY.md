---
phase: 04-ai-tailoring
plan: 02
subsystem: ai
tags: [claude, tailoring, prompts, structured-output, anti-hallucination, sonnet]

requires:
  - phase: 04-01
    provides: JD types (JDAnalysis, IntensityLevel), AI client, prompt pattern
provides:
  - TailoringResult, BulletSuggestion, SwapSuggestion types
  - Four intensity-level prompt templates (keyword, minor, balanced, restart)
  - Tailoring service with Claude Sonnet orchestration
  - Post-processing validator catching hallucinations and scope violations
  - POST /api/tailor endpoint with Zod validation
affects: [04-03, 04-04, 04-05, 04-06, 04-07]

tech-stack:
  added: []
  patterns:
    - "Intensity-level prompt routing (separate prompt per level, not parameterized)"
    - "Anti-hallucination sourceId attribution on all generated content"
    - "Post-processing validation with error stripping (invalid suggestions removed, not rejected)"
    - "Data-first prompt ordering (JD -> resume -> bank -> instructions)"

key-files:
  created:
    - src/types/tailoring.ts
    - src/lib/ai/prompts/tailor-keyword.ts
    - src/lib/ai/prompts/tailor-minor.ts
    - src/lib/ai/prompts/tailor-balanced.ts
    - src/lib/ai/prompts/tailor-restart.ts
    - src/lib/ai/tailoring-service.ts
    - src/lib/ai/tailoring-validator.ts
    - src/app/api/tailor/route.ts
    - src/__tests__/tailoring-prompts.test.ts
    - src/__tests__/tailoring-validator.test.ts
    - src/__tests__/tailor-api.test.ts
  modified: []

key-decisions:
  - "Claude Sonnet (claude-sonnet-4-20250514) for all tailoring, not Haiku or Opus"
  - "Separate prompt files per intensity level with distinct scope/authority/constraints"
  - "Post-processing validator strips invalid suggestions rather than rejecting entire result"
  - "sourceId required on all generated content for anti-hallucination traceability"
  - "4096 max_tokens for keyword/minor, 8192 for balanced/restart"

patterns-established:
  - "Intensity-level routing: map intensity to prompt template + JSON schema + max_tokens"
  - "Validation-then-strip: validate AI output, remove invalid entries, return valid subset with warnings"
  - "Few-shot examples in every prompt (2 for keyword/minor, 3 for balanced/restart)"

requirements-completed: [TAIL-01, TAIL-03]

duration: 8min
completed: 2026-03-12
---

# Phase 4 Plan 02: Tailoring Prompt Templates + API Summary

**Four intensity-level Claude Sonnet prompt templates with anti-hallucination constraints, post-processing validator, and POST /api/tailor endpoint -- 77 new tests**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-12T00:44:17Z
- **Completed:** 2026-03-12T00:51:59Z
- **Tasks:** 2
- **Files created:** 11

## Accomplishments
- Defined TailoringResult, BulletSuggestion, SwapSuggestion, and TailoringRequest types with JSON schema for Claude structured output
- Built four distinct prompt templates (keyword, minor, balanced, restart) each with unique scope, authority, constraints, anti-hallucination rules, and few-shot examples
- Created tailoring service that routes to correct prompt by intensity level, calls Claude Sonnet, and validates output
- Built post-processing validator catching hallucinated IDs, out-of-scope actions, and missing source attribution
- Created POST /api/tailor endpoint with full Zod validation and error handling (400/502/500)

## Task Commits

Each task was committed atomically:

1. **Task 1: Define tailoring types and build 4 prompt templates** - `cdf1e44` (feat)
2. **Task 2: Build tailoring service, validator, and /api/tailor endpoint** - `69f31d4` (feat)

## Files Created/Modified
- `src/types/tailoring.ts` - TailoringResult, BulletSuggestion, SwapSuggestion, TailoringRequest interfaces + JSON schema
- `src/lib/ai/prompts/tailor-keyword.ts` - Level 1: keyword alignment (rewrite/keep only, no structural changes)
- `src/lib/ai/prompts/tailor-minor.ts` - Level 2: minor tweaks (bullet rewrite/consolidate/split, no entry changes)
- `src/lib/ai/prompts/tailor-balanced.ts` - Level 3: balanced restructure (full rewrite + swap suggestions, sourceId required)
- `src/lib/ai/prompts/tailor-restart.ts` - Level 4: guided rebuild (bank entries as source, section skeleton preserved)
- `src/lib/ai/tailoring-service.ts` - Orchestrates Claude Sonnet calls with intensity-level routing
- `src/lib/ai/tailoring-validator.ts` - Post-processing validation catching scope violations and hallucinations
- `src/app/api/tailor/route.ts` - POST endpoint with Zod validation, 400/502/500 error handling
- `src/__tests__/tailoring-prompts.test.ts` - 48 tests for prompt structure, anti-hallucination, scope enforcement
- `src/__tests__/tailoring-validator.test.ts` - 20 tests for validator (structural, scope, swap validation)
- `src/__tests__/tailor-api.test.ts` - 9 tests for API route (happy path, validation errors, Claude failures)

## Decisions Made
- Used Claude Sonnet (claude-sonnet-4-20250514) for all tailoring calls -- sufficient quality at lower cost than Opus
- Each intensity level gets its own prompt file with distinct scope/authority/constraints rather than parameterized templates
- Post-processing validator strips invalid suggestions rather than rejecting the entire result (graceful degradation)
- sourceId is required on all "add" actions at balanced/restart levels for anti-hallucination traceability
- Data-first prompt ordering: JD content at top, instructions at bottom (matches Anthropic best practices)
- 4096 max_tokens for keyword/minor (smaller output), 8192 for balanced/restart (more extensive changes)
- Prompt caching enabled on system prompts via cache_control: ephemeral for cost savings

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Tailoring types and service ready for consumption by diff/annotation engine (04-04)
- API endpoint ready for UI integration (04-05)
- Validator ready for match score integration (04-03 provides client-side scoring)
- Ready for 04-03 (Bank pre-filtering + swap logic, executing in parallel)

---
*Phase: 04-ai-tailoring*
*Completed: 2026-03-12*
