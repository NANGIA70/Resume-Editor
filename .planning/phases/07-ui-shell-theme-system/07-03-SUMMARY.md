---
phase: 07-ui-shell-theme-system
plan: "03"
subsystem: ui
tags: [semantic-tokens, dark-mode, tailwind, color-migration, design-system]

# Dependency graph
requires:
  - phase: 07-ui-shell-theme-system
    provides: "ThemeProvider, @custom-variant CSS fix, semantic CSS custom properties in globals.css"
provides:
  - "All 39 component and route-page files migrated from hardcoded Tailwind colors to semantic tokens"
  - "Zero bg-gray-*, text-gray-*, border-gray-*, bg-white, bg-blue-*, text-blue-* in src/components/ or route pages"
  - "Status/diff colors (red/amber/emerald/green) retain specific hues with dark: variant overrides"
  - "Interactive blue elements migrated to primary/primary-foreground semantic tokens"
  - "Error text migrated to text-destructive semantic token"
affects: [phase-08, phase-09, phase-10, phase-11]

# Tech tracking
tech-stack:
  added: []
  patterns: [semantic-color-tokens, dark-variant-overrides-for-status-colors, primary-token-for-interactive-elements]

key-files:
  created: []
  modified:
    - src/components/resume-form.tsx
    - src/components/analysis/ats-detail-panel.tsx
    - src/components/analysis/section-feedback-panel.tsx
    - src/components/bank/bank-entry-card.tsx
    - src/components/bank/bank-seed-dialog.tsx
    - src/components/analysis/explanation-panel.tsx
    - src/components/upload/resume-dropzone.tsx
    - src/components/tailoring/tailoring-toolbar.tsx
    - src/components/upload/parse-progress.tsx
    - src/components/tailoring/match-score-breakdown.tsx
    - src/components/tailoring/swap-suggestion-card.tsx
    - src/components/tailoring/latex-diff-view.tsx
    - src/components/jd/intensity-selector.tsx
    - src/components/analysis/section-score-bar.tsx
    - src/components/editor/preview-panel.tsx
    - src/components/onboarding/option-card.tsx
    - src/components/jd/saved-jd-list.tsx
    - src/components/analysis/bullet-ats-indicator.tsx
    - src/components/analysis/ats-indicator.tsx
    - src/components/tailoring/match-score-badge.tsx
    - src/components/tailoring/inline-diff-bullet.tsx
    - src/components/tailoring/accept-reject-controls.tsx
    - src/components/editor/preview-toolbar.tsx
    - src/components/bank/bank-page.tsx
    - src/components/template-selector.tsx
    - src/components/analysis/confidence-badge.tsx
    - src/components/analysis/ats-score-badge.tsx
    - src/components/editor/editor-panel.tsx
    - src/components/editor/editor-layout.tsx
    - src/components/editor/editor-toolbar.tsx
    - src/components/bank/bank-entry-form.tsx
    - src/components/bank/bank-entry-list.tsx
    - src/components/jd/jd-input-form.tsx
    - src/components/jd/keyword-tag-editor.tsx
    - src/components/tailoring/tailored-bullet.tsx
    - src/components/onboarding/getting-started.tsx
    - src/components/upload/parse-review-banner.tsx
    - src/app/(app)/bank/page.tsx
    - src/app/(app)/jd/page.tsx
    - src/__tests__/ats-ui.test.tsx

key-decisions:
  - "LaTeX diff view uses zinc-950/zinc-300 instead of gray for always-dark code block background"
  - "Info severity dot changed from bg-blue-500 to bg-primary for theme consistency"
  - "text-red-600 for error messages replaced with text-destructive semantic token"

patterns-established:
  - "Semantic token mapping: bg-background (page), bg-card (surfaces), bg-muted (subtle), text-foreground (primary text), text-muted-foreground (secondary text), border-border"
  - "Primary token mapping: bg-primary (action), text-primary (interactive text), text-primary-foreground (text on primary bg)"
  - "Status colors keep hue-specific classes with dark: variant overrides (e.g., bg-emerald-100 dark:bg-emerald-900/30)"

