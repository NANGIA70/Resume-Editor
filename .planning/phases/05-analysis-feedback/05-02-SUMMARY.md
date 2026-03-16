---
phase: 05-analysis-feedback
plan: 02
subsystem: analysis
tags: [scoring, section-analysis, dual-mode, tdd, resume-quality]

requires:
  - phase: 05-analysis-feedback/01
    provides: Shared analysis types (SectionScore, SectionIssue)
provides:
  - Per-section scoring functions for all resume section types
  - Dual-mode feedback (general + JD-specific)
  - Concrete fix suggestion generator with rewrite examples
  - Integration function scoreSections() dispatching to type-specific scorers
affects: [05-analysis-feedback/04, 05-analysis-feedback/05]

tech-stack:
  added: []
  patterns: [dual-mode scoring, type-dispatch scorer, severity-sorted issues, concrete suggestion generation]

key-files:
  created:
    - src/lib/analysis/section-scorer.ts
    - src/__tests__/section-scorer.test.ts
  modified: []

key-decisions:
  - "Point-based scoring per section type with clear rubric (experience: 40+30+15+15, skills: 60+40 or 40+40+20, education: 50+30+20, summary: 20+30+30+20)"
  - "Inline constants for banned verbs/filler/buzzwords (same as ATS heuristic) to avoid importing prompt strings into client bundle"
  - "Immutable sort for issues array to avoid side effects"
  - "Generic scorer for unknown/custom section types using basic presence/content/structure heuristic"

patterns-established:
  - "Type-dispatch scoring: scoreSections() routes to type-specific scorer per section type"
  - "Dual-mode pattern: all scorers accept optional JDAnalysis, redistribute points accordingly"
  - "Concrete suggestion pattern: issues include actual bullet text with specific rewrite examples"

requirements-completed: [ANLZ-02]

duration: 7min
completed: 2026-03-16
---

# Phase 5 Plan 2: Section-Level Analysis Engine Summary

**Per-section scoring algorithm with dual-mode feedback (general + JD-specific), concrete fix suggestions with rewrite examples, and 33 TDD tests**

## Performance

- **Duration:** 7 min
- **Started:** 2026-03-16T19:01:05Z
- **Completed:** 2026-03-16T19:08:13Z
- **Tasks:** 1 (TDD: RED + GREEN + REFACTOR)
- **Files modified:** 2

## Accomplishments
- Built per-section scoring engine producing 0-100 scores for experience, skills, education, summary, and generic section types
- Dual-mode scoring: general resume quality always available, JD-specific keyword alignment added when JDAnalysis is loaded
- Concrete fix suggestions reference actual bullet text with specific rewrite examples (e.g., "Change 'Responsible for...' to 'Developing various web applications'")
- Issues sorted by severity (critical > warning > info) for progressive disclosure UI
- Client-side scoring runs in under 1ms (well under 8ms target)

## Task Commits

Each task was committed atomically:

1. **Task 1 (RED): Write failing tests** - `38b9df1` (test)
2. **Task 1 (GREEN): Implement section scorer** - `a83fb28` (feat)
3. **Task 1 (REFACTOR): Clean up implementation** - `f6b8554` (refactor)

## Files Created/Modified
- `src/lib/analysis/section-scorer.ts` - Per-section scoring engine with 5 exported scorer functions and 1 integration function
- `src/__tests__/section-scorer.test.ts` - 33 TDD test cases covering all section types, edge cases, dual-mode, and performance

## Decisions Made
- Used point-based scoring with clear rubric per section type (experience: bullet quality 40 + structure 30 + language 15 + completeness 15; skills: coverage 40-60 + structure 20-40 + JD alignment 0-40; education: completeness 50 + format 30 + relevance 0-20; summary: presence 20 + length 30 + content quality 30 + language 20)
- Inline constants for banned verbs/filler/buzzwords rather than importing from resume-rules.ts -- avoids pulling large prompt strings into client bundle while keeping the same word lists
- Generic scorer for unknown section types (projects, certifications, awards, custom) using basic presence/content/structure heuristic
- Immutable sort for issues to avoid mutating the input array

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Section scoring engine complete, ready for real-time score updates (05-04) and analysis UI (05-05)
- Ready for 05-03 (explanation annotations)

---
*Phase: 05-analysis-feedback*
*Completed: 2026-03-16*
