---
phase: 08-resume-management
plan: 03
subsystem: editor, api, state
tags: [zustand, auto-save, debounce, lodash, next-dynamic-routes, beforeunload]

# Dependency graph
requires:
  - phase: 08-resume-management
    provides: resumes table, GET/PUT /api/resumes/[id] endpoints, resume-repository
provides:
  - useAutoSave hook with 2s debounced PUT to /api/resumes/[id]
  - SaveIndicator component showing Saving.../Saved/Error states
  - Dynamic /editor/[id] page loading resume from DB
  - /editor redirect to /resumes for old bookmarks
  - Zustand resume store as in-memory working copy (no localStorage persist)
  - beforeunload warning for pending saves
affects: [08-04]

# Tech tracking
tech-stack:
  added: []
  patterns: [useAutoSave hook with Zustand subscribe + lodash.debounce, getState() inside debounce to avoid stale closure]

key-files:
  created:
    - src/lib/hooks/use-auto-save.ts
    - src/components/editor/save-indicator.tsx
    - src/app/(app)/editor/[id]/page.tsx
  modified:
    - src/lib/store/resume-store.ts
    - src/app/(app)/editor/page.tsx
    - src/__tests__/store-migration.test.ts
    - src/__tests__/bank-seed.test.ts
    - src/__tests__/getting-started.test.ts

key-decisions:
  - "useResumeStore.subscribe() over useEffect for auto-save — subscribes to store changes directly, not React re-renders"
  - "getState() inside debounce callback — avoids stale closure pitfall (RESEARCH Pitfall 1)"
  - "initialized ref to skip initial setDocument — prevents auto-saving the mount fetch"
  - "Server component redirect for /editor — uses Next.js redirect() instead of client-side router.push"

patterns-established:
  - "Auto-save pattern: Zustand subscribe -> debounce -> getState() -> PUT API"
  - "Dynamic route with use() hook for Next.js 16 async params in client components"

requirements-completed: [RESM-02, RESM-03]

# Metrics
duration: 5min
completed: 2026-03-19
---

# Phase 8 Plan 3: Editor DB Integration Summary

**Dynamic /editor/[id] page with 2s debounced auto-save to DB, save indicator, and Zustand store migration from localStorage to in-memory**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-19T04:32:55Z
- **Completed:** 2026-03-19T04:38:27Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- useAutoSave hook watches Zustand store via subscribe(), debounces PUT requests, includes ATS score and beforeunload warning
- SaveIndicator renders subtle status text (Saving.../Saved/Error) for Google Docs-like feedback
- Zustand resume store stripped of persist middleware — now purely in-memory working copy
- Dynamic /editor/[id] page loads resume from DB, renders editor with auto-save, inline name editing
- Old /editor route redirects to /resumes via server-side redirect
- Loading skeleton and error state for the new dynamic editor page
- 3 test files updated for no-persist store behavior (store-migration, bank-seed, getting-started)

## Task Commits

Each task was committed atomically:

1. **Task 1: Auto-save hook, save indicator, and Zustand store migration** - `87b3096` (feat)
2. **Task 2: Dynamic /editor/[id] page and /editor redirect** - `0b00273` (feat)

## Files Created/Modified
- `src/lib/hooks/use-auto-save.ts` - Debounced auto-save hook with beforeunload, ATS score sync
- `src/components/editor/save-indicator.tsx` - Subtle save status indicator component
- `src/lib/store/resume-store.ts` - Removed persist middleware, temporal-only
- `src/app/(app)/editor/[id]/page.tsx` - Dynamic editor page loading from DB
- `src/app/(app)/editor/page.tsx` - Server-side redirect to /resumes
- `src/__tests__/store-migration.test.ts` - Updated for no-persist behavior
- `src/__tests__/bank-seed.test.ts` - Updated showSeedDialog test for in-memory store
- `src/__tests__/getting-started.test.ts` - Updated onboardingComplete test for in-memory store

## Decisions Made
- Used Zustand subscribe() instead of useEffect with document dependency for auto-save — subscribe() fires on store mutations directly, avoiding React re-render overhead
- Read state via getState() inside debounce callback instead of closure — prevents stale data being saved (RESEARCH Pitfall 1)
- Added initialized ref that skips the first document change (the mount fetch) — prevents saving default/sample state back to DB
- Server component redirect for /editor — Next.js redirect() is simpler and works without client-side JavaScript
- Inline editable resume name with onBlur save — keeps header clean while allowing quick renames

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated store-migration tests for no-persist store**
- **Found during:** Task 1 (Zustand store migration)
- **Issue:** store-migration.test.ts tested persist middleware behavior (version, migrate function) which no longer exists
- **Fix:** Rewrote tests to verify: no persist API on store, temporal still works, store initializes with sampleResume, setDocument works in-memory
- **Files modified:** src/__tests__/store-migration.test.ts
- **Verification:** All 4 new tests pass
- **Committed in:** 87b3096

**2. [Rule 1 - Bug] Updated bank-seed test for ephemeral showSeedDialog**
- **Found during:** Task 1 (Zustand store migration)
- **Issue:** Test checked localStorage for absence of showSeedDialog via resume-forge-storage key — localStorage persist no longer exists
- **Fix:** Simplified test to verify showSeedDialog is set in memory correctly
- **Files modified:** src/__tests__/bank-seed.test.ts
- **Verification:** All 12 bank-seed tests pass
- **Committed in:** 87b3096

**3. [Rule 1 - Bug] Updated getting-started test for in-memory onboardingComplete**
- **Found during:** Task 1 (Zustand store migration)
- **Issue:** Test verified onboardingComplete was in localStorage partialize — persist no longer exists
- **Fix:** Simplified test to verify in-memory state works correctly
- **Files modified:** src/__tests__/getting-started.test.ts
- **Verification:** All 8 getting-started tests pass
- **Committed in:** 87b3096

---

**Total deviations:** 3 auto-fixed (3 bug fixes in tests)
**Impact on plan:** All necessary corrections for tests that relied on removed persist middleware. No scope creep.

## Issues Encountered
None

## Deferred Items
- `/jd` page still navigates to `/editor` (not `/editor/[id]`) — tailoring flow will need update when /jd integrates with resume IDs

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Editor is fully DB-backed: loads from API on mount, auto-saves via debounced PUT
- Resume store is an in-memory working copy (no more localStorage persistence for document data)
- Ready for Plan 08-04 (editor tabs) which will add multi-resume tab management on top of /editor/[id]

## Self-Check: PASSED

All 8 created/modified files verified present. Both commit hashes verified in git log.

---
*Phase: 08-resume-management*
*Completed: 2026-03-19*