requirements-completed: [SHELL-03]

# Metrics
duration: 17min
completed: 2026-03-18
---

# Phase 7 Plan 03: Color Token Migration Summary

**Migrated 39 component and route-page files (~250 hardcoded Tailwind color classes) to semantic design tokens with dark: variant overrides on status/diff colors**

## Performance

- **Duration:** 17 min
- **Started:** 2026-03-18T21:34:53Z
- **Completed:** 2026-03-18T21:51:59Z
- **Tasks:** 2
- **Files modified:** 40

## Accomplishments

- Migrated all bg-gray-*, text-gray-*, border-gray-*, bg-white to semantic tokens (bg-background, bg-card, bg-muted, text-foreground, text-muted-foreground, border-border)
- Migrated all bg-blue-*, text-blue-*, border-blue-*, ring-blue-* to primary tokens (bg-primary, text-primary, border-primary/30, ring-primary)
- Added dark: variant overrides on 32 status/diff color instances (emerald/amber/red severity badges, green/red diff highlights)
- Replaced text-red-600 error text with text-destructive semantic token across 3 files
- Discovered and migrated 2 additional files not in original plan (getting-started.tsx, parse-review-banner.tsx)
- Updated ATS UI test assertion from bg-blue to bg-primary for info severity dot

## Task Commits

Each task was committed atomically:

1. **Task 1: Migrate 39 component and route-page files from hardcoded colors to semantic tokens** - `5abb503` (feat)
2. **Task 2: Update test assertions and verify full test suite passes** - `3ba2c50` (test)

## Files Created/Modified

- `src/components/resume-form.tsx` - Migrated 14 occurrences (inputs, labels, buttons, fieldsets)
- `src/components/analysis/ats-detail-panel.tsx` - Migrated 13 occurrences (severity config, panel container, issue text)
- `src/components/analysis/section-feedback-panel.tsx` - Migrated 13 occurrences (mode badge, collapse indicator, issue items)
- `src/components/bank/bank-entry-card.tsx` - Migrated 13 occurrences (card border/bg, text, icons)
- `src/components/bank/bank-seed-dialog.tsx` - Migrated 12 occurrences (dialog container, text, borders)
- `src/components/analysis/explanation-panel.tsx` - Migrated 11 occurrences (rationale text, keyword badges, section headers)
- `src/components/upload/resume-dropzone.tsx` - Migrated 10 occurrences (dropzone border/bg, icon, text)
- `src/components/tailoring/tailoring-toolbar.tsx` - Migrated 10 occurrences (loading state, error state, intensity badge)
- `src/components/upload/parse-progress.tsx` - Migrated 9 occurrences (step icons, text colors, error message)
- `src/components/tailoring/match-score-breakdown.tsx` - Migrated 9 occurrences (labels, progress bar, popup)
- `src/components/tailoring/swap-suggestion-card.tsx` - Migrated 9 occurrences (card border/bg, icon, relevance badge)
- `src/components/tailoring/latex-diff-view.tsx` - Changed gray-950/gray-300 to zinc-950/zinc-300 for code block
- `src/components/jd/intensity-selector.tsx` - Migrated 8 occurrences (selected/unselected states, dots)
- `src/components/analysis/section-score-bar.tsx` - Migrated 7 occurrences (label, score, progress bar bg)
- `src/components/editor/preview-panel.tsx` - Migrated 6 occurrences (bg, text, spinner)
- `src/components/onboarding/option-card.tsx` - Migrated 6 occurrences (border, icon, badge, text)
- `src/components/jd/saved-jd-list.tsx` - Migrated 6 occurrences (empty state, card, text)
- `src/components/analysis/bullet-ats-indicator.tsx` - Migrated 6 occurrences (severity config, ring, close button)
- `src/components/template-selector.tsx` - Migrated 6 occurrences (heading, cards, selected badge)
- `src/components/editor/preview-toolbar.tsx` - Migrated bg-white to bg-card, spinner to text-primary
- `src/components/bank/bank-page.tsx` - Migrated 5 occurrences (text, containers)
- `src/components/analysis/ats-indicator.tsx` - Changed info dot from bg-blue-500 to bg-primary
- `src/components/tailoring/match-score-badge.tsx` - Added dark: variants on score color function
- `src/components/tailoring/inline-diff-bullet.tsx` - Added dark: variants on diff colors
- `src/components/tailoring/accept-reject-controls.tsx` - Added dark: variants on accept/reject states
- `src/components/analysis/confidence-badge.tsx` - Added dark: variants on confidence colors
- `src/components/analysis/ats-score-badge.tsx` - Added dark: variants on score color function
- `src/components/editor/editor-panel.tsx` - Changed loading skeleton bg-gray-100 to bg-muted
- `src/components/editor/editor-layout.tsx` - Changed mobile tab bar bg-white to bg-card
- `src/components/editor/editor-toolbar.tsx` - Changed toolbar bg-white to bg-card
- `src/components/bank/bank-entry-form.tsx` - Changed text-red-600 to text-destructive
- `src/components/bank/bank-entry-list.tsx` - Changed text-gray-500 to text-muted-foreground
- `src/components/jd/jd-input-form.tsx` - Migrated blue link and red error text
- `src/components/jd/keyword-tag-editor.tsx` - Changed blue-400 edit input to primary/40
- `src/components/tailoring/tailored-bullet.tsx` - Changed blue-100/blue-50 to primary/15/primary/5
- `src/components/onboarding/getting-started.tsx` - Migrated 4 occurrences (bg, heading, text)
- `src/components/upload/parse-review-banner.tsx` - Migrated blue banner to primary tokens
- `src/app/(app)/bank/page.tsx` - Migrated page bg, header, nav link, heading
- `src/app/(app)/jd/page.tsx` - Migrated page bg, header, nav link, all headings
- `src/__tests__/ats-ui.test.tsx` - Updated bg-blue assertion to bg-primary

