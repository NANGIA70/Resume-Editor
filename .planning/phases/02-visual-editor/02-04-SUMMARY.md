---
phase: 02-visual-editor
plan: 04
subsystem: ui
tags: [dnd-kit, drag-and-drop, zustand, react, sortable, reorder]

# Dependency graph
requires:
  - phase: 02-visual-editor/03
    provides: Section-type-specific form components and SectionList accordion
provides:
  - Drag-and-drop reordering for sections, entries, and bullets
  - Zustand store reorder actions (reorderSections, reorderEntries, reorderBullets)
  - SortableSection, SortableEntry, SortableBullet wrapper components
affects: [02-visual-editor]

# Tech tracking
tech-stack:
  added: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/modifiers"]
  patterns: ["DndContext + SortableContext wrapping pattern", "Nested DndContext for multi-level reordering", "arrayMove for immutable array reordering in Zustand"]

key-files:
  created:
    - src/components/editor/sortable-section.tsx
    - src/components/editor/sortable-entry.tsx
    - src/components/editor/sortable-bullet.tsx
    - src/__tests__/drag-drop.test.ts
  modified:
    - src/lib/store/resume-store.ts
    - src/components/editor/section-list.tsx
    - src/components/editor/experience-entry-form.tsx
    - src/components/editor/education-entry-form.tsx
    - src/components/editor/project-entry-form.tsx
    - src/components/editor/custom-entry-form.tsx
    - package.json

key-decisions:
  - "Inline SVG grip icons instead of adding icon library dependency"
  - "Nested DndContext per section for entry-level reordering"
  - "SortableEntry as a separate wrapper component for entry-level drag"
  - "base-ui Accordion uses multiple prop (boolean) not type='multiple'"

patterns-established:
  - "DndContext + SortableContext + Sortable* wrapper pattern for drag-and-drop"
  - "restrictToVerticalAxis modifier for all drag operations"
  - "arrayMove from @dnd-kit/sortable for immutable reorder in Zustand"

requirements-completed: [EDIT-01]

# Metrics
duration: 7min
completed: 2026-03-09
---

# Phase 2 Plan 04: Drag-and-Drop Reordering Summary

**@dnd-kit integration with three-level drag-and-drop: sections, entries within sections, and bullets within entries, backed by TDD-verified Zustand store reorder actions**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-09T16:19:45Z
- **Completed:** 2026-03-09T16:26:26Z
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments
- Sections can be reordered via drag-and-drop with grip handles and visual feedback
- Entries within each section can be reordered via drag-and-drop
- Bullets within each entry can be reordered via drag-and-drop
- All reorder actions are TDD-verified with 9 dedicated tests
- Drag restricted to vertical axis with keyboard accessibility support
- All 104 tests pass with zero regressions

## Task Commits

Each task was committed atomically:

1. **Task 1: Add reorder actions to Zustand store with TDD tests** - `6faefba` (feat)
2. **Task 2: Create SortableSection, SortableEntry, and SortableBullet drag wrappers** - `fcb03e3` (feat)
3. **Task 3: Integrate DndContext into SectionList and entry forms** - `49b6295` (feat)

## Files Created/Modified
- `src/components/editor/sortable-section.tsx` - Draggable section wrapper with useSortable hook and grip handle
- `src/components/editor/sortable-entry.tsx` - Draggable entry wrapper with useSortable hook and grip handle
- `src/components/editor/sortable-bullet.tsx` - Draggable bullet wrapper with compact grip handle
- `src/__tests__/drag-drop.test.ts` - 9 TDD tests for reorder store actions
- `src/lib/store/resume-store.ts` - Extended with reorderSections, reorderEntries, reorderBullets using arrayMove
- `src/components/editor/section-list.tsx` - DndContext + SortableContext wrapping sections and entries
- `src/components/editor/experience-entry-form.tsx` - Bullet drag-and-drop via nested DndContext
- `src/components/editor/education-entry-form.tsx` - Bullet drag-and-drop via nested DndContext
- `src/components/editor/project-entry-form.tsx` - Bullet drag-and-drop via nested DndContext
- `src/components/editor/custom-entry-form.tsx` - Bullet drag-and-drop via nested DndContext
- `package.json` - Added @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/modifiers

## Decisions Made
- Used inline SVG grip icons instead of adding a new icon library dependency -- keeps bundle small
- Created SortableEntry as a separate wrapper (not in the original plan) for entry-level reordering within sections
- Used nested DndContext per section to scope entry drag operations correctly
- Discovered base-ui Accordion uses `multiple` boolean prop, not Radix-style `type="multiple"`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] base-ui Accordion type prop**
- **Found during:** Task 3 (DndContext integration)
- **Issue:** Plan specified `type="multiple"` on Accordion, but base-ui uses `multiple` as a boolean prop
- **Fix:** Changed to `<Accordion multiple defaultValue={sectionIds}>`
- **Files modified:** src/components/editor/section-list.tsx
- **Verification:** Build succeeds
- **Committed in:** 49b6295 (Task 3 commit)

**2. [Rule 3 - Blocking] localStorage mock for Zustand persist in tests**
- **Found during:** Task 1 (TDD RED phase)
- **Issue:** Zustand persist middleware requires localStorage, jsdom environment didn't provide it correctly
- **Fix:** Added localStorage mock with vi.fn() implementations in drag-drop.test.ts
- **Files modified:** src/__tests__/drag-drop.test.ts
- **Verification:** All 9 tests pass
- **Committed in:** 6faefba (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking)
**Impact on plan:** Both fixes necessary for correctness. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Drag-and-drop reordering complete for all three levels (sections, entries, bullets)
- Ready for Plan 02-05: Undo/redo with zundo, polish, responsive mobile fallback
- One more plan remaining in Phase 2

---
*Phase: 02-visual-editor*
*Completed: 2026-03-09*
