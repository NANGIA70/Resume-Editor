---
phase: 05-analysis-feedback
plan: 01
subsystem: analysis
tags: [ats, heuristic, scoring, client-side, resume-analysis]

requires:
  - phase: 04-ai-tailoring
    provides: ResumeDocument model, JDAnalysis type, resume-rules.ts constants

provides:
  - Shared analysis types (ATSSeverity, ATSIssue, ATSHeuristicResult, SectionScore, SectionIssue)
  - Client-side ATS heuristic scoring engine (computeATSHeuristic)
  - 16 individual ATS checks across 3 severity levels

affects: [05-02-section-analysis, 05-04-realtime-score, analysis-ui]

tech-stack:
  added: []
  patterns:
    - "Check function pattern: each ATS check is an isolated function returning ATSIssue[]"
    - "BulletContext type for associating bullets with parent section/entry IDs"
    - "Visibility filtering: all checks skip invisible sections/entries/bullets"

key-files:
  created:
    - src/lib/analysis/analysis-types.ts
    - src/lib/analysis/ats-heuristic.ts
    - src/__tests__/ats-heuristic.test.ts
  modified: []

key-decisions:
  - "Score formula: 100 - (critical*15 + warning*5 + info*1), floor at 0"
  - "16 checks: 4 critical, 10 warning, 6 info -- covering contact, sections, verbs, length, quantification, filler, buzzwords, skills cross-reference"
  - "Shared analysis-types.ts created early for 05-02 consumption"
  - "Constants extracted inline rather than importing from resume-rules.ts prompts (avoids pulling prompt strings into client bundle)"

patterns-established:
  - "Check function pattern: checkXNN(sections) -> ATSIssue[] for isolated, testable checks"
  - "BulletContext for attributing issues to specific sections/entries/bullets"
  - "Visibility-aware analysis: always filter by visible flag before processing"

requirements-completed: [ANLZ-01]

duration: 6min
completed: 2026-03-16
---

# Phase 5 Plan 01: ATS Heuristic Scoring Engine Summary

**Client-side ATS heuristic scoring engine with 16 checks across 3 severity levels, shared analysis types, and 41 TDD tests**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-16T18:49:59Z
- **Completed:** 2026-03-16T18:56:47Z
- **Tasks:** 1 (TDD: RED/GREEN/REFACTOR)
- **Files created:** 3

## Accomplishments
- Defined shared analysis types (ATSSeverity, ATSIssue, ATSHeuristicResult, SectionScore, SectionIssue) for the entire analysis layer
- Built ATS heuristic scoring engine with 16 checks: 4 critical (missing contact, no experience, no skills, non-standard titles), 10 warning (missing dates, weak verbs, length, bullet count, repeated verbs, unused skills, no quantification, JD-aware summary), 6 info (LinkedIn, GitHub, per-bullet quantification, filler words, buzzwords, missing org/location)
- Score formula: start at 100, deduct 15/5/1 per critical/warning/info, floor at 0
- JD-aware checks activate only when JDAnalysis is provided (e.g., missing summary for senior roles)
- All checks respect visibility flags on sections, entries, and bullets
- Performance: under 5ms for a typical resume (well within 16ms frame budget)

## Task Commits

Each TDD phase was committed atomically:

1. **RED: Failing tests** - `6624610` (test)
2. **GREEN: Implementation** - `9494c91` (feat)
3. **REFACTOR: Cleanup** - `53c3496` (refactor)

## Files Created/Modified
- `src/lib/analysis/analysis-types.ts` - Shared types for ATS and section analysis (ATSSeverity, ATSIssue, ATSHeuristicResult, SectionScore, SectionIssue)
- `src/lib/analysis/ats-heuristic.ts` - ATS heuristic scoring engine with computeATSHeuristic function and 16 check functions
- `src/__tests__/ats-heuristic.test.ts` - 41 test cases covering all checks, scoring formula, edge cases, JD-aware checks, performance

## Decisions Made
- Score formula uses simple additive deductions (critical=-15, warning=-5, info=-1) for predictability and debuggability
- Constants (banned verbs, filler words, buzzwords) extracted inline rather than importing from resume-rules.ts prompt strings to avoid pulling prompt text into client bundle
- analysis-types.ts created with SectionScore/SectionIssue types for 05-02 consumption even though this plan only uses ATSIssue/ATSHeuristicResult
- ATS-safe titles include "custom" to avoid flagging user-defined custom sections that have the "custom" type

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Shared analysis types ready for 05-02 (section-level analysis)
- computeATSHeuristic ready for integration into UI (05-04 real-time score updates)
- 41 tests provide regression safety for future analysis layer changes
- Ready for 05-02-PLAN.md (section-level scoring engine)

---
*Phase: 05-analysis-feedback*
*Completed: 2026-03-16*
