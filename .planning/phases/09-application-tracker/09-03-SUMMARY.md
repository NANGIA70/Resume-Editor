---
phase: 09-application-tracker
plan: 03
subsystem: ui
tags: [dialog, sheet, drawer, timeline, crud, zustand, kanban, post-tailoring]

# Dependency graph
requires:
  - phase: 09-application-tracker
    provides: "Application store with CRUD, KanbanBoard, ApplicationCard, API routes for events"
  - phase: 08-resume-management
    provides: "DeleteResumeDialog pattern, resume API for dropdown"
provides:
  - "CreateApplicationDialog with company, role, optional resume/JD, two entry points"
  - "DeleteApplicationDialog with confirmation matching project pattern"
  - "ApplicationDrawer (Sheet) with inline editing, status dropdown, notes auto-save, timeline"
  - "StatusTimeline with chronological events and editable dates with confirmation"
  - "TrackApplicationPrompt post-download banner with auto-dismiss"
  - "KanbanBoard fully wired with all CRUD dialogs and drawer"
affects: [09-04-ai-match]

# Tech tracking
tech-stack:
  added: []
  patterns: [sheet-drawer-detail-panel, inline-edit-click-to-edit, notes-debounce-autosave, post-action-tracking-prompt]

key-files:
  created:
    - src/components/applications/create-application-dialog.tsx
    - src/components/applications/delete-application-dialog.tsx
    - src/components/applications/status-timeline.tsx
    - src/components/applications/application-drawer.tsx
    - src/components/applications/track-application-prompt.tsx
  modified:
    - src/components/applications/kanban-board.tsx
    - src/components/editor/preview-toolbar.tsx
    - src/components/editor/preview-panel.tsx
    - src/__tests__/split-pane.test.tsx

key-decisions:
  - "useParams in PreviewPanel instead of prop-drilling resumeId through EditorLayout"
  - "Notes auto-save with 2s debounce using useRef timer pattern (matches editor auto-save)"
  - "Delete shows confirmation dialog before acting (not immediate deletion)"
  - "Status change in drawer refreshes events after 500ms delay for server-side event creation"
  - "Track prompt uses currentJd.companyName/roleTitle (on JobDescription, not JDAnalysis)"

patterns-established:
  - "Sheet drawer for detail view: read state from store, inline editing with click-to-edit/blur-to-save"
  - "Post-action prompt: floating banner with auto-dismiss timer, leading to dialog"
  - "Confirmation dialog for editable dates: inline input -> confirm dialog -> API call"

requirements-completed: [APPL-01, APPL-02, APPL-03, APPL-04]

# Metrics
duration: 7min
completed: 2026-03-19
---

# Phase 09 Plan 03: CRUD Dialogs & Detail Drawer Summary

**Application CRUD dialogs (create/delete), Sheet-based detail drawer with inline editing, status timeline with editable dates, and post-tailoring "Track this?" prompt**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-19T18:23:02Z
- **Completed:** 2026-03-19T18:30:19Z
- **Tasks:** 2 (of 3 total; Task 3 is human-verify checkpoint)
- **Files modified:** 9

## Accomplishments
- CreateApplicationDialog with two entry points: kanban (Saved) and post-tailoring (Applied with prefill)
- DeleteApplicationDialog following delete-resume-dialog pattern with "Delete [Company] - [Role]?" confirmation
- ApplicationDrawer with inline-editable company/role, status dropdown, linked resume/JD, notes auto-save (2s debounce), and chronological status timeline
- StatusTimeline with editable dates, confirmation dialog on change, relative+absolute date display
- TrackApplicationPrompt floating banner after PDF download with 15s auto-dismiss
- KanbanBoard fully wired: "New Application" button, card click opens drawer, three-dot delete shows confirmation, all dialogs rendered

## Task Commits

Each task was committed atomically:

1. **Task 1: Create/delete dialogs, status timeline, and application drawer** - `0e431da` (feat)
2. **Task 2: Post-tailoring prompt and kanban board wiring** - `f0ce7a2` (feat)

## Files Created/Modified
- `src/components/applications/create-application-dialog.tsx` - Form dialog with company, role, resume dropdown, notes
- `src/components/applications/delete-application-dialog.tsx` - Confirmation dialog following delete-resume-dialog pattern
- `src/components/applications/status-timeline.tsx` - Vertical timeline with editable dates and confirmation
- `src/components/applications/application-drawer.tsx` - Sheet drawer with all detail sections and inline editing
- `src/components/applications/track-application-prompt.tsx` - Post-download tracking banner with auto-dismiss
- `src/components/applications/kanban-board.tsx` - Wired create/delete dialogs, drawer, "New Application" button
- `src/components/editor/preview-toolbar.tsx` - Added JD info props, track prompt after download, create dialog
- `src/components/editor/preview-panel.tsx` - Reads currentJd/matchScore from tailoring store, passes to toolbar
- `src/__tests__/split-pane.test.tsx` - Added useParams mock and missing tailoring store fields

## Decisions Made
- Used `useParams` in PreviewPanel to get resumeId from URL rather than prop-drilling through EditorLayout -- simpler, no changes to EditorLayout needed
- Notes auto-save uses the same 2s debounce + useRef timer pattern as the editor auto-save for consistency
- Delete confirmation dialog shown before store.deleteApplication is called (not immediate deletion like the previous Plan 02 handler)
- After status change in drawer, events are refreshed with a 500ms delay to allow server-side event creation to complete
- Track prompt reads company/role from `currentJd` (JobDescription type) not `jdAnalysis` (JDAnalysis type) -- those fields live on the JD entity, not the analysis

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed split-pane test mock missing useParams**
- **Found during:** Task 2 (after modifying preview-panel.tsx)
- **Issue:** PreviewPanel now calls useParams() but test mock for next/navigation didn't include it
- **Fix:** Added useParams mock returning `{ id: 'test-resume-id' }` and added missing tailoring store fields (currentJd, originalRawLatex) to mock
- **Files modified:** src/__tests__/split-pane.test.tsx
- **Verification:** All 10 split-pane tests pass
- **Committed in:** f0ce7a2 (Task 2 commit)

**2. [Rule 1 - Bug] Fixed JDAnalysis vs JobDescription field access**
- **Found during:** Task 2 (TypeScript compilation)
- **Issue:** Initially used `jdAnalysis?.companyName` but companyName/roleTitle are on JobDescription, not JDAnalysis
- **Fix:** Changed to `currentJd?.companyName` and `currentJd?.roleTitle`
- **Files modified:** src/components/editor/preview-panel.tsx
- **Verification:** TypeScript compiles cleanly
- **Committed in:** f0ce7a2 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs)
**Impact on plan:** Both auto-fixes necessary for correctness. No scope creep.

## Issues Encountered
- base-ui Select onValueChange passes `string | null` not `string` -- fixed with null guard in ApplicationDrawer status handler

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All CRUD surfaces complete: create, read (drawer), update (inline edit + status change), delete (confirmation)
- Status timeline tracks all changes with editable dates
- Post-tailoring prompt bridges editor and tracker features
- Ready for Plan 09-04 (AI match scoring) or verification
- Human verification checkpoint (Task 3) awaiting user approval

## Self-Check: PASSED

All 5 created files verified present. Both commits verified in git log (0e431da, f0ce7a2).

---
*Phase: 09-application-tracker*
*Completed: 2026-03-19*
