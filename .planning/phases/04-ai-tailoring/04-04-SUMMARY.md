---
phase: 04-ai-tailoring
plan: 04
subsystem: ai
tags: [jsdiff, diff, zustand, state-management, accept-reject]

# Dependency graph
requires:
  - phase: 04-ai-tailoring (04-02)
    provides: Tailoring types (BulletSuggestion, SwapSuggestion, TailoringResult)
  - phase: 04-ai-tailoring (04-03)
    provides: Match score computation and bank pre-filtering
provides:
  - Word-level diff engine for inline change highlighting
  - Line-level LaTeX diff for power user toggle
  - Suggestion applier for safe document mutation (apply/revert)
  - Tailoring Zustand store managing full accept/reject lifecycle
affects: [04-05, 04-06, 04-07]

# Tech tracking
tech-stack:
  added: [diff (jsdiff)]
  patterns: [separate Zustand store for ephemeral state, suggestion key pattern (sectionId:entryId:bulletId)]

key-files:
  created:
    - src/lib/ai/diff-engine.ts
    - src/lib/ai/suggestion-applier.ts
    - src/lib/store/tailoring-store.ts
    - src/__tests__/diff-engine.test.ts
    - src/__tests__/suggestion-applier.test.ts
    - src/__tests__/tailoring-store.test.ts
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "Separate Zustand store (useTailoringStore) for ephemeral tailoring state -- not persisted to localStorage"
  - "Suggestion key pattern sectionId:entryId:bulletId for unique identification in decision map"
  - "structuredClone for immutable document mutations in suggestion applier"
  - "Soft remove (visible=false) for remove actions, preserving bullet for revert"
  - "String.replace for rawLatex text replacement with graceful no-op fallback"

patterns-established:
  - "Separate ephemeral Zustand store pattern: no persist middleware, clearTailoring resets to initialState"
  - "Suggestion applier pattern: deep clone -> find target -> mutate -> validate with Zod schema -> return"
  - "Cross-store communication: tailoring store calls useResumeStore.getState() for document updates"

requirements-completed: [TAIL-05]

# Metrics
duration: 6min
completed: 2026-03-12
---

# Phase 4 Plan 04: Diff/Annotation Engine + Suggestion State Summary

**Word-level diff engine with jsdiff, immutable suggestion applier for all 4 action types, and separate tailoring Zustand store managing the full accept/reject lifecycle with cross-store resume document integration**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-12T00:55:21Z
- **Completed:** 2026-03-12T01:01:14Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments
- Built word-level diff engine using jsdiff's diffWords for inline red/green highlighting
- Built line-level LaTeX diff using diffLines for power user toggle
- Created immutable suggestion applier handling rewrite/add/remove/keep actions with Zod validation
- Built separate tailoring Zustand store with full accept/reject lifecycle, batch operations, and cross-store integration
- 44 new tests across 3 test files, all passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Install jsdiff and build diff engine** - `0e98ac9` (feat)
2. **Task 2: Build suggestion applier** - `7c45799` (feat)
3. **Task 3: Build tailoring Zustand store** - `d95af2f` (feat)

## Files Created/Modified
- `src/lib/ai/diff-engine.ts` - Word-level and line-level diff computation using jsdiff
- `src/lib/ai/suggestion-applier.ts` - Apply/revert suggestions to ResumeDocument with validation
- `src/lib/store/tailoring-store.ts` - Separate Zustand store for ephemeral tailoring state
- `src/__tests__/diff-engine.test.ts` - 12 tests for diff engine (word + line level)
- `src/__tests__/suggestion-applier.test.ts` - 16 tests for suggestion applier (all actions + revert + batch)
- `src/__tests__/tailoring-store.test.ts` - 16 tests for tailoring store (lifecycle + batch ops)
- `package.json` - Added diff and @types/diff dependencies
- `package-lock.json` - Lock file update

## Decisions Made
- Used separate Zustand store (useTailoringStore) for tailoring state, not mixed into resume store -- ephemeral state that resets on reload
- Suggestion key pattern: `sectionId:entryId:bulletId` for unique identification in the decisions map
- structuredClone for immutable document mutations in the suggestion applier
- Soft remove via visible=false for remove actions, preserving bullet data for revert
- String.replace for rawLatex replacement with graceful no-op when original text not found in raw source

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed test expectation for diffWords tokenization of special characters**
- **Found during:** Task 1 (diff engine tests)
- **Issue:** Test expected `75%` as a single token in added text, but diffWords treats `%` as part of word boundaries differently
- **Fix:** Updated test to assert on `75` and `Python` separately, matching actual diffWords behavior
- **Files modified:** src/__tests__/diff-engine.test.ts
- **Verification:** All 12 diff engine tests pass
- **Committed in:** 0e98ac9 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Minor test expectation adjustment. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Diff engine, suggestion applier, and tailoring store ready for UI integration
- Plan 04-05 (JD input UI + tailoring flow UI) executing in parallel
- Ready for 04-06 (Match score UI + inline diff UI) which consumes all 3 modules built here

---
*Phase: 04-ai-tailoring*
*Completed: 2026-03-12*
