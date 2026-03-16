# Phase 5: Analysis & Feedback - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

ATS compatibility checks, section-by-section resume feedback, explanation annotations for AI suggestions, and real-time score updates. This is the analysis/coaching layer that makes ResumeForge educational — users understand WHY changes improve their resume, not just WHAT to change. Does NOT include new tailoring capabilities, chatbot, or multi-resume features.

</domain>

<decisions>
## Implementation Decisions

### ATS Check Presentation
- Inline warning indicators on sections that have issues (colored dots/icons on section headers)
- Clicking an inline indicator opens a detailed view (Claude's discretion: sidebar panel vs dedicated tab — pick smoothest UX)
- Full ATS audit covering BOTH keyword coverage AND formatting issues
- Always-on: ATS warnings visible at all times, updating as user edits
- Three severity levels: critical (red), warning (yellow), info (blue) — with color coding

### Section Feedback Format
- Numeric score out of 100 per section with progress bar
- Progressive disclosure: top 3 issues shown by default, expandable to see all
- Dual mode: general resume quality feedback always visible, JD-specific feedback added when a JD is loaded
- Includes specific fix suggestions with concrete rewrite examples (not just "improve quantification" but "Try: 'Reduced latency by 40%'")

### Suggestion Explanations
- Full context shown: rationale + which JD requirements addressed + resume rules applied + confidence level + alternative approaches considered
- Display method: Claude's discretion for smoothest UX (expandable panel, hover tooltip, or side drawer — whatever feels most natural)
- Must be untruncated — the current UI cuts off the rationale, this phase fixes that

### Real-Time Score Behavior
- Everything updates in real-time: match score + ATS warnings + section feedback scores
- Animated counter for score changes (number animates up/down — satisfying visual feedback)
- Client-side heuristic scoring for instant feedback, server-side AI scoring on debounced updates for deeper analysis

### Claude's Discretion
- Exact ATS check detail view design (sidebar vs tab vs drawer)
- Suggestion explanation display mechanism (expandable vs tooltip vs drawer)
- Animation timing and easing for score counter
- Which ATS checks are "critical" vs "warning" vs "info"
- How to handle the transition between general feedback and JD-specific feedback when a JD is loaded/unloaded

</decisions>

<specifics>
## Specific Ideas

- The ATS checks should feel like a health dashboard — green when everything's good, issues highlighted when something needs attention
- Section scores should motivate improvement — seeing "Experience: 72/100" with "top 3 issues" creates a clear action path
- The suggestion explanation (#118 from task list) is currently truncated — this phase MUST fix the truncation as part of ANLZ-03
- Use the existing resume writing rules (resume-rules.ts) as the basis for section feedback — the rules already define scoring rubrics

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/ai/match-score.ts`: Client-side match score computation with 4-category weighted breakdown — extend for real-time ATS scoring
- `src/lib/ai/prompts/resume-rules.ts`: Comprehensive resume writing rules with scoring rubric (SCORING_RUBRIC export) — use as basis for section feedback
- `src/lib/validation/ats-check.ts`: Existing ATS parseability validation (text extraction, section detection) — extend for formatting checks
- `src/components/tailoring/match-score-badge.tsx`: Score badge with color coding — reuse pattern for section scores
- `src/components/tailoring/match-score-breakdown.tsx`: Category breakdown panel — reuse pattern for ATS check detail view
- `src/hooks/use-debounced-compile.ts`: 800ms debounced API call pattern — reuse for debounced scoring
- `src/types/tailoring.ts`: BulletSuggestion.rationale field — already carries the explanation data, just needs UI

### Established Patterns
- Zustand stores for ephemeral state (tailoring-store pattern)
- Claude Haiku for lightweight analysis, Sonnet for detailed work
- Inline indicators with drill-down detail views (tailoring toolbar pattern)
- Debounced client→server calls with AbortController

### Integration Points
- ATS check indicators integrate into editor section headers (SectionList component)
- Section feedback panel integrates alongside or below the editor
- Score animation integrates into existing MatchScoreBadge
- Explanation display integrates into existing TailoredBullet/InlineDiffBullet components

</code_context>

<deferred>
## Deferred Ideas

- Preview changes before applying to rawLatex (#117) — separate improvement
- Experience bank deduplication and bullet merging (#119) — separate improvement
- Multi-agent persona-based tailoring (#116) — future architecture
- Frontend design overhaul (#120) — post Phase 5

</deferred>

---

*Phase: 05-analysis-feedback*
*Context gathered: 2026-03-16*
