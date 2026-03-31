---
phase: 12-resume-lineage-tree
plan: 02
subsystem: api, ui, state
tags: [clone, tailoring, lineage, breadcrumb, zustand, next-api, cover-letter]

# Dependency graph
requires:
  - phase: 12-resume-lineage-tree
    provides: parentResumeId/sourceJdId columns, cloneForTailoring, findChildren, cover-letter-repository
provides:
  - POST /api/resumes/[id]/clone endpoint for clone-on-tailor
  - GET /api/resumes/tree endpoint with childCounts map
  - GET /api/resumes/[id]/children endpoint
  - Cover letter CRUD API routes (POST/GET/PUT/DELETE)
  - Clone-on-tailor flow in tailoring store (cloneForTailoring, cancelClone)
  - Parent breadcrumb component for child resumes
  - Editor auto-switch to child tab after clone
affects: [12-03, 12-04, 12-05, tree-visualization, diff-view, cover-letter-flow]

# Tech tracking
tech-stack:
  added: []
  patterns: [clone-then-navigate via sessionStorage handoff, parent breadcrumb for lineage context]

key-files:
  created:
    - src/app/api/resumes/[id]/clone/route.ts
    - src/app/api/resumes/tree/route.ts
    - src/app/api/resumes/[id]/children/route.ts
    - src/app/api/cover-letters/route.ts
    - src/app/api/cover-letters/[id]/route.ts
    - src/components/editor/parent-breadcrumb.tsx
  modified:
    - src/lib/store/tailoring-store.ts
    - src/app/(app)/editor/[id]/page.tsx
    - src/app/(app)/jd/page.tsx

key-decisions:
  - "Clone-then-navigate pattern: clone creates child, stores pendingTailoringChild in sessionStorage, navigates to child editor which picks up tailoring state"
  - "Fallback to in-place tailoring if clone fails (API unavailable, network error)"
  - "Child auto-delete on clearTailoring if no suggestions were generated"

patterns-established:
  - "sessionStorage handoff between parent and child editor pages for clone-on-tailor"
  - "startTailoringFlow extracted as shared function for deep analysis and standard paths"

requirements-completed: [LINEAGE-CLONE, LINEAGE-EDITOR-CONTEXT]

# Metrics
duration: 6min
completed: 2026-03-31
---

# Phase 12 Plan 02: Clone-on-Tailor Flow & API Routes Summary

**5 API routes (clone/tree/children/cover-letter CRUD), clone-on-tailor Zustand flow with child auto-naming from JD company+role, and parent breadcrumb in editor**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-31T23:39:20Z
- **Completed:** 2026-03-31T23:45:10Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- 5 new API route files: clone (POST), tree (GET with childCounts), children (GET), cover letters list+create, cover letter CRUD
- Clone-on-tailor flow: tailoring store gains cloneForTailoring and cancelClone actions; editor clones parent, opens child in new tab, starts tailoring on child
- Auto-naming: child resume named "{rootAncestorName} -- {companyName} {roleTitle}" from JD metadata
- Parent breadcrumb: "Tailored from: [Parent Name]" with click-to-open-parent for child resumes
- startTailoringFlow helper extracted to reduce duplication between deep analysis and standard paths

## Task Commits

Each task was committed atomically:

1. **Task 1: API routes for clone, tree, children, and cover letters** - `90e6315` (feat)
2. **Task 2: Clone-on-tailor flow + editor parent breadcrumb** - `f7467d2` (feat)

## Files Created/Modified
- `src/app/api/resumes/[id]/clone/route.ts` - POST clone for tailoring with Zod validation
- `src/app/api/resumes/tree/route.ts` - GET flat resume list with childCounts map
- `src/app/api/resumes/[id]/children/route.ts` - GET direct children of a resume
- `src/app/api/cover-letters/route.ts` - GET (filterable by resumeId) and POST for cover letters
- `src/app/api/cover-letters/[id]/route.ts` - GET/PUT/DELETE single cover letter
- `src/components/editor/parent-breadcrumb.tsx` - Breadcrumb link to parent resume with GitFork icon
- `src/lib/store/tailoring-store.ts` - Added childResumeId/childResumeName state, cloneForTailoring, cancelClone, clearTailoring child cleanup
- `src/app/(app)/editor/[id]/page.tsx` - Clone-on-tailor effect, pendingTailoringChild handoff, parent breadcrumb wiring, parentResumeId/parentName state
- `src/app/(app)/jd/page.tsx` - Pass companyName/roleTitle in pendingTailoring sessionStorage

## Decisions Made
- Clone-then-navigate pattern: parent editor clones, stores state in sessionStorage, navigates to child; child picks up and starts tailoring. This avoids modifying the original resume.
- Fallback to in-place tailoring if clone API fails (graceful degradation).
- Empty child deletion: if tailoring is cleared before any suggestions are generated, the empty child is auto-deleted.
- startTailoringFlow extracted as module-level helper to share between pendingTailoring and pendingTailoringChild effects.

## Deviations from Plan

None - plan executed as written. The editor-tabs-store already had an `openTab(id, name)` method, so no modification was needed (plan suggested adding convenience method, but existing API was sufficient).

## Issues Encountered
None -- plan executed smoothly.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Clone-on-tailor flow complete, ready for tree visualization (Plan 03/04)
- Cover letter API routes ready for post-tailoring cover letter flow (Plan 05)
- Parent breadcrumb and lineage context in editor ready for diff view (Plan 04)

## Self-Check: PASSED

All 6 created files verified present. Both task commits (90e6315, f7467d2) confirmed in git log.

---
*Phase: 12-resume-lineage-tree*
*Completed: 2026-03-31*
