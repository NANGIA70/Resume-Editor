---
phase: 11-experience-bank-dedup-ai-enhancement
plan: 01
subsystem: api, dedup
tags: [fuzzball, fuzzy-matching, dedup, zustand, sidebar-badge, experience-bank]

# Dependency graph
requires:
  - phase: 06-auth-database-foundation
    provides: bankRepository CRUD, requireAuth helper, userId scoping
provides:
  - DuplicatePair and BulletMatch types for dedup detection
  - detectDuplicates service with two-level fuzzy matching (entry + bullet)
  - POST /api/bank/dedup scan endpoint returning duplicate pairs
  - POST /api/bank/merge endpoint creating canonical entry and archiving sources
  - useDedupStore Zustand store for dedup state management
  - Sidebar amber badge showing duplicate count on Experience Bank nav
affects: [11-02-dedup-review-ui]

# Tech tracking
tech-stack:
  added: [fuzzball]
  patterns: [two-level-fuzzy-matching, category-pregrouping, greedy-bullet-matching]

key-files:
  created:
    - src/lib/dedup/dedup-types.ts
    - src/lib/dedup/dedup-service.ts
    - src/app/api/bank/dedup/route.ts
    - src/app/api/bank/merge/route.ts
    - src/lib/store/dedup-store.ts
    - src/__tests__/dedup-service.test.ts
  modified:
    - src/components/app-sidebar.tsx
    - package.json

key-decisions:
  - "fuzzball token_set_ratio for entry-level matching (order-insensitive comparison)"
  - "Greedy best-match for bullet pairing (prevents double-matching)"
  - "Category pre-grouping to avoid false cross-type positives"
  - "Ephemeral Zustand store (not persisted) for dedup state"

patterns-established:
  - "Two-level dedup: entry signature comparison first, then bullet-level matching"
  - "Server-side only fuzzball import pattern (not bundled to client)"

requirements-completed: [EXPB-01]

# Metrics
duration: 5min
completed: 2026-03-19
---

# Phase 11 Plan 01: Dedup Detection Backend Summary

**Fuzzy dedup detection with fuzzball (entry + bullet matching), scan/merge API routes, Zustand dedup store, and sidebar amber badge**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-19T23:43:10Z
- **Completed:** 2026-03-19T23:48:14Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Installed fuzzball and built two-level fuzzy matching (entry signatures via token_set_ratio >= 80, bullets via ratio >= 70)
- Created POST /api/bank/dedup scan endpoint and POST /api/bank/merge endpoint with Zod validation
- Built ephemeral Zustand dedup store with scan, resolve, and clear actions
- Integrated amber SidebarMenuBadge on Experience Bank nav item showing duplicate count
- TDD test suite with 9 passing tests covering all dedup detection behaviors

## Task Commits

Each task was committed atomically:

1. **Task 1: Install fuzzball, create dedup types, service, and tests** - `a88ab61` (feat, TDD RED->GREEN)
2. **Task 2: Create dedup/merge API routes, dedup store, and sidebar badge** - `d3fc9af` (feat)

## Files Created/Modified
- `src/lib/dedup/dedup-types.ts` - DuplicatePair, BulletMatch, MergeDecision, MergeRequest types
- `src/lib/dedup/dedup-service.ts` - detectDuplicates and matchBullets with fuzzball
- `src/__tests__/dedup-service.test.ts` - 9 tests for dedup detection behaviors
- `src/app/api/bank/dedup/route.ts` - POST endpoint scanning entries for duplicates
- `src/app/api/bank/merge/route.ts` - POST endpoint merging two entries into canonical
- `src/lib/store/dedup-store.ts` - Zustand store for dedup pairs, count, scanning state
- `src/components/app-sidebar.tsx` - Added SidebarMenuBadge with amber count for Experience Bank
- `package.json` - Added fuzzball dependency

## Decisions Made
- Used fuzzball token_set_ratio for entry-level matching (order-insensitive, handles "Acme Corp" vs "Acme Corporation")
- Greedy best-match algorithm for bullet pairing to prevent double-matching of B bullets
- Category pre-grouping ensures job entries only compared with job entries (no cross-type false positives)
- Entry threshold 80%, bullet threshold 70% based on research recommendations
- Ephemeral Zustand store (not persisted) since dedup scan results are transient

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- vitest does not support -x flag (was in verification command); used bare `npx vitest run` instead
- Pre-existing test failures in 4 unrelated test files (compile-api, deep-analysis-service, jd-analyzer, tailoring-prompts) — not caused by this plan's changes

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Dedup detection backend fully operational
- Types, service, API routes, and store ready for the dedup review UI (Plan 11-02)
- Sidebar badge provides persistent visibility of duplicate count

## Self-Check: PASSED

All 6 created files exist. Both commit hashes verified. 9/9 dedup tests pass.

---
*Phase: 11-experience-bank-dedup-ai-enhancement*
*Completed: 2026-03-19*
