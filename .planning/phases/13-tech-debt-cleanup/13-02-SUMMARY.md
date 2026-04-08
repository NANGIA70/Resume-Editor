---
phase: 13-tech-debt-cleanup
plan: 02
subsystem: ui
tags: [cover-letters, sidebar, view-toggle, lineage, card-grid]

# Dependency graph
requires:
  - phase: 12-resume-lineage-tree
    provides: "Cover letter CRUD API routes, buildTree, TreeNode, lineage types"
  - phase: 11-experience-bank
    provides: "Cover letter generation + latexContent storage"
provides:
  - "Cover letters list page consuming existing CRUD API"
  - "Sidebar Cover Letters nav item"
  - "Grid/lineage view toggle on resumes page"
affects: [cover-letter-ui, resumes-page, sidebar-navigation]

# Tech tracking
tech-stack:
  added: []
  patterns: [view-mode-toggle-localStorage, optimistic-delete-with-refetch-revert]

key-files:
  created:
    - src/app/(app)/cover-letters/page.tsx
  modified:
    - src/components/app-sidebar.tsx
    - src/app/(app)/resumes/page.tsx

key-decisions:
  - "Used formatRelativeDate from project utils instead of date-fns (not installed)"
  - "Lineage view uses indented list with depth-based margin, not full React Flow"

patterns-established:
  - "View mode toggle: segmented button group with localStorage persistence"

requirements-completed: [DEBT-CL-PERSIST, DEBT-VIEW-TOGGLE]

# Metrics
duration: 4min
completed: 2026-04-08
---

# Phase 13 Plan 02: Cover Letter UI + Resumes View Toggle Summary

**Cover letters list page wired to existing CRUD API with card grid, delete, PDF download; resumes page gains grid/lineage toggle persisted to localStorage**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-08T17:41:42Z
- **Completed:** 2026-04-08T17:45:26Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Cover letters page displays all user cover letters in a card grid with format badges, linked resume names, and relative dates
- Delete with confirmation dialog and optimistic removal; PDF download via /api/compile for cover letters with latexContent
- Sidebar navigation includes "Cover Letters" between Lineage and Applications with Mail icon
- Resumes page has segmented Grid/Lineage toggle; lineage view shows indented hierarchical list with ATS score badges
- View mode persists in localStorage across page navigation

## Task Commits

Each task was committed atomically:

1. **Task 1: Cover letters list page + sidebar nav** - `7e7a21d` (feat)
2. **Task 2: Grid/lineage view toggle on /resumes** - `731151c` (feat)

## Files Created/Modified
- `src/app/(app)/cover-letters/page.tsx` - Cover letters list page with card grid, delete, PDF download
- `src/components/app-sidebar.tsx` - Added Cover Letters nav item with Mail icon
- `src/app/(app)/resumes/page.tsx` - Added grid/lineage view toggle with localStorage persistence

## Decisions Made
- Used `formatRelativeDate` from `@/lib/utils` instead of `date-fns` (not installed in project); consistent with all other pages
- Lineage view renders an indented list (depth-based margin) rather than full React Flow to keep the embedded toggle lightweight
- Cover letter PDF download reuses existing `/api/compile` route by passing `latexContent` as `rawLatex` in a minimal document wrapper

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Replaced date-fns with project's formatRelativeDate**
- **Found during:** Task 1 (Cover letters list page)
- **Issue:** Plan specified `formatDistanceToNow` from `date-fns`, but `date-fns` is not installed in the project
- **Fix:** Used `formatRelativeDate` from `@/lib/utils`, which is the standard date formatting function used across all pages
- **Files modified:** src/app/(app)/cover-letters/page.tsx
- **Verification:** `npx tsc --noEmit` passes
- **Committed in:** 7e7a21d (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Auto-fix was necessary to avoid adding an unnecessary dependency. Consistent with project conventions.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Cover letters now have a dedicated UI page consuming the previously orphaned CRUD API
- Resumes page view toggle provides a quick hierarchy view without navigating to the full lineage page
- All existing functionality unchanged

## Self-Check: PASSED

- FOUND: src/app/(app)/cover-letters/page.tsx
- FOUND: 7e7a21d (task 1 commit confirmed at creation)
- FOUND: 731151c (task 2 commit confirmed at creation)

---
*Phase: 13-tech-debt-cleanup*
*Completed: 2026-04-08*