## Decisions Made

- LaTeX diff view (`latex-diff-view.tsx`) uses `zinc-950`/`zinc-300` instead of gray variants because it's an always-dark code viewer that shouldn't follow the theme system
- Info severity level changed from `bg-blue-500` to `bg-primary` to use the semantic token system, making info indicators automatically adapt to the theme
- Error text across forms changed from `text-red-600` to `text-destructive` which is already defined as a semantic token in globals.css

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Migrated 2 additional files not in plan**
- **Found during:** Task 1 (verification grep after migrating planned 37 files)
- **Issue:** `getting-started.tsx` and `parse-review-banner.tsx` in src/components/ had hardcoded gray/blue classes but were not listed in the plan's 38-file manifest
- **Fix:** Applied the same semantic token mapping to both files
- **Files modified:** src/components/onboarding/getting-started.tsx, src/components/upload/parse-review-banner.tsx
- **Verification:** Post-migration grep shows zero gray/blue remnants in src/components/
- **Committed in:** 5abb503 (part of Task 1 commit)

---

**Total deviations:** 1 auto-fixed (missing critical - completeness)
**Impact on plan:** Expanded scope by 2 files to ensure zero hardcoded colors remain. No scope creep beyond the plan's stated goal.

## Issues Encountered

- 11 pre-existing test failures in `jd-analyzer.test.ts` (1) and `tailoring-prompts.test.ts` (10) are unrelated to this migration -- they test AI prompt content, not UI colors. Same 814/825 pass rate as reported in 07-01 SUMMARY.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All v1 components now use semantic design tokens, fully compatible with dark mode
- Toggling themes via ThemeToggle will produce correct, consistent visuals across the entire app
- SHELL-03 requirement (dark mode support) is now complete
- Phase 7 UI Shell is ready for Phase 8 (Resume Management) which can build on the semantic token system

---
*Phase: 07-ui-shell-theme-system*
*Completed: 2026-03-18*
