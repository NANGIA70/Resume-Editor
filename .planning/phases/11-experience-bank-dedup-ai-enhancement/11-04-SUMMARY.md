---
phase: 11-experience-bank-dedup-ai-enhancement
plan: 04
subsystem: ai, ui
tags: [claude, cover-letter, latex, pdf, tabularx, anthropic, dialog]

# Dependency graph
requires:
  - phase: 06-auth-database-foundation
    provides: requireAuth, getAnthropicClientForUser, session management
  - phase: 08-resume-management
    provides: /api/resumes endpoints for resume selection
provides:
  - Cover letter generation service (table and prose formats) via Claude
  - /api/cover-letter endpoint for content generation
  - /api/cover-letter/pdf endpoint for LaTeX-to-PDF compilation
  - CoverLetterDialog component with format selector and resume picker
  - CoverLetterPreview component with editable textarea and PDF download
  - JD page integration with Generate Cover Letter button
affects: [jd-page, cover-letter-templates, pdf-compilation]

# Tech tracking
tech-stack:
  added: []
  patterns: [cover-letter-latex-template, dual-format-generation, client-side-latex-rebuild]

key-files:
  created:
    - src/lib/ai/prompts/cover-letter-table.ts
    - src/lib/ai/prompts/cover-letter-prose.ts
    - src/lib/ai/cover-letter-service.ts
    - src/app/api/cover-letter/route.ts
    - src/app/api/cover-letter/pdf/route.ts
    - src/components/jd/cover-letter-dialog.tsx
    - src/components/jd/cover-letter-preview.tsx
    - src/__tests__/cover-letter-service.test.ts
  modified:
    - src/app/(app)/jd/page.tsx

key-decisions:
  - "buildCoverLetterLatex as shared utility imported client-side for preview rebuild"
  - "Resume selector in dialog rather than auto-selecting most recent"
  - "Phone field in dialog rather than profile settings (not yet stored in DB)"
  - "Full-screen overlay for preview instead of inline panel for maximum editing space"

patterns-established:
  - "Cover letter LaTeX template: letter documentclass with charter font, tabularx/booktabs for table format, shaded header banner"
  - "Dual-format AI generation: same service with format-specific system prompts"
  - "Client-side LaTeX rebuild for edited content before PDF compilation"

requirements-completed: [AITL-03]

# Metrics
duration: 7min
completed: 2026-03-19
---

# Phase 11 Plan 04: Cover Letter Generation Summary

**Claude-powered cover letter generation with table/prose formats, LaTeX PDF compilation, editable preview, and JD page integration**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-19T23:43:48Z
- **Completed:** 2026-03-19T23:51:28Z
- **Tasks:** 2
- **Files created/modified:** 9

## Accomplishments
- Table-format cover letter prompt producing two-column tabularx requirement-to-experience mapping with honest gap disclosure
- Standard prose prompt producing 3-4 paragraph professional cover letters
- Cover letter service with Claude Sonnet generation, LaTeX template wrapping, and special character escaping
- API routes for content generation (POST /api/cover-letter) and PDF compilation (POST /api/cover-letter/pdf)
- CoverLetterDialog with format selector, resume picker, company/recipient inputs, and loading states
- CoverLetterPreview with full-screen editable textarea and Download PDF button
- JD page integration with "Generate Cover Letter" outline button visible when JD is analyzed
- 9 TDD tests covering LaTeX structure, escaping, format headers, and Claude mock calls

## Task Commits

Each task was committed atomically:

1. **Task 1: Create cover letter prompts, service, and API routes with tests** - `d3fc9af` (feat)
2. **Task 2: Build cover letter dialog, preview components, and integrate into JD page** - `2b07501` (feat)

_Note: Task 1 files were committed alongside plan 11-01 due to parallel execution race condition. All files are present and tests pass._

## Files Created/Modified
- `src/lib/ai/prompts/cover-letter-table.ts` - System prompt for table-format cover letter (tabularx mapping)
- `src/lib/ai/prompts/cover-letter-prose.ts` - System prompt for standard prose cover letter (3-4 paragraphs)
- `src/lib/ai/cover-letter-service.ts` - Generation service: generateCoverLetterContent, buildCoverLetterLatex, generateCoverLetter
- `src/app/api/cover-letter/route.ts` - POST endpoint for Claude-powered content generation with Zod validation
- `src/app/api/cover-letter/pdf/route.ts` - POST endpoint for LaTeX-to-PDF compilation via compileLatex
- `src/components/jd/cover-letter-dialog.tsx` - Format selection dialog with resume picker, company/recipient inputs
- `src/components/jd/cover-letter-preview.tsx` - Full-screen editable preview with Download PDF functionality
- `src/app/(app)/jd/page.tsx` - Added Generate Cover Letter button, dialog/preview integration, session hooks
- `src/__tests__/cover-letter-service.test.ts` - 9 tests for buildCoverLetterLatex and generateCoverLetterContent

## Decisions Made
- **buildCoverLetterLatex as shared utility:** Exported for client-side import so the preview can rebuild LaTeX with edited content without an extra API call. The function has no server-side dependencies (only escapeLatex).
- **Resume selector in dialog:** Rather than auto-selecting the most recent resume, the dialog fetches all resumes and lets the user choose. Better UX when users have multiple resumes for different roles.
- **Phone as dialog field:** Since phone number is not stored in the user profile/settings, it's an optional input in the cover letter dialog. Future improvement: add phone to settings/profile.
- **Full-screen overlay preview:** CoverLetterPreview uses a fixed full-screen overlay rather than inline panel, giving maximum space for editing LaTeX body content.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Parallel execution race condition with commit d3fc9af**
- **Found during:** Task 1 commit
- **Issue:** Plan 11-01 executor committed Task 1 files (cover-letter-service, prompts, API routes, tests) as part of its batch commit d3fc9af
- **Fix:** Verified all files are present, content matches, and tests pass. Proceeded without re-committing.
- **Impact:** Task 1 commit hash is shared with plan 11-01. No code changes needed.

---

**Total deviations:** 1 (parallel execution race condition)
**Impact on plan:** No functional impact. All files exist, all tests pass.

## Issues Encountered
- Parallel plan 11-03 modified `src/app/(app)/jd/page.tsx` adding DeepAnalysisToggle. Integrated cover letter changes on top of those modifications without conflict.
- Pre-existing test failures in `tailoring-prompts.test.ts`, `jd-analyzer.test.ts`, and `compile-api.test.ts` (12 failures) are from parallel plan 11-03 modifications to `tailor-balanced.ts` and unrelated to cover letter changes.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Cover letter generation fully integrated into JD page
- Users can generate table or prose cover letters and download as PDF
- Future enhancements: phone number in profile settings, HTML preview alongside textarea, cover letter history/saving

## Self-Check: PASSED

All 9 created files verified present. Both task commits (d3fc9af, 2b07501) confirmed in git history.

---
*Phase: 11-experience-bank-dedup-ai-enhancement*
*Completed: 2026-03-19*
