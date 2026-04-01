---
phase: 12-resume-lineage-tree
plan: 04
subsystem: ui
tags: [diff, comparison, cherry-pick, zustand, react-resizable-panels, word-diff]

requires:
  - phase: 12-resume-lineage-tree
    provides: "lineage schema, diff-engine base (computeBulletDiff), lineage types (BulletComparison)"
provides:
  - "diffResumeDocuments for full document-level diff with bullet matching"
  - "classifyBulletChange for word-change status classification"
  - "Comparison Zustand store with load, cherry-pick, clear"
  - "/compare page with side-by-side diff, word highlighting, cherry-pick"
affects: [resume-lineage-tree, editor, lineage]

tech-stack:
  added: []
  patterns: [proportional-scroll-sync, bullet-id-then-text-matching, word-level-diff-highlighting]

key-files:
  created:
    - src/lib/store/comparison-store.ts
    - src/app/(app)/compare/page.tsx
    - src/components/compare/diff-panel.tsx
    - src/components/compare/bullet-diff.tsx
    - src/components/compare/cherry-pick-button.tsx
  modified:
    - src/lib/ai/diff-engine.ts
    - src/__tests__/diff-engine.test.ts

key-decisions:
  - "Bullet matching: ID-first then text similarity (>30% threshold)"
  - "Unified diff content rendered in both panels for scroll alignment"
  - "Proportional scroll sync via scrollTop ratio"

patterns-established:
  - "Bullet matching: match by ID first, fall back to text similarity score"
  - "Scroll sync: proportional ratio between scrollTop/scrollHeight of both containers"

requirements-completed: [LINEAGE-DIFF]

duration: 7min
completed: 2026-04-01
---

# Phase 12 Plan 04: Diff View and Cherry-Pick Summary

**Side-by-side resume comparison with word-level diff highlighting, bullet matching by ID + text similarity, and bidirectional cherry-pick**

## Performance

- **Duration:** 7 min
- **Started:** 2026-04-01T17:31:07Z
- **Completed:** 2026-04-01T17:38:00Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Extended diff engine with classifyBulletChange and diffResumeDocuments (section/entry/bullet matching)
- Built comparison Zustand store with document loading, diff computation, and cherry-pick with API persistence
- Created /compare page with resizable side-by-side panels, word-level highlighting, and proportional scroll sync
- All 27 diff-engine tests pass including 8 new diffResumeDocuments tests and 7 classifyBulletChange tests

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend diff engine + comparison store** - `0cb25e4` (feat) [TDD: tests pre-written, GREEN implemented]
2. **Task 2: Compare page UI with scroll sync and cherry-pick** - `cdf9605` (feat)

## Files Created/Modified
- `src/lib/ai/diff-engine.ts` - Added classifyBulletChange, diffResumeDocuments with section/entry/bullet matching
- `src/lib/store/comparison-store.ts` - Zustand store for left/right docs, diffs, cherry-pick actions
- `src/app/(app)/compare/page.tsx` - Compare page with query params, loading/error/empty states
- `src/components/compare/diff-panel.tsx` - Two-panel resizable layout with scroll sync and summary stats
- `src/components/compare/bullet-diff.tsx` - Word-level highlighted diff rows with status-based coloring
- `src/components/compare/cherry-pick-button.tsx` - Hover-visible arrow buttons for bidirectional copy
- `src/__tests__/diff-engine.test.ts` - 15 new tests for classifyBulletChange and diffResumeDocuments

## Decisions Made
- Bullet matching uses ID-first strategy, falling back to text similarity with a 30% threshold to avoid false matches
- Unified diff content rendered in both panels ensures scroll alignment stays consistent
- Proportional scroll sync via scrollTop/scrollHeight ratio handles different-height panels

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Pre-existing test failure in jd-analyzer.test.ts (expects old model version string) - logged to deferred-items.md, not related to this plan

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Compare page fully functional at /compare?left=X&right=Y
- Cherry-pick updates target resume via API and recomputes diff
- Ready for Plan 05 (cover letter post-tailoring flow)

---
*Phase: 12-resume-lineage-tree*
*Completed: 2026-04-01*
