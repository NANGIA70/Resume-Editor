---
phase: 12-resume-lineage-tree
plan: 01
subsystem: database
tags: [drizzle, sqlite, migration, lineage, tree, cover-letter, repository]

# Dependency graph
requires:
  - phase: 08-resume-management
    provides: resumes table, resume-repository CRUD
provides:
  - parentResumeId, sourceJdId, archivedAt columns on resumes table
  - cover_letters table with resume FK
  - resume-repository tree queries (findChildren, hasChildren, findRootAncestor, cloneForTailoring)
  - cover-letter-repository with full CRUD
  - delete protection preventing parent resume deletion
  - buildTree function for client-side tree assembly
  - TreeNode, BulletComparison, CoverLetterRow, JobDescriptionRow types
affects: [12-02, 12-03, 12-04, 12-05, lineage-tree, cover-letter-generation, tailoring-flow]

# Tech tracking
tech-stack:
  added: []
  patterns: [self-referential FK for tree hierarchy, client-side tree assembly from flat rows, delete protection via child check]

key-files:
  created:
    - src/types/lineage.ts
    - src/lib/db/cover-letter-repository.ts
    - src/lib/db/cover-letter-schema.ts
    - drizzle/0005_slow_rockslide.sql
    - src/__tests__/lineage-schema.test.ts
    - src/__tests__/lineage-store.test.ts
    - src/__tests__/cover-letter-repository.test.ts
  modified:
    - src/lib/db/schema.ts
    - src/lib/db/resume-repository.ts
    - src/lib/db/resume-schema.ts
    - src/__tests__/resume-repository.test.ts
    - src/__tests__/resume-api.test.ts

key-decisions:
  - "JD repository and schema already existed -- skipped recreating, used existing implementation"
  - "applications table already had resumeId and jdId columns -- no migration needed"

patterns-established:
  - "Self-referential FK: parentResumeId on resumes table for tree hierarchy"
  - "Delete protection: check hasChildren before allowing resume deletion"
  - "Client-side tree assembly: fetch all rows, build tree in JS with buildTree()"

requirements-completed: [LINEAGE-SCHEMA, LINEAGE-TREE-REPO, LINEAGE-JD-ENTITY]

# Metrics
duration: 15min
completed: 2026-03-31
---

# Phase 12 Plan 01: Lineage Schema & Repository Summary

**Self-referential parentResumeId on resumes table, cover_letters table, tree query methods (findChildren/hasChildren/findRootAncestor/cloneForTailoring), delete protection, and buildTree client assembly**

## Performance

- **Duration:** 15 min
- **Started:** 2026-03-31T23:13:14Z
- **Completed:** 2026-03-31T23:28:00Z
- **Tasks:** 2
- **Files modified:** 14

## Accomplishments
- Resumes table extended with parentResumeId, sourceJdId, archivedAt nullable columns via Drizzle migration
- Cover letters table created with resume FK, format (table/prose), structured content, LaTeX content
- Resume repository extended with findChildren, hasChildren, findRootAncestor, cloneForTailoring, and delete protection
- Cover letter repository with full CRUD (create, findAll, findByResumeId, findById, update, remove)
- Shared types (TreeNode, BulletComparison, CoverLetterRow, JobDescriptionRow) and buildTree function
- 59 tests passing across 4 test files (TDD approach for Task 2)

## Task Commits

Each task was committed atomically:

1. **Task 1: Schema migration + shared types** - `5f15d69` (feat)
2. **Task 2 RED: Failing tests** - `3132a51` (test)
3. **Task 2 GREEN: Repository implementations** - `6c71099` (feat)

**Auto-fix:** `d83924c` (fix: ResumeRow mock in resume-api tests)

## Files Created/Modified
- `src/lib/db/schema.ts` - Added parentResumeId, sourceJdId, archivedAt to resumes; added coverLetters table
- `src/lib/db/resume-repository.ts` - Extended ResumeRow interface; added findChildren, hasChildren, findRootAncestor, cloneForTailoring; added delete protection
- `src/lib/db/resume-schema.ts` - Added parentResumeId, sourceJdId, archivedAt to createResumeSchema
- `src/lib/db/cover-letter-repository.ts` - Full CRUD for cover letters
- `src/lib/db/cover-letter-schema.ts` - Zod validation schemas for cover letter create/update
- `src/types/lineage.ts` - TreeNode, BulletComparison, CoverLetterRow, JobDescriptionRow types + buildTree function
- `drizzle/0005_slow_rockslide.sql` - Migration: ALTER resumes ADD 3 columns, CREATE cover_letters table
- `src/__tests__/resume-repository.test.ts` - Extended with 12 lineage tests
- `src/__tests__/cover-letter-repository.test.ts` - 13 CRUD tests
- `src/__tests__/lineage-schema.test.ts` - 4 migration validation tests
- `src/__tests__/lineage-store.test.ts` - 6 buildTree tests
- `src/__tests__/resume-api.test.ts` - Updated ResumeRow mock for new fields

## Decisions Made
- JD repository and schema already existed from prior phases -- skipped recreating to avoid duplication
- Applications table already had resumeId and jdId columns -- no additional migration needed
- Used TDD (RED-GREEN) for Task 2 as specified in plan

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated ResumeRow mock in resume-api tests**
- **Found during:** Task 2 (post-implementation TypeScript check)
- **Issue:** Adding parentResumeId, sourceJdId, archivedAt to ResumeRow broke resume-api.test.ts which had a local ResumeRow interface missing the new fields
- **Fix:** Added the three new nullable fields to the local interface and makeResume helper
- **Files modified:** src/__tests__/resume-api.test.ts
- **Verification:** TypeScript compilation passes for this file
- **Committed in:** d83924c

**2. [Scope adjustment] Skipped JD repository/schema creation**
- **Found during:** Task 2 planning
- **Issue:** Plan specified creating jd-repository.ts and jd-schema.ts, but both already exist with full implementations
- **Fix:** Skipped creation to avoid duplication; existing implementation is compatible
- **Impact:** None -- functionality already present

---

**Total deviations:** 1 auto-fixed (1 bug), 1 scope adjustment (pre-existing code)
**Impact on plan:** Auto-fix was necessary for correctness. Scope adjustment avoided duplication.

## Issues Encountered
None -- plan executed smoothly.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Schema foundation complete for all Phase 12 plans
- Tree query methods ready for lineage tree visualization (Plan 02)
- Cover letter repository ready for post-tailoring cover letter flow (Plan 04)
- cloneForTailoring ready for tailoring flow modification (Plan 03)
- buildTree ready for client-side tree state management

---
*Phase: 12-resume-lineage-tree*
*Completed: 2026-03-31*
