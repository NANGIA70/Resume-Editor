---
phase: 04-ai-tailoring
plan: 06
subsystem: ui
tags: [react, tailoring, diff, match-score, shadcn, zustand, inline-diff]

# Dependency graph
requires:
  - phase: 04-ai-tailoring
    provides: "Diff engine (computeBulletDiff, computeLatexDiff), match score computation, tailoring Zustand store, suggestion applier"
provides:
  - "MatchScoreBadge - percentage badge with dynamic color and expandable breakdown"
  - "MatchScoreBreakdown - per-category scores with matched/missing term visualization"
  - "InlineDiffBullet - word-level red/green diff rendering per bullet"
  - "AcceptRejectControls - per-bullet accept/reject buttons with visual state"
  - "SwapSuggestionCard - collapsible card for experience bank swap suggestions"
  - "TailoringToolbar - batch controls, match score, re-tailor, LaTeX diff toggle"
  - "LatexDiffView - line-level LaTeX diff for power users"
  - "TailoredBullet wrapper - conditional diff overlay on existing bullet forms"
  - "Editor integration - toolbar in editor panel, diff overlay on bullets, LaTeX diff in preview"
affects: [04-ai-tailoring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Conditional tailoring overlay: TailoredBullet wraps normal bullet editing with diff when suggestion exists"
    - "Store-driven UI visibility: TailoringToolbar auto-hides when no suggestions"
    - "next/navigation mock pattern for testing components with useRouter"

key-files:
  created:
    - src/components/tailoring/match-score-badge.tsx
    - src/components/tailoring/match-score-breakdown.tsx
    - src/components/tailoring/inline-diff-bullet.tsx
    - src/components/tailoring/accept-reject-controls.tsx
    - src/components/tailoring/swap-suggestion-card.tsx
    - src/components/tailoring/tailoring-toolbar.tsx
    - src/components/tailoring/latex-diff-view.tsx
    - src/components/tailoring/tailored-bullet.tsx
    - src/components/tailoring/entry-swap-suggestions.tsx
    - src/__tests__/match-score-ui.test.tsx
    - src/__tests__/inline-diff-ui.test.tsx
  modified:
    - src/components/editor/experience-entry-form.tsx
    - src/components/editor/project-entry-form.tsx
    - src/components/editor/editor-panel.tsx
    - src/components/editor/preview-panel.tsx
    - src/__tests__/split-pane.test.tsx

key-decisions:
  - "TailoredBullet wrapper pattern for conditional diff overlay"
  - "EntrySwapSuggestions as separate component below entries"
  - "TailoringToolbar auto-hides when suggestions.length === 0"
  - "LatexDiffView in preview panel below PDF iframe when toggled"

patterns-established:
  - "Conditional overlay pattern: TailoredBullet checks store for matching suggestion, renders diff or passes through children"
  - "Score color coding: emerald > 70, amber 40-70, red < 40"

requirements-completed: [TAIL-02, TAIL-05]

# Metrics
duration: 8min
completed: 2026-03-12
---

# Phase 4 Plan 06: Match Score UI + Inline Diff UI Summary

**Match score badge with expandable per-category breakdown, word-level inline diff bullets with accept/reject controls, swap suggestion cards, tailoring toolbar with batch operations, and LaTeX diff view for power users -- all integrated into the editor layout**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-12T01:05:17Z
- **Completed:** 2026-03-12T01:13:30Z
- **Tasks:** 3
- **Files modified:** 16

## Accomplishments
- Match score badge displays percentage with dynamic color coding (red/yellow/green) and expandable per-category breakdown with matched/missing terms
- Word-level inline diff rendering with red strikethrough (removed) and green highlight (added) per bullet suggestion
- Per-bullet accept/reject controls with visual state feedback (pending/accepted/rejected)
- Swap suggestion cards with collapsible reason display and relevance scores
- Tailoring toolbar with batch Accept All/Reject All, re-tailor navigation, LaTeX diff toggle, and intensity display
- LaTeX diff view with line-level diff highlighting and line numbers for power users
- Seamless editor integration via TailoredBullet wrapper pattern on experience and project forms
- 30 new tests across 2 test files (12 match-score-ui + 18 inline-diff-ui)

## Task Commits

Each task was committed atomically:

1. **Task 1: Build match score badge and breakdown components with TDD** - `43c32ff` (feat)
2. **Task 2: Build inline diff, accept/reject, swap card, toolbar, and LaTeX diff components with TDD** - `5775e35` (feat)
3. **Task 3: Integrate tailoring components into editor layout** - `492371e` (feat)

## Files Created/Modified
- `src/components/tailoring/match-score-badge.tsx` - Percentage badge with dynamic color, click to expand breakdown
- `src/components/tailoring/match-score-breakdown.tsx` - Expandable panel with per-category scores and term details
- `src/components/tailoring/inline-diff-bullet.tsx` - Word-level diff rendering with red/green highlighting
- `src/components/tailoring/accept-reject-controls.tsx` - Per-suggestion accept/reject buttons with visual state
- `src/components/tailoring/swap-suggestion-card.tsx` - Collapsible card for bank swap suggestions
- `src/components/tailoring/tailoring-toolbar.tsx` - Toolbar with batch controls, re-tailor, LaTeX toggle
- `src/components/tailoring/latex-diff-view.tsx` - Line-level LaTeX diff view for power users
- `src/components/tailoring/tailored-bullet.tsx` - Conditional wrapper that overlays diff on existing bullets
- `src/components/tailoring/entry-swap-suggestions.tsx` - Swap suggestion cards per entry
- `src/__tests__/match-score-ui.test.tsx` - 12 tests for badge and breakdown components
- `src/__tests__/inline-diff-ui.test.tsx` - 18 tests for diff, controls, toolbar, and LaTeX view
- `src/components/editor/experience-entry-form.tsx` - Added TailoredBullet wrapper and swap suggestions
- `src/components/editor/project-entry-form.tsx` - Added TailoredBullet wrapper and swap suggestions
- `src/components/editor/editor-panel.tsx` - Added TailoringToolbar import and rendering
- `src/components/editor/preview-panel.tsx` - Added LatexDiffView integration
- `src/__tests__/split-pane.test.tsx` - Added next/navigation and tailoring store mocks

## Decisions Made
- Used TailoredBullet wrapper pattern to conditionally overlay diff UI on existing bullet form controls without deeply modifying each entry form
- Created EntrySwapSuggestions as a separate component rendered below entries rather than inline
- TailoringToolbar auto-hides when no suggestions exist (returns null)
- LatexDiffView integrated in preview panel below PDF iframe, only shown when toggled and rawLatex is available
- Score color coding follows industry convention: green > 70%, amber 40-70%, red < 40%

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed split-pane test regression from TailoringToolbar integration**
- **Found during:** Task 3 (Editor integration)
- **Issue:** Adding TailoringToolbar to EditorPanel broke split-pane tests -- useRouter requires app router mount, and dynamic section-list import needed async waitFor
- **Fix:** Added next/navigation mock and tailoring store mock to split-pane tests; changed section-list assertion to async waitFor
- **Files modified:** src/__tests__/split-pane.test.tsx
- **Verification:** All 10 split-pane tests pass
- **Committed in:** 492371e (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Essential fix to maintain existing test suite. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All tailoring UI components built and tested
- Ready for 04-07 (Integration + human checkpoint) which will wire up the full tailoring flow end-to-end
- PDF preview updates live as suggestions are accepted (via existing debounced compile)

---
*Phase: 04-ai-tailoring*
*Completed: 2026-03-12*
