---
phase: 11-experience-bank-dedup-ai-enhancement
plan: 03
subsystem: ai
tags: [claude-sonnet, multi-persona, deep-analysis, promise-allsettled, zustand, tailoring]

# Dependency graph
requires:
  - phase: 10-dashboard-settings
    provides: "Per-user Anthropic client (getAnthropicClientForUser), auth helpers"
provides:
  - "4 persona system prompts (Recruiter, Hiring Manager, Domain Expert, ATS)"
  - "Synthesis prompt combining persona reviews"
  - "runDeepAnalysis parallel pipeline service"
  - "POST /api/deep-analysis route"
  - "DeepAnalysisToggle, DeepAnalysisStepper, DeepAnalysisInsights UI components"
  - "Tailoring store deep analysis state extensions"
  - "Tailor route deepAnalysisContext enrichment"
affects: [tailoring-pipeline, jd-page, editor-tailoring-flow]

# Tech tracking
tech-stack:
  added: []
  patterns: [multi-persona-parallel-ai, promise-allsettled-graceful-degradation]

key-files:
  created:
    - src/lib/ai/prompts/deep-analysis-personas.ts
    - src/lib/ai/prompts/deep-analysis-synthesis.ts
    - src/lib/ai/deep-analysis-service.ts
    - src/app/api/deep-analysis/route.ts
    - src/components/jd/deep-analysis-toggle.tsx
    - src/components/jd/deep-analysis-stepper.tsx
    - src/components/jd/deep-analysis-insights.tsx
    - src/__tests__/deep-analysis-service.test.ts
  modified:
    - src/lib/store/tailoring-store.ts
    - src/types/tailoring.ts
    - src/app/api/tailor/route.ts
    - src/lib/ai/tailoring-service.ts
    - src/app/(app)/jd/page.tsx

key-decisions:
  - "Promise.allSettled for persona calls: partial results usable if one persona fails"
  - "Custom toggle switch instead of importing Switch component (project has no Switch)"
  - "Deep analysis context prepended to tailor user message as section 0"

patterns-established:
  - "Multi-persona AI pipeline: parallel persona calls via Promise.allSettled + sequential synthesis"
  - "Stepper progress pattern: parallel steps shown sequentially for UX clarity"

requirements-completed: [AITL-01, AITL-02]

# Metrics
duration: 12min
completed: 2026-03-19
---

# Phase 11 Plan 03: Deep Analysis Multi-Persona Pipeline Summary

**4 parallel Claude Sonnet persona calls (Recruiter, Hiring Manager, Domain Expert, ATS) with synthesis, toggle/stepper/insights UI, and tailoring store integration**

## Performance

- **Duration:** 12 min
- **Started:** 2026-03-19T23:43:29Z
- **Completed:** 2026-03-19T23:55:58Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments
- 4 persona prompts producing structured JSON reviews with findings, suggestions, and scores
- Synthesis prompt combining persona reviews into prioritized improvements and perfect-version bullet rewrites
- runDeepAnalysis service with Promise.allSettled for graceful partial failure handling
- POST /api/deep-analysis route with auth, Zod validation, per-user Anthropic client
- DeepAnalysisToggle with custom switch above intensity selector on JD page
- DeepAnalysisStepper showing 5-step progress with spinner/checkmark/circle icons
- DeepAnalysisInsights collapsible panel with per-persona reviews, color-coded score badges, and synthesis
- Tailoring store extended with deepAnalysisEnabled, deepAnalysisResult, isRunningDeepAnalysis, deepAnalysisProgress
- Tailor route accepts optional deepAnalysisContext string, prepended to Claude user message
- deepAnalysis flag persisted in sessionStorage for editor to orchestrate calls
- 7 TDD tests passing (4 service + 3 API route)

## Task Commits

Each task was committed atomically:

1. **Task 1: Persona prompts, deep analysis service, API route, tests (TDD)** - `aa37c3a` (test: failing tests) + `65ab9fa` (feat: implementation)
2. **Task 2: UI components, store extensions, JD page integration** - `29cbac6` (feat)

## Files Created/Modified
- `src/lib/ai/prompts/deep-analysis-personas.ts` - 4 persona system prompts (Recruiter, Hiring Manager, Domain Expert, ATS)
- `src/lib/ai/prompts/deep-analysis-synthesis.ts` - Synthesis prompt combining persona reviews
- `src/lib/ai/deep-analysis-service.ts` - Parallel pipeline with Promise.allSettled + synthesis
- `src/app/api/deep-analysis/route.ts` - POST endpoint with auth, validation, per-user client
- `src/__tests__/deep-analysis-service.test.ts` - 7 tests (service + API route)
- `src/components/jd/deep-analysis-toggle.tsx` - Toggle switch card component
- `src/components/jd/deep-analysis-stepper.tsx` - 5-step progress indicator
- `src/components/jd/deep-analysis-insights.tsx` - Collapsible panel with persona findings
- `src/lib/store/tailoring-store.ts` - Added DeepAnalysisProgress type, 4 state fields, 4 action setters
- `src/types/tailoring.ts` - Added deepAnalysisContext to TailoringRequest
- `src/app/api/tailor/route.ts` - Added deepAnalysisContext to Zod schema and request pass-through
- `src/lib/ai/tailoring-service.ts` - Prepends deep analysis context to user message

## Decisions Made
- Used Promise.allSettled (not Promise.all) so partial persona results are usable if one fails
- Built custom toggle switch (44x24px rounded-full with sliding indicator) since the project has no Switch component
- Deep analysis context is prepended as a "## Deep Analysis Context" section at the top of the tailor user message, before the JD content
- The JD page sets the deepAnalysis flag in sessionStorage; the editor (not JD page) orchestrates the actual API calls

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- 11-04 ran in parallel and modified the JD page simultaneously. The linter merged both plans' changes successfully. The DeepAnalysisToggle import and deepAnalysis state were already present in the committed JD page from 11-04's integration.
- 3 pre-existing test failures (tailoring-prompts, compile-api, jd-analyzer) unrelated to this plan's changes.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Deep analysis pipeline is complete and ready for end-to-end testing
- Editor needs to orchestrate the call flow: when deepAnalysisEnabled, call /api/deep-analysis first, then pass synthesis result as deepAnalysisContext to /api/tailor
- The stepper and insights components are built but need to be wired into the editor's tailoring flow

---
*Phase: 11-experience-bank-dedup-ai-enhancement*
*Completed: 2026-03-19*
