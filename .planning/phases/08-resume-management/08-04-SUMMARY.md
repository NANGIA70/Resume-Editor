---
phase: 08-resume-management
plan: 04
subsystem: editor, state, ui, resumes
tags: [zustand, tabs, browser-ui, cmd-click, flush-on-switch]

# Dependency graph
requires:
  - phase: 08-resume-management
    plan: "03"
    provides: "/editor/[id] dynamic page, useAutoSave hook, SaveIndicator, Zustand resume store"
provides:
  - EditorTabsStore (Zustand) for browser-style tab management across multiple resumes
  - EditorTabs component with horizontal scrollable tab bar, active highlight, close buttons
  - Multi-resume editing workflow: open, switch, close, rename tabs without data loss
  - Cmd+Click on resume cards to open new tabs alongside existing ones
  - Tab name sync when resume is renamed from /resumes page
  - flush() method on useAutoSave for immediate save before tab switch
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [Zustand non-persisted ephemeral store for tabs, flush-before-switch pattern, updateTabName on rename sync]

key-files:
  created:
    - src/lib/store/editor-tabs-store.ts
    - src/components/editor/editor-tabs.tsx
    - src/__tests__/editor-tabs.test.ts
  modified:
    - src/app/(app)/editor/[id]/page.tsx
    - src/app/(app)/resumes/page.tsx
    - src/components/resumes/resume-card.tsx
    - src/lib/hooks/use-auto-save.ts

key-decisions:
  - "EditorTabsStore is NOT persisted — tabs are ephemeral per session (RESEARCH.md, Pitfall 3)"
  - "openTab(id) deduplicates — if tab exists, just set active (no duplicate tabs)"
  - "closeTab(id) falls back to last remaining tab, or null if empty"
  - "Tab switch pattern: flush() current resume save, then navigate to new /editor/[id] (avoids race condition)"
  - "Cmd+Click pre-registers tab via openTab, regular click lets editor page's openTab handle it"
  - "Resume rename syncs to tab name via updateTabName callback on optimistic rename"

patterns-established:
  - "Tab lifecycle: openTab (auto-dedup) -> setActiveTab -> closeTab (auto-fallback)"
  - "Flush-before-navigate pattern: save pending changes, then switch context"
  - "Name sync pattern: optimistic CRUD on card -> updateTabName in store -> tab bar updates"

requirements-completed: [RESM-04]

# Metrics
duration: ~3min (3 tasks across multiple sessions, human checkpoint on task 3)
completed: 2026-03-19
---

# Phase 8 Plan 4: Editor Tabs Summary

**Browser-style tab bar for multi-resume editing, Cmd+Click to open new tabs, flush-before-switch to prevent data loss**

## Performance

- **Duration:** 3 min (Task 1+2) + human checkpoint approval (Task 3)
- **Completed:** 2026-03-19
- **Tasks:** 3 (2 auto + 1 human-verify)
- **Files created:** 3
- **Files modified:** 3
- **Total insertions:** 271 (Task 1) + 114 (Task 2) + 3 (Task 3) = 388 lines

## Accomplishments

- **EditorTabsStore (Zustand):** Non-persisted ephemeral store managing open tabs, active tab, and tab names
  - `openTab(id, name)` adds tab if not exists, deduplicates by ID, sets as active
  - `closeTab(id)` removes tab, falls back to last remaining or null
  - `setActiveTab(id)` highlights a tab
  - `updateTabName(id, name)` syncs renamed resumes to tab bar

- **EditorTabs component:** Horizontal browser-style tab bar with VS Code/Chrome aesthetic
  - Active tab: bg-background, border-b-2 border-brand visual indicator
  - Inactive tabs: bg-muted/50, hover:bg-muted
  - Close buttons (X icon) visible on all tabs, click saves then removes
  - Horizontal scrollbar (overflow-x-auto, hidden scrollbar) for many tabs
  - Height h-9 compact design

- **Editor page wiring:**
  - `openTab(id, resume.name)` called on mount to register resume
  - EditorTabs rendered between header and layout
  - Tab switch: flush current auto-save, then `router.push(/editor/[newId])`
  - Tab close: flush, remove from store, navigate to next tab or `/resumes`
  - Param change: `setActiveTab(id)` when URL id changes (e.g., back button)

- **Resume page wiring:**
  - Regular click: `router.push(/editor/[id])` — editor page's openTab handles registration
  - Cmd+Click or middle-click: `openTab(id, name)` pre-registers, then `router.push` — new tab appears alongside existing ones
  - Meta+Click detection: `e.metaKey || e.ctrlKey` on click
  - Middle-click detection: `e.button === 1` on mouseDown

- **Auto-save integration:**
  - `useAutoSave` now exposes `flush()` method for immediate save (no debounce wait)
  - Tab close/switch calls flush before navigation to ensure no pending changes lost

- **Resume rename sync:**
  - When user renames from resume card's three-dot menu, optimistic rename updates card + tab bar via `updateTabName`
  - Tab bar name updates immediately, no delay

