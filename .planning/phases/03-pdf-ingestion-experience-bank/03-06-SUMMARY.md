---
phase: 03-pdf-ingestion-experience-bank
plan: 06
subsystem: ui, database
tags: [experience-bank, shadcn, tabs, dialog, seed, crud, zustand]

requires:
  - phase: 03-01
    provides: "SQLite database, bank repository, bank API routes"
  - phase: 03-03
    provides: "Upload UI, parse review flow, acceptParse in store"
  - phase: 03-05
    provides: "Onboarding UI, choice-based getting started"
provides:
  - "/bank page with category tabs, CRUD forms, entry cards"
  - "BankSeedDialog for importing parsed resume entries to the bank"
  - "Post-parse seeding flow via showSeedDialog in resume store"
  - "Navigation between editor and experience bank"
affects: [04-ai-tailoring]

tech-stack:
  added: [shadcn/ui dialog, shadcn/ui tabs, shadcn/ui checkbox]
  patterns: [client-side category filtering, fetch-based CRUD, post-parse seeding]

key-files:
  created:
    - src/app/bank/page.tsx
    - src/components/bank/bank-page.tsx
    - src/components/bank/bank-entry-list.tsx
    - src/components/bank/bank-entry-card.tsx
    - src/components/bank/bank-entry-form.tsx
    - src/components/bank/bank-category-tabs.tsx
    - src/components/bank/bank-seed-dialog.tsx
    - src/components/ui/dialog.tsx
    - src/components/ui/tabs.tsx
    - src/components/ui/checkbox.tsx
    - src/__tests__/bank-ui.test.ts
    - src/__tests__/bank-seed.test.ts
  modified:
    - src/app/page.tsx
    - src/lib/store/resume-store.ts

key-decisions:
  - "Native HTML select for form category instead of shadcn Select -- simpler controlled behavior in forms"
  - "Client-side category filtering instead of re-fetching from API -- reduces server calls, entries already loaded"
  - "Custom modal overlay for seed dialog instead of Dialog component -- avoids base-ui portal issues in test environment"
  - "showSeedDialog as ephemeral store state (not persisted) -- only relevant immediately after parse acceptance"

patterns-established:
  - "Fetch-based CRUD pattern: components call /api/bank endpoints, refresh on mutation"
  - "Category tabs with count badges via client-side aggregation"
  - "Expandable entry card pattern: collapsed summary, click to expand details"
  - "Post-action dialog trigger: acceptParse -> showSeedDialog -> BankSeedDialog"

requirements-completed: [INPT-03]

duration: 23min
completed: 2026-03-11
---

# Phase 03 Plan 06: Experience Bank UI & Seeding Summary

**Full experience bank management UI with /bank page, category tabs, CRUD forms, and post-parse seeding dialog that imports parsed resume entries into the persistent bank**

## Performance

- **Duration:** 23 min
- **Started:** 2026-03-11T01:25:14Z
- **Completed:** 2026-03-11T03:48:18Z
- **Tasks:** 2 of 3 complete (Task 3 is checkpoint:human-verify)
- **Files created:** 12
- **Files modified:** 2

## Accomplishments
- Built /bank page with 9 category tabs (All, Jobs, Projects, Education, Skills, Certifications, Awards, Volunteer, Publications) with live count badges
- Created expandable entry cards with title, organization, date range, skill badges, edit/archive actions with confirmation
- Built create/edit form with all entry fields including dynamic bullet point management
- Created bank seed dialog that extracts entries from parsed resume, maps section types to bank categories, and bulk-imports via /api/bank/seed
- Updated resume store to trigger seed dialog after accepting a parsed resume (showSeedDialog)
- Added "Experience Bank" navigation link in main editor header
- 33 new tests across bank-ui and bank-seed test files

## Task Commits

Each task was committed atomically:

1. **Task 1: Build experience bank page with category tabs, entry list, and CRUD forms** - `86f252e` (feat)
2. **Task 2: Build bank seed dialog and post-parse seeding flow** - `e14bb3d` (feat)
3. **Task 3: Verify experience bank and seeding flow end-to-end** - checkpoint:human-verify (pending)

## Files Created/Modified
- `src/app/bank/page.tsx` - /bank route page with back-to-editor link and header
- `src/components/bank/bank-page.tsx` - Main bank management component with fetch, category tabs, CRUD operations
- `src/components/bank/bank-entry-list.tsx` - Sorted entry list with empty state
- `src/components/bank/bank-entry-card.tsx` - Expandable card with edit/archive actions and date formatting
- `src/components/bank/bank-entry-form.tsx` - Create/edit form with validation and dynamic bullets
- `src/components/bank/bank-category-tabs.tsx` - 9-tab category filter with count badges
- `src/components/bank/bank-seed-dialog.tsx` - Post-parse dialog with select-all, category mapping, bulk import
- `src/components/ui/dialog.tsx` - shadcn/ui dialog component (installed)
- `src/components/ui/tabs.tsx` - shadcn/ui tabs component (installed)
- `src/components/ui/checkbox.tsx` - shadcn/ui checkbox component (installed)
- `src/app/page.tsx` - Added Experience Bank nav link and BankSeedDialog rendering
- `src/lib/store/resume-store.ts` - Added showSeedDialog state and acceptParse trigger
- `src/__tests__/bank-ui.test.ts` - 20 tests for tabs, cards, form, list, page
- `src/__tests__/bank-seed.test.ts` - 13 tests for seed dialog, mapping, store

## Decisions Made
- Used native HTML `<select>` for the form category picker instead of shadcn Select to avoid complexity with base-ui controlled state in forms
- Client-side category filtering rather than re-fetching from API on tab change -- all entries are already loaded
- Custom modal overlay for seed dialog to avoid base-ui Dialog portal issues in test environments
- showSeedDialog stored as ephemeral state (not persisted to localStorage) since it's only relevant immediately after parse acceptance

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Installed missing shadcn/ui components**
- **Found during:** Task 1 (Bank page with tabs, dialog, checkboxes)
- **Issue:** Dialog, Tabs, and Checkbox components from shadcn/ui not yet installed
- **Fix:** Ran `npx shadcn@latest add dialog tabs checkbox`
- **Files modified:** src/components/ui/dialog.tsx, src/components/ui/tabs.tsx, src/components/ui/checkbox.tsx
- **Verification:** Components imported and rendered successfully in bank components
- **Committed in:** 86f252e (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Minor -- installing pre-requisite UI components. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Tasks 1-2 complete; Task 3 (human verification) pending
- After verification: Phase 3 complete, ready for Phase 4 (AI Tailoring)
- Experience bank provides the full professional inventory needed for AI content selection

---
*Phase: 03-pdf-ingestion-experience-bank*
*Completed: 2026-03-11 (pending checkpoint verification)*
