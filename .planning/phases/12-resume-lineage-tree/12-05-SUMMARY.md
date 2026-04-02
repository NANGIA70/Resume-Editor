---
phase: 12-resume-lineage-tree
plan: 05
subsystem: ui, api, database
tags: [cover-letter, tailoring, kanban, archive, lineage, zustand, drizzle]

# Dependency graph
requires:
  - phase: 12-resume-lineage-tree (plans 01-04)
    provides: "Lineage schema, clone-on-tailor, tree visualization, diff view"
  - phase: 11-experience-bank-dedup (plan 04)
    provides: "Cover letter generation service and dialog"
  - phase: 09-application-tracker
    provides: "Kanban board, application cards, drawer, track-application-prompt"
provides:
  - "Post-tailor cover letter prompt (uses child resume, smart gap disclosure)"
  - "Cover letter actions in toolbar and child card menu"
  - "Kanban resume badge on application cards"
  - "Enhanced application drawer with Resume Used + expandable JD"
  - "Auto-archive stale children linked to rejected applications (30+ days)"
  - "Delete protection for parent resumes with children"
  - "Archive/Unarchive in resume card menus"
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Smart gap disclosure in CL prompts (only remaining gaps post-tailoring)"
    - "Lazy auto-archive on findAll() for stale children"
    - "preSelectedResumeId prop for CL dialog reuse across entry points"

key-files:
  created:
    - src/components/editor/post-tailor-prompt.tsx
  modified:
    - src/components/tailoring/tailoring-toolbar.tsx
    - src/components/jd/cover-letter-dialog.tsx
    - src/components/resumes/child-card.tsx
    - src/components/applications/application-card.tsx
    - src/components/applications/application-drawer.tsx
    - src/lib/db/resume-repository.ts
    - src/lib/db/resume-schema.ts
    - src/lib/ai/cover-letter-service.ts
    - src/lib/ai/prompts/cover-letter-table.ts
    - src/lib/ai/prompts/cover-letter-prose.ts
    - src/components/resumes/resume-card.tsx
    - src/components/resumes/resume-card-group.tsx
    - src/app/(app)/resumes/page.tsx
    - src/app/(app)/editor/[id]/page.tsx

key-decisions:
  - "Smart gap disclosure wired into both table and prose CL prompts and service buildUserMessage"
  - "CoverLetterDialog extended with preSelectedResumeId prop for post-tailor and toolbar entry points"
  - "Auto-archive uses inner join with applications table to find stale rejected children"
  - "Delete protection checks tree node children client-side before API call"

patterns-established:
  - "Lazy auto-archive pattern: autoArchiveStale() called from findAll() on each resume fetch"

requirements-completed: [LINEAGE-COVER-LETTER, LINEAGE-TRACKER-LINK, LINEAGE-ARCHIVE, LINEAGE-JD-LINK]

# Metrics
duration: 12min
completed: 2026-04-02
---

# Phase 12 Plan 05: Cover Letter Post-Tailoring Flow Summary

**Post-tailor CL prompt with smart gap disclosure, kanban resume badges, expandable JD in drawer, and auto-archive for stale children**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-04-01T21:02:08Z
- **Completed:** 2026-04-02
- **Tasks:** 2
- **Files modified:** 16

## Accomplishments
- PostTailorPrompt component shown after all suggestions decided, offering CL generation and application tracking with auto-linked child resume + JD
- Smart gap disclosure in cover letter prompts -- only mentions gaps that genuinely REMAIN in the tailored resume
- Cover letter accessible from 3 entry points: post-tailor prompt, tailoring toolbar button, child card three-dot menu
- Kanban application cards show resume badge with tooltip (name + ATS score)
- Application drawer enhanced with "Resume Used" field (clickable link + ATS badge) and expandable JD section
- Auto-archive marks stale children linked to rejected applications after 30 days
- Delete protection warns when parent resume has tailored versions

## Task Commits

Each task was committed atomically:

1. **Task 1: Post-tailor CL prompt + smart gap disclosure + CL actions** - `4278c1f` (feat)
2. **Task 2: Kanban resume badge + drawer + auto-archive + delete protection** - `710ba57` (feat)

## Files Created/Modified
- `src/components/editor/post-tailor-prompt.tsx` - New component: post-tailoring prompt for CL + application tracking
- `src/components/tailoring/tailoring-toolbar.tsx` - Added "Cover Letter" button with CL dialog integration
- `src/components/jd/cover-letter-dialog.tsx` - Added preSelectedResumeId prop for child resume pre-selection
- `src/components/resumes/child-card.tsx` - Added "Generate Cover Letter" to three-dot menu
- `src/components/applications/application-card.tsx` - Added resume badge with tooltip (name + ATS)
- `src/components/applications/application-drawer.tsx` - Added ATS badge to resume field, expandable JD section
- `src/lib/db/resume-repository.ts` - Added autoArchiveStale(), archive(), unarchive() methods
- `src/lib/db/resume-schema.ts` - Allow null for archivedAt in update schema
- `src/lib/ai/cover-letter-service.ts` - Smart gap disclosure in buildUserMessage
- `src/lib/ai/prompts/cover-letter-table.ts` - Smart gap disclosure instructions
- `src/lib/ai/prompts/cover-letter-prose.ts` - Smart gap disclosure instructions
- `src/components/resumes/resume-card.tsx` - Added Archive/Unarchive to parent card menu
- `src/components/resumes/resume-card-group.tsx` - Pass onArchiveToggle to parent card
- `src/app/(app)/resumes/page.tsx` - Delete protection dialog for parent resumes
- `src/app/(app)/editor/[id]/page.tsx` - Integrated PostTailorPrompt component
- `src/__tests__/inline-diff-ui.test.tsx` - Fixed test mocks for new toolbar dependencies

## Decisions Made
- Smart gap disclosure wired into prompts, service, and both CL format instructions
- CoverLetterDialog extended with preSelectedResumeId rather than creating a separate component
- Auto-archive uses SQL inner join with applications table (efficient single query)
- Delete protection checks tree node children client-side for immediate feedback

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed inline-diff-ui tests for new toolbar dependencies**
- **Found during:** Task 1 (tailoring toolbar changes)
- **Issue:** TailoringToolbar tests failed because mock didn't include currentJd, childResumeId, useParams
- **Fix:** Added missing mock fields and useParams to navigation mock
- **Files modified:** src/__tests__/inline-diff-ui.test.tsx
- **Committed in:** 4278c1f (Task 1 commit)

**2. [Rule 1 - Bug] Plan referenced non-existent file names**
- **Found during:** Task 2
- **Issue:** Plan referenced kanban-card.tsx and application-detail-drawer.tsx which don't exist; actual files are application-card.tsx and application-drawer.tsx
- **Fix:** Applied changes to the correct existing files
- **Committed in:** 710ba57 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** Both fixes necessary for correctness. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 12 (Resume Lineage Tree) is now complete with all 5 plans done
- Full lineage ecosystem: schema, clone-on-tailor, tree viz, diff/cherry-pick, CL post-tailoring, auto-archive
- Ready for next milestone phase

---
*Phase: 12-resume-lineage-tree*
*Completed: 2026-04-02*
