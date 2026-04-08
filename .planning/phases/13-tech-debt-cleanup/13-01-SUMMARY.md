---
phase: 13-tech-debt-cleanup
plan: 01
subsystem: infra, ui
tags: [middleware, auth-guard, accordion, next-js, edge-runtime]

requires:
  - phase: 06-auth-database
    provides: better-auth session cookies, getSessionCookie helper
provides:
  - Edge-compatible auth guard middleware redirecting unauthenticated users
  - Controlled Accordion in editor (no console warning)
  - TODO stubs for two-pass judge and JD-less analysis
affects: [auth, editor, ai-pipeline]

tech-stack:
  added: []
  patterns:
    - "Next.js middleware with config.matcher for route-group protection"
    - "Controlled Accordion with useEffect sync for dynamic sections"

key-files:
  created:
    - src/middleware.ts
  modified:
    - src/components/editor/section-list.tsx
    - src/lib/ai/prompts/deep-analysis-judge.ts
    - src/lib/ai/deep-analysis-service.ts

key-decisions:
  - "config.matcher targets (app) route patterns instead of broad negative lookahead"
  - "callbackURL param (not redirect) for auth redirect consistency"
  - "useEffect with sectionIds.join comma key for efficient change detection"

patterns-established:
  - "Middleware matcher: explicit route-group patterns over negative lookahead"

requirements-completed: [DEBT-AUTH-GUARD, DEBT-ORPHAN-ROUTES, DEBT-UI-POLISH]

duration: 2min
completed: 2026-04-08
---

# Phase 13 Plan 01: Tech Debt Cleanup Summary

**Edge auth guard middleware, orphaned route removal, controlled Accordion fix, and AI future-enhancement TODO stubs**

## Performance

- **Duration:** 2 min
- **Started:** 2026-04-08T17:41:43Z
- **Completed:** 2026-04-08T17:43:40Z
- **Tasks:** 2
- **Files modified:** 5 (1 created, 2 deleted, 2 modified + 2 TODO stubs)

## Accomplishments
- Auth guard middleware created at src/middleware.ts with Edge-compatible session cookie check
- Orphaned /api/resumes/tree and /api/resumes/[id]/children routes deleted
- Accordion controlled/uncontrolled console warning fixed with value + onValueChange
- TODO stubs added for two-pass judge pipeline and JD-less deep analysis

## Task Commits

Each task was committed atomically:

1. **Task 1: Auth guard middleware + orphaned route removal** - `14d3575` (feat)
2. **Task 2: Accordion controlled mode fix + future enhancement stubs** - `36b593a` (fix)

## Files Created/Modified
- `src/middleware.ts` - Edge-compatible auth guard with callbackURL redirect
- `src/app/api/resumes/tree/route.ts` - DELETED (orphaned, zero consumers)
- `src/app/api/resumes/[id]/children/route.ts` - DELETED (orphaned, zero consumers)
- `src/components/editor/section-list.tsx` - Controlled Accordion with useState + useEffect
- `src/lib/ai/prompts/deep-analysis-judge.ts` - TODO stub for two-pass judge
- `src/lib/ai/deep-analysis-service.ts` - TODO stub for JD-less analysis

## Decisions Made
- Used config.matcher with explicit (app) route patterns instead of the existing proxy.ts broad negative-lookahead matcher. More explicit, less likely to accidentally match future routes.
- Used callbackURL as the redirect search param (aligned with better-auth conventions).
- Used sectionIds.join(',') as useEffect dependency key for efficient array change detection without deep comparison.

## Deviations from Plan

None - plan executed exactly as written.

Note: src/proxy.ts still exists with overlapping auth logic but is dead code (never imported). Not deleted since the plan did not specify it and it is not blocking.

## Issues Encountered
- .next/dev/types/validator.ts had stale type references to deleted routes; resolved by clearing the Next.js dev type cache.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Auth guard active for all (app) routes
- Remaining tech debt (13-02) ready for execution

---
*Phase: 13-tech-debt-cleanup*
*Completed: 2026-04-08*
