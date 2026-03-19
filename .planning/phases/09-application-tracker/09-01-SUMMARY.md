---
phase: 09-application-tracker
plan: 01
subsystem: database, api, state
tags: [drizzle, sqlite, zustand, zod, nanoid, kanban, crud, timeline]

# Dependency graph
requires:
  - phase: 06-auth-database
    provides: "Drizzle ORM, SQLite, auth helpers, userId scoping pattern"
  - phase: 08-resume-management
    provides: "Repository pattern, API route pattern, Zustand store pattern"
provides:
  - "applications and applicationEvents database tables"
  - "applicationRepository with userId-scoped CRUD, status transitions, timeline events"
  - "4 authenticated API route files (list/create/read/update/delete/status/events)"
  - "Zod validation schemas for all inputs"
  - "useApplicationStore Zustand store with optimistic updates and board state"
  - "APPLICATION_STATUSES constant and ApplicationStatus type"
affects: [09-02-kanban-board, 09-03-crud-dialogs, 09-04-ai-match]

# Tech tracking
tech-stack:
  added: []
  patterns: [application-timeline-events, optimistic-kanban-moves, status-enum-constant]

key-files:
  created:
    - src/lib/db/application-repository.ts
    - src/lib/db/application-schema.ts
    - src/lib/store/application-store.ts
    - src/app/api/applications/route.ts
    - src/app/api/applications/[id]/route.ts
    - src/app/api/applications/[id]/status/route.ts
    - src/app/api/applications/[id]/events/route.ts
    - src/__tests__/application-repository.test.ts
    - drizzle/0002_tan_wolfpack.sql
  modified:
    - src/lib/db/schema.ts

key-decisions:
  - "z.input for CreateApplicationInput since status has default"
  - "Hard-delete applications with manual cascade to events"
  - "Timeline events use editable occurredAt plus immutable createdAt"

patterns-established:
  - "Application timeline: every status change creates an applicationEvent"
  - "Optimistic board moves: local state updates immediately, full refetch on failure"
  - "getApplicationsByStatus computed helper groups and sorts by sortOrder"

requirements-completed: [APPL-01, APPL-02, APPL-03, APPL-04]

# Metrics
duration: 5min
completed: 2026-03-19
---

# Phase 09 Plan 01: Application Tracker Backend Summary

**Applications/events tables, userId-scoped repository with timeline tracking, 4 authenticated API routes, and Zustand board store with optimistic updates**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-19T18:07:25Z
- **Completed:** 2026-03-19T18:12:27Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Applications and applicationEvents tables with Drizzle migration applied
- Full repository with CRUD, status transitions that auto-create timeline events, and event date editing
- 4 API route files (8 HTTP handlers) all authenticated via requireAuth()
- Zustand store with optimistic CRUD, kanban column grouping, and drawer state
- 31 tests covering all repository behaviors

## Task Commits

Each task was committed atomically:

1. **Task 1: Database schema, migration, repository, and Zod schemas** (TDD)
   - `47cd08a` (test: add failing tests for application repository)
   - `26f735d` (feat: implement application repository with CRUD, status transitions, timeline events)
2. **Task 2: API routes and Zustand store** - `fa54fe0` (feat)

## Files Created/Modified
- `src/lib/db/schema.ts` - Added applications + applicationEvents tables, APPLICATION_STATUSES constant
- `src/lib/db/application-repository.ts` - CRUD + status + timeline methods, all userId-scoped
- `src/lib/db/application-schema.ts` - Zod schemas for create/update/status/eventDate
- `src/lib/store/application-store.ts` - Zustand store with optimistic updates and board state
- `src/app/api/applications/route.ts` - GET (list) and POST (create) endpoints
- `src/app/api/applications/[id]/route.ts` - GET, PUT, DELETE for single application
- `src/app/api/applications/[id]/status/route.ts` - PATCH for status change with timeline event
- `src/app/api/applications/[id]/events/route.ts` - GET timeline events, PUT to edit event date
- `src/__tests__/application-repository.test.ts` - 31 test cases for repository operations
- `drizzle/0002_tan_wolfpack.sql` - Migration for applications + application_events tables

## Decisions Made
- Used `z.input` instead of `z.infer` for `CreateApplicationInput` since `status` has a `.default('saved')` -- `z.infer` gives the output type where status is always present, but callers should be able to omit it
- Hard-delete applications with manual cascade to events (SQLite FK cascade not always reliable)
- Timeline events have separate `occurredAt` (editable by user) and `createdAt` (immutable system timestamp) for audit trail integrity

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed CreateApplicationInput type for Zod default field**
- **Found during:** Task 2 (TypeScript compile check)
- **Issue:** `z.infer` gave output type where `status` is always present, but input should allow omitting status (Zod default fills it)
- **Fix:** Changed to `z.input<typeof createApplicationSchema>` for the input type
- **Files modified:** src/lib/db/application-schema.ts
- **Verification:** TypeScript compiles without errors in all new files
- **Committed in:** fa54fe0 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Necessary for correct TypeScript types. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All data contracts ready for kanban board UI (Plan 02)
- useApplicationStore provides all state management the board needs
- getApplicationsByStatus returns columns grouped by the 6 statuses
- API routes handle all CRUD that dialogs (Plan 03) will need

## Self-Check: PASSED

All 11 files verified present. All 3 commits verified in git log.

---
*Phase: 09-application-tracker*
*Completed: 2026-03-19*