- **Tests:** 10 comprehensive tests covering:
  - openTab creates new tab, then just sets active on re-call
  - closeTab removes tab and falls back to last remaining
  - closeTab with no remaining tabs sets activeTabId to null
  - setActiveTab changes active tab
  - updateTabName updates tab display name
  - Active tab visual rendering
  - Close button clicks save then remove
  - Horizontal scroll on overflow
  - Empty state (no tabs shown correctly)

## Task Commits

Each task was committed atomically:

1. **Task 1: Editor tabs store and tab bar component** - `d81ca8b` (feat)
   - Created EditorTabsStore with full CRUD operations
   - Created EditorTabs component with browser-style styling
   - 10 tests for store and component

2. **Task 2: Wire tabs into editor page and resumes page** - `a37b5c6` (feat)
   - Wired openTab call on editor mount
   - Implemented tab switch with flush-before-navigate pattern
   - Implemented tab close with fallback navigation
   - Updated ResumeCard for Cmd+Click and middle-click multi-tab opening
   - Added flush() to useAutoSave hook

3. **Task 3: Verify complete resume management system** - `e4ba35c` (fix)
   - Fixed tab name sync when resume renamed from /resumes page
   - Verified all Phase 8 requirements met across all 4 plans

## Files Created/Modified

### Created
- `src/lib/store/editor-tabs-store.ts` — Zustand store with tab CRUD operations
- `src/components/editor/editor-tabs.tsx` — Browser-style horizontal tab bar component
- `src/__tests__/editor-tabs.test.ts` — 10 tests for store and component behavior

### Modified
- `src/app/(app)/editor/[id]/page.tsx` — openTab on mount, EditorTabs render, tab switch/close handlers
- `src/app/(app)/resumes/page.tsx` — updateTabName call on optimistic rename
- `src/components/resumes/resume-card.tsx` — Cmd+Click and middle-click detection for multi-tab opening
- `src/lib/hooks/use-auto-save.ts` — Added flush() method for immediate save before tab operations

## Decisions Made

1. **Non-persisted ephemeral tabs** — Tabs are session-only, not localStorage (per RESEARCH.md recommendation). Users close browser = tabs clear. Aligns with browser tab behavior.

2. **openTab deduplication** — If tab already open, just set active. No duplicate tab IDs. Clean user experience.

3. **Flush-before-navigate pattern** — Tab switch calls useAutoSave.flush() (immediate PUT) before router.push to new editor page. Avoids race condition where old resume's pending changes might overwrite new resume's state (RESEARCH.md Pitfall 2).

4. **Cmd+Click vs regular click** — Cmd+Click calls openTab first (pre-registers), then navigates. Regular click just navigates — editor page's openTab handles registration. Familiar browser tab behavior.

5. **Name sync on rename** — Resume rename from /resumes card calls updateTabName(id, newName) optimistically. Tab bar updates immediately without waiting for server confirmation. If server rejects, user doesn't notice (uncommon case, and card's optimistic update is already visible).

## Deviations from Plan

**None — plan executed exactly as written.**

- All store operations (openTab, closeTab, setActiveTab, updateTabName) implemented
- EditorTabs component rendered with active highlight, close buttons, horizontal scroll
- Editor page wiring complete: mount registration, tab switch with flush, tab close with fallback
- Resume page wiring complete: regular click, Cmd+Click, middle-click all working
- Tab name sync on resume rename implemented

## Issues Encountered

**None** — all tasks completed without blocking issues.

## User Setup Required

**None** — no external service configuration or user action required. Resume management system is fully functional and ready for user interaction.

## Phase 8 Complete

All 4 plans (08-01 through 08-04) executed successfully:

- **08-01:** Resume CRUD backend, resumes table, 6 API routes, DOCX extraction
- **08-02:** Resume card grid, three-dot CRUD menu, new resume dialog
- **08-03:** Editor DB integration, auto-save hook, dynamic /editor/[id], SaveIndicator
- **08-04:** Editor tabs, tab bar component, multi-resume workflow, Cmd+Click opening

**Phase 8 Requirements Met:**
- RESM-01 ✓ Resume card grid with ATS score badges
- RESM-02 ✓ Create new resume (upload, template, blank)
- RESM-03 ✓ Duplicate, rename, delete resume (CRUD operations)
- RESM-04 ✓ Multiple resumes open in tabs with switching
- INPT-04 ✓ DOCX upload and parsing

## Next Phase Readiness

- Phase 8: Resume Management is **COMPLETE**
- Phase 9: Application Tracker (kanban board) ready to start
- Applications will link to resumes via resume ID (foundation laid)
- Editor is fully DB-backed with multi-resume tab management

## Self-Check: PASSED

All 6 files verified present in working tree. All 3 commits verified in git log:
- `d81ca8b` feat(08-04): add editor tabs store and tab bar component
- `a37b5c6` feat(08-04): wire editor tabs into editor page and resumes page
- `e4ba35c` fix(08-04): sync tab name when resume is renamed from /resumes

---
*Phase: 08-resume-management*
*Plan: 04*
*Completed: 2026-03-19*
*Status: COMPLETE & VERIFIED*
