---
phase: 02-visual-editor
plan: 05
subsystem: ui
tags: [zustand, zundo, undo-redo, responsive, temporal, throttle, lodash]

# Dependency graph
requires:
  - phase: 02-visual-editor (plans 01-04)
    provides: split-pane layout, PDF preview, section forms, drag-and-drop, Zustand store
provides:
  - Undo/redo via zundo temporal middleware on Zustand store
  - EditorToolbar with undo/redo buttons and keyboard shortcuts
  - Responsive mobile layout with editor/preview tab switcher
  - 127 passing integration tests covering all Phase 2 success criteria
affects: [03-pdf-ingestion, 04-ai-tailoring]

# Tech tracking
tech-stack:
  added: [zundo, lodash.throttle]
  patterns: [temporal middleware, throttled history capture, responsive breakpoint toggle]

key-files:
  created:
    - src/components/editor/editor-toolbar.tsx
    - src/__tests__/resume-store.test.ts
    - src/__tests__/editor-integration.test.ts
  modified:
    - src/lib/store/resume-store.ts
    - src/components/editor/editor-panel.tsx
    - src/components/editor/editor-layout.tsx
    - src/__tests__/split-pane.test.tsx
    - package.json

key-decisions:
  - "persist(temporal(store)) middleware order -- temporal wraps base for history, persist wraps temporal for localStorage"
  - "lodash.throttle at 500ms for handleSet to group rapid keystrokes into single undo steps"
  - "Tabbed editor/preview toggle on mobile (<768px) instead of stacked vertical layout"
  - "base-ui tooltip render prop pattern for toolbar button tooltips"

patterns-established:
  - "Temporal store access: useStore(useResumeStore.temporal, selector) for undo/redo state"
  - "Responsive layout: hidden md:block / md:hidden with useState toggle for mobile"
  - "localStorage mock pattern for store tests using vi.mock factory"

requirements-completed: [EDIT-01]

# Metrics
duration: 8min
completed: 2026-03-09
---

# Phase 2 Plan 5: Undo/Redo, Polish & Responsive Summary

**Zundo temporal middleware for undo/redo with 50-entry limit and 500ms throttle, EditorToolbar with keyboard shortcuts, responsive mobile tabbed layout, and 127 passing tests covering all Phase 2 success criteria**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-09T16:29:42Z
- **Completed:** 2026-03-09T16:38:05Z
- **Tasks:** 3 completed (Task 4 is human-verify checkpoint -- pending)
- **Files modified:** 9

## Accomplishments
- Integrated zundo temporal middleware into Zustand store with persist(temporal(store)) ordering
- Undo/redo history limited to 50 entries with lodash.throttle at 500ms for rapid edit grouping
- EditorToolbar with Undo/Redo buttons, disabled states, and keyboard shortcuts (Ctrl+Z / Cmd+Z, Ctrl+Y / Cmd+Shift+Z)
- Responsive layout: desktop split-pane (>=768px) and mobile tabbed editor/preview toggle (<768px)
- 13 new integration tests verifying all Phase 2 success criteria end-to-end
- 10 TDD tests for undo/redo store behavior
- Total test count increased from 104 to 127 passing tests

## Task Commits

Each task was committed atomically:

1. **Task 1: Add zundo temporal middleware (TDD)** - `b9d20f6` (test: failing tests) + `3c93b65` (feat: implementation)
2. **Task 2: EditorToolbar + responsive layout** - `2c33c7c` (feat)
3. **Task 3: Integration tests for Phase 2 SC** - `2a696f9` (test)

## Files Created/Modified
- `src/lib/store/resume-store.ts` - Added zundo temporal middleware with throttle and partialize
- `src/components/editor/editor-toolbar.tsx` - New toolbar with undo/redo buttons and keyboard shortcuts
- `src/components/editor/editor-panel.tsx` - Added EditorToolbar to panel layout
- `src/components/editor/editor-layout.tsx` - Responsive desktop/mobile layout with tab switcher
- `src/__tests__/resume-store.test.ts` - 10 TDD tests for undo/redo behavior
- `src/__tests__/editor-integration.test.ts` - 13 integration tests for Phase 2 SC
- `src/__tests__/split-pane.test.tsx` - Updated mock for temporal store compatibility
- `package.json` - Added zundo, lodash.throttle, @types/lodash.throttle

## Decisions Made
- **Middleware order: persist(temporal(store))** -- temporal wraps base store for history tracking, persist wraps temporal for localStorage; persist partialize excludes history
- **lodash.throttle at 500ms** -- groups rapid keystrokes into single undo steps; prevents unbounded history growth during typing
- **Mobile tabbed toggle** -- simpler than stacked vertical; matches common mobile app UX pattern (editor OR preview, not both)
- **base-ui render prop pattern** -- tooltip trigger uses `render={<Button>}` for proper disabled/focus state forwarding

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Split-pane test mock missing temporal store**
- **Found during:** Task 2 (EditorToolbar integration)
- **Issue:** Existing split-pane.test.tsx mock of useResumeStore didn't include `.temporal` property, causing `Cannot read properties of undefined` when EditorToolbar rendered
- **Fix:** Rewrote mock using vi.mock factory with complete temporal store mock (getState, subscribe, etc.)
- **Files modified:** src/__tests__/split-pane.test.tsx
- **Verification:** All 10 split-pane tests pass
- **Committed in:** 2c33c7c (Task 2 commit)

**2. [Rule 1 - Bug] Responsive layout renders duplicate testids**
- **Found during:** Task 2 (EditorLayout responsive)
- **Issue:** Desktop and mobile layouts both render to DOM (CSS hidden/shown), causing `Found multiple elements by: [data-testid="editor-panel"]` in layout tests
- **Fix:** Updated test to use `getAllByTestId` and assert length >= 1
- **Files modified:** src/__tests__/split-pane.test.tsx
- **Verification:** Layout test passes with responsive dual-render
- **Committed in:** 2c33c7c (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs)
**Impact on plan:** Both fixes necessary for test compatibility with new components. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 2 complete pending human verification checkpoint (Task 4)
- All 4 Phase 2 success criteria verified by integration tests
- 127 total passing tests with no regressions from Phase 1
- Ready for Phase 3 (PDF Ingestion & Experience Bank) after checkpoint approval

---
*Phase: 02-visual-editor*
*Completed: 2026-03-09*
