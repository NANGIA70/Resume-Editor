---
phase: 12-resume-lineage-tree
plan: 03
subsystem: ui
tags: [react-flow, dagre, zustand, lineage, tree-visualization, card-grid]

# Dependency graph
requires:
  - phase: 12-resume-lineage-tree
    provides: parentResumeId, archivedAt columns, buildTree function, TreeNode type
  - phase: 08-resume-management
    provides: resume card grid, resume CRUD, editor tabs store
provides:
  - /lineage page with React Flow + dagre LR tree visualization
  - Custom tree node component (dot + label + ATS score badge)
  - Hover tooltip with resume details and quick actions (Open, Compare, Archive)
  - Lineage sidebar nav entry between Resumes and Applications
  - Zustand lineage-store for tree data fetching and building
  - Grouped resume card grid with expandable children under parent cards
  - Child card component with archive/compare/delete actions
  - 6 smoke tests for tree visualization components
affects: [12-04, 12-05, lineage-tree, resume-card-grid, sidebar-navigation]

# Tech tracking
tech-stack:
  added: [@xyflow/react, @dagrejs/dagre]
  patterns: [dagre LR layout for tree visualization, React Flow custom node types, grouped card grid with Collapsible]

key-files:
  created:
    - src/app/(app)/lineage/page.tsx
    - src/components/lineage/lineage-tree.tsx
    - src/components/lineage/tree-node.tsx
    - src/components/lineage/tree-tooltip.tsx
    - src/lib/store/lineage-store.ts
    - src/components/resumes/resume-card-group.tsx
    - src/components/resumes/child-card.tsx
    - src/__tests__/lineage-tree.test.tsx
  modified:
    - src/components/app-sidebar.tsx
    - src/app/(app)/resumes/page.tsx
    - package.json
    - package-lock.json

key-decisions:
  - "Used existing /api/resumes endpoint instead of creating /api/resumes/tree -- buildTree handles tree assembly client-side"
  - "Dagre v3 Graph class import directly from @dagrejs/dagre (no graphlib.Graph wrapper)"
  - "Tooltip positioned via mouse event clientX/clientY rather than React Flow viewport coordinates"
  - "flattenChildren shows all descendants (child-of-child) in grouped card view"

patterns-established:
  - "React Flow custom node registration via nodeTypes object"
  - "Dagre layout: Graph + setGraph({rankdir:'LR'}) + layout() for automatic positioning"
  - "Grouped card grid: buildTree at page level, render ResumeCardGroup for each root"

requirements-completed: [LINEAGE-TREE-VIZ, LINEAGE-CARD-GRID]

# Metrics
duration: 12min
completed: 2026-03-31
---

# Phase 12 Plan 03: Lineage Tree Visualization & Grouped Card Grid Summary

**React Flow + dagre LR tree visualization on /lineage page, grouped resume card grid with collapsible children under parent cards, sidebar Lineage nav entry, and 6 smoke tests**

## Performance

- **Duration:** 12 min
- **Started:** 2026-03-31T23:39:22Z
- **Completed:** 2026-03-31T23:51:00Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments
- Full lineage tree page at /lineage with React Flow + dagre left-to-right layout, custom nodes (dot + label + ATS score), hover tooltips with quick actions, and click-to-navigate
- Resume card grid on /resumes redesigned to group children under parent cards with expandable Collapsible sections, tree icon + count badge, and archived dimming
- Sidebar updated with Lineage nav entry positioned between Resumes and Applications
- 6 smoke tests covering tree node rendering, archived opacity, ATS badge, empty state, node count, and React Flow sub-components

## Task Commits

Each task was committed atomically:

1. **Task 1: Install deps + lineage tree page with React Flow + smoke test** - `8bf039d` (feat)
2. **Task 2: Resume card grid with grouped children** - `0748fa6` (feat)

## Files Created/Modified
- `src/app/(app)/lineage/page.tsx` - Full tree visualization page with loading/empty/error states
- `src/components/lineage/lineage-tree.tsx` - React Flow wrapper with dagre LR layout, tooltip, click-to-navigate
- `src/components/lineage/tree-node.tsx` - Custom React Flow node (dot + label + ATS badge, archived opacity)
- `src/components/lineage/tree-tooltip.tsx` - Hover tooltip with name, ATS, date, quick actions
- `src/lib/store/lineage-store.ts` - Zustand store for tree data fetching and building
- `src/components/resumes/resume-card-group.tsx` - Parent card with Collapsible children section
- `src/components/resumes/child-card.tsx` - Smaller child card with archive/compare/delete menu
- `src/__tests__/lineage-tree.test.tsx` - 6 smoke tests for tree components
- `src/components/app-sidebar.tsx` - Added Lineage nav item with GitBranch icon
- `src/app/(app)/resumes/page.tsx` - Refactored to use buildTree and ResumeCardGroup for grouped layout
- `package.json` - Added @xyflow/react and @dagrejs/dagre
- `package-lock.json` - Updated lockfile

## Decisions Made
- Used existing /api/resumes endpoint for tree data instead of creating a separate /api/resumes/tree route; buildTree handles tree assembly client-side as established in Plan 01
- Dagre v3 uses top-level Graph class export (not graphlib.Graph wrapper from v1/v2)
- Tooltip uses mouse event coordinates for positioning rather than React Flow viewport math, keeping implementation simple
- flattenChildren recursively shows all descendants in card group view (supports child-of-child hierarchies)

## Deviations from Plan

None -- plan executed exactly as written.

## Issues Encountered
None -- plan executed smoothly.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Tree visualization and grouped card grid complete
- Ready for Plan 04 (diff view and cherry-pick) which can reference tree nodes
- Ready for Plan 05 (cover letter post-tailoring flow) which uses child resume context
- Archive toggle infrastructure in place for both views

## Self-Check: PASSED

All 8 created files verified via Glob:
- FOUND: src/app/(app)/lineage/page.tsx
- FOUND: src/components/lineage/lineage-tree.tsx
- FOUND: src/components/lineage/tree-node.tsx
- FOUND: src/components/lineage/tree-tooltip.tsx
- FOUND: src/lib/store/lineage-store.ts
- FOUND: src/components/resumes/resume-card-group.tsx
- FOUND: src/components/resumes/child-card.tsx
- FOUND: src/__tests__/lineage-tree.test.tsx

Commits: 8bf039d (Task 1), 0748fa6 (Task 2) -- verified during execution.

---
*Phase: 12-resume-lineage-tree*
*Completed: 2026-03-31*
