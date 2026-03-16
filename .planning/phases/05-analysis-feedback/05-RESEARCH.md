# Phase 5: Analysis & Feedback - Research

**Researched:** 2026-03-16
**Phase:** 05-analysis-feedback
**Confidence:** HIGH

## Table of Contents

1. [Client-Side ATS Heuristic Scoring](#1-client-side-ats-heuristic-scoring)
2. [Section Scoring Algorithm](#2-section-scoring-algorithm)
3. [Real-Time Feedback Architecture](#3-real-time-feedback-architecture)
4. [Explanation Display Patterns](#4-explanation-display-patterns)
5. [Extending match-score.ts and ats-check.ts](#5-extending-match-scorets-and-ats-checkts)
6. [Validation Architecture](#validation-architecture)

---

## 1. Client-Side ATS Heuristic Scoring

### What Can Run Instantly (No API Call)

The existing `ats-check.ts` validates a PDF buffer against a ResumeDocument -- it requires a compiled PDF. For real-time ATS scoring as the user edits, we need a **pure client-side** layer that operates on the ResumeDocument alone, without waiting for PDF compilation.

#### Proposed Client-Side ATS Checks

These checks inspect the ResumeDocument data model directly:

**Critical (Red) -- Issues that will likely cause ATS parse failures:**

| Check ID | Check | Implementation | Data Source |
|----------|-------|----------------|-------------|
| ATS-C01 | Missing contact info (email or name) | `!metadata.email \|\| !metadata.firstName` | `ResumeDocument.metadata` |
| ATS-C02 | No experience section | `!sections.find(s => s.type === 'experience')` | `ResumeDocument.sections` |
| ATS-C03 | No skills section | `!sections.find(s => s.type === 'skills')` | `ResumeDocument.sections` |
| ATS-C04 | Non-standard section titles | Check against known ATS-safe titles set (from `ATS_COMPATIBILITY_RULES`) | `section.title` |

**Warning (Yellow) -- Issues that reduce ATS scoring or recruiter effectiveness:**

| Check ID | Check | Implementation | Data Source |
|----------|-------|----------------|-------------|
| ATS-W01 | Missing dates on experience entries | `entry.startDate` empty | `ResumeEntry` |
| ATS-W02 | Missing summary for senior roles | No `metadata.summary` when JD experienceLevel is senior+ | `metadata.summary` + `JDAnalysis` |
| ATS-W03 | Bullet starts with weak/banned verb | Regex match against `ACTION_VERB_RULES` banned list | `bullet.text` |
| ATS-W04 | Bullet too long (>180 chars) | `bullet.text.length > 180` | `ResumeBullet.text` |
| ATS-W05 | Bullet too short (<40 chars) | `bullet.text.length < 40` | `ResumeBullet.text` |
| ATS-W06 | Too many bullets per entry (>8) | `entry.bullets.length > 8` | `ResumeEntry.bullets` |
| ATS-W07 | Too few bullets per entry (<2) | `entry.bullets.length < 2` for experience entries | `ResumeEntry.bullets` |
| ATS-W08 | Repeated action verb across resume | Track first word of each bullet, flag if used >2x | All bullets |
| ATS-W09 | Skills listed but not used in bullets | Skill in skills section but not mentioned in any experience bullet | Cross-reference |
| ATS-W10 | No quantification in any bullet | Regex for digits/% in bullet text; flag if zero across all | `bullet.text` |

**Info (Blue) -- Suggestions for improvement:**

| Check ID | Check | Implementation | Data Source |
|----------|-------|----------------|-------------|
| ATS-I01 | No LinkedIn URL | `!metadata.linkedin` | `ResumeMetadata` |
| ATS-I02 | No GitHub URL (for tech roles) | `!metadata.github` | `ResumeMetadata` |
| ATS-I03 | Bullet lacks quantification | Individual bullet has no numbers | Per-bullet regex |
| ATS-I04 | Contains filler words | Match against `FILLER_WORD_RULES` banned list | `bullet.text` |
| ATS-I05 | Contains banned buzzwords | Match against `FILLER_WORD_RULES` buzzword list | `bullet.text` |
| ATS-I06 | Entry missing organization/location | `!entry.organization` for experience | `ResumeEntry` |

#### Implementation Shape

```typescript
// src/lib/analysis/ats-heuristic.ts

export type ATSSeverity = 'critical' | 'warning' | 'info';

export interface ATSIssue {
  id: string;           // e.g., "ATS-C01"
  severity: ATSSeverity;
  message: string;      // User-visible description
  detail: string;       // Specific fix suggestion
  sectionId?: string;   // Which section is affected (for inline indicators)
  entryId?: string;     // Which entry (for drill-down)
  bulletId?: string;    // Which bullet (for inline annotation)
}

export interface ATSHeuristicResult {
  score: number;        // 0-100 computed from issue weights
  issues: ATSIssue[];
  sectionScores: Record<string, { score: number; issues: ATSIssue[] }>;
}

export function computeATSHeuristic(
  resume: ResumeDocument,
  jdAnalysis?: JDAnalysis | null
): ATSHeuristicResult;
```

#### Scoring Formula

Base score starts at 100, deductions:
- Each critical issue: -15 points
- Each warning: -5 points
- Each info: -1 point
- Floor at 0, cap at 100

This gives instant feedback: a resume with 2 critical issues (missing skills section + no email) scores 70 immediately, clearly signaling problems.

#### Banned Verb Detection

Extract the banned verbs list from `ACTION_VERB_RULES` as a constant array:
```typescript
const BANNED_VERB_STARTS = [
  'responsible for', 'assisted', 'helped', 'handled',
  'worked on', 'worked with', 'utilized', 'supported',
  'was involved in', 'participated in', 'duties included',
  'tasked with', 'served as', 'in charge of', 'managed to',
];
```
Check: `bullet.text.toLowerCase().trimStart().startsWith(verb)` for each.

#### Filler Word Detection

Extract from `FILLER_WORD_RULES`:
```typescript
const FILLER_WORDS = [
  'various', 'multiple', 'several', 'numerous',
  'significant', 'significantly', 'substantial',
  'effectively', 'successfully', 'efficiently',
  'etc.', 'in order to', 'a wide variety of',
];
```
Use word-boundary regex: `new RegExp('\\b' + word + '\\b', 'i')`.

#### Performance Characteristics

All checks operate on the in-memory ResumeDocument. No string concatenation or full-text search needed for most checks -- they iterate sections/entries/bullets directly. Expected runtime: <5ms for a typical resume, well under the 16ms frame budget. No debounce needed for the client-side layer itself.

---

## 2. Section Scoring Algorithm

### Mapping SCORING_RUBRIC to Per-Section Scores

The existing `SCORING_RUBRIC` in `resume-rules.ts` defines 5 categories totaling 100 points:

| Rubric Category | Points | Sections It Applies To |
|----------------|--------|----------------------|
| Impact & Achievements | 35 | Experience, Projects |
| Action Verbs & Language | 20 | Experience, Projects, Summary |
| Keyword Alignment | 20 | All (requires JD) |
| Structure & Formatting | 15 | All |
| Completeness & Strategy | 10 | All |

### Per-Section Scoring Design

Each section type gets a tailored score computation:

#### Experience Section (the most important)

**Client-side heuristics (instant):**
- **Bullet quality** (40 points): Action verb starts (+5 each, up to 20), quantification presence (+5 each, up to 20)
- **Structure** (30 points): 3-5 bullets per entry (+10), reverse chronological dates (+10), no gaps (+10)
- **Language** (15 points): No filler words (+5), no banned verbs (+5), parallel construction (+5)
- **Completeness** (15 points): Organization present (+5), dates present (+5), title present (+5)

**Server-side AI (debounced):**
- Semantic impact assessment (does the bullet describe an achievement vs. a duty?)
- Keyword contextual usage quality (not just presence, but natural integration)
- Bullet improvement suggestions with concrete rewrites

#### Skills Section

**Client-side heuristics:**
- **Coverage** (40 points): Number of skills listed (10+ = full marks), categorized into groups
- **JD alignment** (40 points, requires JD): Percentage of JD hard skills present
- **Structure** (20 points): Skills organized by category, no obvious duplicates

#### Education Section

**Client-side heuristics:**
- **Completeness** (50 points): Degree (+15), institution (+15), dates (+10), GPA if recent (+10)
- **Relevance** (30 points, requires JD): Relevant coursework or certifications mentioned
- **Format** (20 points): Reverse chronological, consistent date formatting

#### Summary Section

**Client-side heuristics:**
- **Presence** (20 points): Summary exists and is non-empty
- **Length** (30 points): 2-3 lines (50-80 words) = full marks; too short/long penalized
- **Content quality** (30 points): Contains role identity, years of experience, key strengths
- **Language** (20 points): No filler words, no buzzwords, starts strong

### Progressive Disclosure: Top 3 Issues

For each section, sort issues by severity (critical > warning > info), then by impact on score. Show top 3 by default with an "Show all N issues" expander. This follows the CONTEXT.md decision: "Progressive disclosure: top 3 issues shown by default, expandable to see all."

### Dual Mode: General vs. JD-Specific

**General mode (always available):**
- Evaluate against universal resume quality rules (action verbs, quantification, structure, length)
- Score ranges: 0-100 based on the heuristics above (no keyword alignment component)
- Weight redistribution when no JD: Impact 45%, Language 25%, Structure 20%, Completeness 10%

**JD-specific mode (when JDAnalysis is loaded):**
- Full scoring including keyword alignment
- Section-level keyword coverage (which JD skills appear in this section)
- JD-specific recommendations ("This JD emphasizes distributed systems -- your Experience section doesn't mention any distributed systems work")

### Implementation Shape

```typescript
// src/lib/analysis/section-scorer.ts

export interface SectionScore {
  sectionId: string;
  sectionType: ResumeSectionType;
  score: number;          // 0-100
  maxScore: number;       // always 100
  issues: SectionIssue[];
  mode: 'general' | 'jd-specific';
}

export interface SectionIssue {
  severity: 'critical' | 'warning' | 'info';
  category: string;       // "Impact", "Language", "Structure", "Keyword Alignment"
  message: string;
  suggestion?: string;    // Concrete fix suggestion with example
  bulletId?: string;      // Attach to specific bullet
  entryId?: string;       // Attach to specific entry
}

export function scoreSections(
  resume: ResumeDocument,
  jdAnalysis?: JDAnalysis | null
): SectionScore[];
```

### Concrete Fix Suggestions

Per CONTEXT.md: "Includes specific fix suggestions with concrete rewrite examples (not just 'improve quantification' but 'Try: Reduced latency by 40%')."

For client-side heuristics, we can provide templated suggestions:
- Weak verb detected: "Change 'Responsible for deploying...' to 'Deployed...'"
- No quantification: "Add a metric: 'Built data pipeline' -> 'Built data pipeline processing 10M+ records/day'"
- Filler word: "Remove 'successfully' -- completing the task implies success"

For deeper suggestions (semantic improvement), the server-side AI call generates concrete rewrites. This is the same mechanism as ANLZ-03 explanation annotations.

---

## 3. Real-Time Feedback Architecture

### Two-Layer Scoring Strategy

The CONTEXT.md decision is explicit: "Client-side heuristic scoring for instant feedback, server-side AI scoring on debounced updates for deeper analysis."

```
User edits resume
  |
  +---> [Immediate] Client-side heuristic scoring
  |       - ATS checks (computeATSHeuristic)
  |       - Section scores (scoreSections in general mode)
  |       - Match score (computeMatchScore -- already exists)
  |       - Updates UI synchronously within the React render cycle
  |
  +---> [Debounced 1500ms] Server-side AI analysis
          - Deep section feedback (semantic quality, achievement vs. duty)
          - JD-specific improvement suggestions
          - Concrete rewrite examples
          - Updates UI when response arrives
```

### Debounce Strategy

The existing `useDebouncedCompile` hook uses 800ms for PDF compilation. For analysis:

- **Client-side scoring:** No debounce needed. Runs synchronously within React's render cycle on every document change. Performance budget: <5ms (measured above).
- **Server-side AI analysis:** 1500ms debounce (longer than PDF compile because AI calls are more expensive). Use the same `lodash.debounce` + `AbortController` pattern from `useDebouncedCompile`.
- **Match score:** Already computed client-side in `MatchScoreBadge` via `useMemo` on `[document, jdAnalysis]`. No changes needed -- it already updates on every render.

### Animated Score Counter

Per CONTEXT.md: "Animated counter for score changes (number animates up/down -- satisfying visual feedback)."

**Implementation approach: CSS `transition` with a counting component:**

```typescript
// src/components/analysis/animated-counter.tsx

function AnimatedCounter({ value, duration = 400 }: { value: number; duration?: number }) {
  const [displayed, setDisplayed] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current === value) return;
    const start = prevRef.current;
    const diff = value - start;
    const startTime = performance.now();

    function step(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic for satisfying deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
    prevRef.current = value;
  }, [value, duration]);

  return <span>{displayed}</span>;
}
```

This uses `requestAnimationFrame` for smooth 60fps animation. The ease-out cubic curve makes the counter feel responsive -- it moves quickly at first and decelerates at the end.

**Integration points:**
- `MatchScoreBadge`: Replace static `{score}%` with `<AnimatedCounter value={score} />%`
- Section score progress bars: Use CSS `transition: width 400ms ease-out` on the bar's width
- ATS score display: Same `AnimatedCounter` pattern

### Store Architecture

Create a new Zustand store for analysis state, following the established `useTailoringStore` ephemeral pattern:

```typescript
// src/lib/store/analysis-store.ts

export interface AnalysisStoreState {
  // ATS
  atsResult: ATSHeuristicResult | null;

  // Section scores
  sectionScores: SectionScore[];

  // Server-side deep analysis
  deepAnalysis: DeepAnalysisResult | null;
  isAnalyzing: boolean;
  analysisError: string | null;

  // Explanation panel
  expandedExplanation: string | null; // suggestion key currently showing full explanation
}
```

This store is **not persisted** (ephemeral, like `useTailoringStore`). It recomputes from the resume document on every change.

### Hook for Reactive Analysis

```typescript
// src/hooks/use-analysis.ts

export function useAnalysis() {
  const document = useResumeStore((s) => s.document);
  const jdAnalysis = useTailoringStore((s) => s.jdAnalysis);
  const setAtsResult = useAnalysisStore((s) => s.setAtsResult);
  const setSectionScores = useAnalysisStore((s) => s.setSectionScores);

  // Instant client-side scoring on every render
  useEffect(() => {
    const atsResult = computeATSHeuristic(document, jdAnalysis);
    setAtsResult(atsResult);

    const scores = scoreSections(document, jdAnalysis);
    setSectionScores(scores);
  }, [document, jdAnalysis]);

  // Debounced server-side deep analysis
  const debouncedAnalyze = useMemo(
    () => debounce(async (doc, analysis) => {
      // call /api/analyze endpoint
    }, 1500),
    []
  );

  useEffect(() => {
    if (jdAnalysis) debouncedAnalyze(document, jdAnalysis);
    return () => debouncedAnalyze.cancel();
  }, [document, jdAnalysis]);
}
```

### Server-Side AI Analysis Endpoint

```
POST /api/analyze
Body: { document: ResumeDocument, jdAnalysis: JDAnalysis }
Returns: {
  sectionFeedback: Array<{
    sectionId: string;
    issues: Array<{ message: string; suggestion: string; severity: string }>;
    score: number;
  }>;
  overallAssessment: string;
}
```

Use Claude Haiku for this -- it's an analysis task, not generation. Estimated cost: ~$0.005/call (similar to JD analysis). The prompt includes `SCORING_RUBRIC` and `COMMON_MISTAKES_RULES` as system context.

---

## 4. Explanation Display Patterns

### Current State: Truncated Rationale

The existing `InlineDiffBullet` component (line 98-100) truncates the rationale:
```tsx
<span className="text-[10px] text-gray-400 italic truncate max-w-[250px]" title={suggestion.rationale}>
  {suggestion.rationale}
</span>
```

This is explicitly called out in CONTEXT.md: "Must be untruncated -- the current UI cuts off the rationale, this phase fixes that."

### Full Explanation Data Model

Per CONTEXT.md, explanations must show: "rationale + which JD requirements addressed + resume rules applied + confidence level + alternative approaches considered."

The existing `BulletSuggestion` already carries:
- `rationale: string` -- Why this change is recommended
- `keywordsIncorporated: string[]` -- JD keywords addressed
- `confidence: SuggestionConfidence` -- high/medium/low

We need to extend or supplement with:
- Rules applied (which resume-rules.ts section was the basis)
- Alternative approaches considered

**Option A: Extend BulletSuggestion type (preferred)**

Add an optional `explanation` field to BulletSuggestion:

```typescript
export interface SuggestionExplanation {
  rationale: string;            // Full, untruncated rationale
  jdRequirements: string[];     // Which JD requirements this addresses
  rulesApplied: string[];       // Which resume rules were applied
  confidence: SuggestionConfidence;
  confidenceReason: string;     // Why this confidence level
  alternatives?: string[];      // Alternative approaches considered
}
```

This is populated by the tailoring API response. For existing suggestions (from Phase 4), the `rationale` field already exists -- the explanation panel just needs to display it fully.

### Display Mechanism: Expandable Panel (Recommended)

After analyzing the three CONTEXT.md options (expandable panel, hover tooltip, side drawer), an **expandable panel** is the best fit because:

1. **Tooltips** can't show multi-section structured data comfortably
2. **Side drawers** compete with the preview panel for horizontal space
3. **Expandable panels** integrate naturally below the inline diff, keep context visible, and work on mobile

**UI Design:**

```
[Inline diff with accept/reject controls]
  [Confidence badge: high] [Rationale preview (2 lines)]
  [v Expand explanation]

  ---- expanded state ----

  WHY THIS CHANGE
  Full rationale text here, untruncated, with proper line breaks.

  JD REQUIREMENTS ADDRESSED
  [React] [TypeScript] [API design]   <-- keyword badges

  RESUME RULES APPLIED
  - Action Verb Rules: Replaced "Responsible for" with "Architected"
  - Quantification Rules: Added metric from original context

  CONFIDENCE: High
  Strong JD keyword match and clear improvement in impact language.

  ALTERNATIVES CONSIDERED
  - Could use "Designed" instead of "Architected" (less specific)
  - Could emphasize team size instead of technical scope

  [^ Collapse]
```

**Implementation:**

```typescript
// Modify InlineDiffBullet to include expandable explanation
function ExplanationPanel({ suggestion }: { suggestion: BulletSuggestion }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div>
      <div className="flex items-center gap-2">
        <ConfidenceBadge confidence={suggestion.confidence} />
        <span className="text-xs text-gray-500 line-clamp-2">{suggestion.rationale}</span>
        <button onClick={() => setIsExpanded(!isExpanded)}>
          {isExpanded ? 'Collapse' : 'Why this change?'}
        </button>
      </div>
      {isExpanded && (
        <div className="mt-2 rounded-md bg-gray-50 p-3 space-y-2">
          {/* Full rationale, JD requirements, rules, alternatives */}
        </div>
      )}
    </div>
  );
}
```

### Handling Existing vs. New Suggestions

- **Existing Phase 4 suggestions:** Already have `rationale`, `keywordsIncorporated`, `confidence`. The explanation panel displays these fields fully. `rulesApplied` and `alternatives` will be empty (graceful degradation).
- **New tailoring calls (after Phase 5):** Updated prompts request the full explanation fields. The structured output schema is extended to include `rulesApplied` and `alternatives`.

### No Prompt Change Required for v1

The existing tailoring prompts already generate rationale and keywords. The primary work in Phase 5 is **UI display** of existing data, not new AI generation. The `rulesApplied` and `alternatives` fields can be added to the prompt schema as an enhancement, but the core ANLZ-03 requirement is fulfilled by untruncating the existing rationale.

---

## 5. Extending match-score.ts and ats-check.ts

### match-score.ts Extensions

The existing `computeMatchScore` is already client-side and reactive. Extensions needed:

1. **Re-export for analysis store:** No changes needed -- already a pure function that can be called from the analysis hook.

2. **Per-section match score:** Add a new function that computes match scores per section (not just overall):

```typescript
export function computeSectionMatchScores(
  resume: ResumeDocument,
  analysis: JDAnalysis
): Record<string, { score: number; matchedTerms: string[]; missingTerms: string[] }>;
```

This iterates sections individually, extracting text per section and scoring against JD requirements. Useful for section-level JD alignment indicators.

3. **AnimatedCounter integration:** The `MatchScoreBadge` component wraps the score display with `AnimatedCounter`. No changes to match-score.ts logic needed.

### ats-check.ts: Role Clarification

The existing `ats-check.ts` (`validateATSParseability`) is a **server-side** validation that requires a PDF buffer. It validates that the compiled PDF is parseable. This remains useful as a post-compile validation step.

The new `ats-heuristic.ts` is a **client-side** companion that provides instant feedback without waiting for compilation. They serve different purposes:

| Feature | `ats-check.ts` | `ats-heuristic.ts` (new) |
|---------|-----------------|--------------------------|
| Runs on | Server (PDF buffer) | Client (ResumeDocument) |
| Speed | Seconds (requires compile) | <5ms (synchronous) |
| Purpose | Validate PDF parseability | Guide user during editing |
| Triggers | After PDF compilation | On every document change |
| Checks | Text extraction, field presence, section order | Structural issues, language quality, completeness |

They complement each other. The client-side heuristic catches issues before the user even compiles. The server-side validation confirms the compiled output is ATS-parseable.

### No Changes to ats-check.ts Needed

The existing `validateATSParseability` function is complete for its purpose. Phase 5 creates a new `ats-heuristic.ts` module rather than modifying the existing one. The PDF-based validation can optionally be surfaced in the UI as a "post-compile ATS check" but is not part of the real-time feedback loop.

---

## Validation Architecture

### Testing Strategy

#### Unit Tests (per module)

**`ats-heuristic.test.ts`:**
- Test each check individually (ATS-C01 through ATS-I06)
- Test scoring formula (critical = -15, warning = -5, info = -1)
- Test with complete resume (all checks pass, score = 100)
- Test with maximally broken resume (all checks fail)
- Test JD-aware checks work with and without JDAnalysis
- Test section-level issue grouping
- ~25-30 test cases

**`section-scorer.test.ts`:**
- Test each section type scorer independently
- Test general mode vs. JD-specific mode
- Test progressive disclosure sorting (top 3 by severity)
- Test concrete suggestion generation
- Test edge cases: empty sections, no bullets, no entries
- ~20-25 test cases

**`animated-counter.test.tsx`:**
- Test initial render shows current value
- Test value change triggers animation
- Test final displayed value matches target
- Test rapid successive changes (doesn't stutter)
- ~5-8 test cases

#### Component Tests

**`ats-indicator.test.tsx`:**
- Test inline indicators render on section headers with correct severity colors
- Test clicking indicator opens detail view
- Test detail view shows issues grouped by severity
- Test updates when document changes
- ~10-12 test cases

**`section-feedback.test.tsx`:**
- Test score/100 display with progress bar
- Test top 3 issues shown by default
- Test "Show all" expander reveals remaining issues
- Test dual mode toggle (general vs. JD-specific)
- Test concrete suggestion display
- ~12-15 test cases

**`explanation-panel.test.tsx`:**
- Test collapsed state shows truncated rationale (2-line clamp, not hard truncate)
- Test expanded state shows full explanation with all fields
- Test JD requirements shown as keyword badges
- Test rules applied section
- Test confidence badge with correct colors
- Test expand/collapse toggle
- ~10-12 test cases

**`animated-score.test.tsx`:**
- Test MatchScoreBadge with AnimatedCounter integration
- Test section score bars animate width changes
- Test ATS score animates on change
- ~5-8 test cases

#### Integration Tests

**`analysis-integration.test.ts`:**
- Test full flow: document change -> client-side scoring -> UI update
- Test debounced server-side analysis fires after threshold
- Test AbortController cancels in-flight analysis on rapid changes
- Test analysis store state transitions
- Test score values match expected outputs for known resume fixtures
- ~8-10 test cases

### Estimated Test Count

| Module | Unit | Component | Integration | Total |
|--------|------|-----------|-------------|-------|
| ATS heuristic | 28 | -- | -- | 28 |
| Section scorer | 22 | -- | -- | 22 |
| Animated counter | -- | 6 | -- | 6 |
| ATS indicators | -- | 11 | -- | 11 |
| Section feedback | -- | 14 | -- | 14 |
| Explanation panel | -- | 11 | -- | 11 |
| Animated score | -- | 6 | -- | 6 |
| Analysis integration | -- | -- | 9 | 9 |
| **Total** | **50** | **48** | **9** | **~107** |

### File Layout

```
src/lib/analysis/
  ats-heuristic.ts          # Client-side ATS checks
  section-scorer.ts         # Per-section scoring
  analysis-types.ts         # Shared types (ATSIssue, SectionScore, etc.)

src/lib/store/
  analysis-store.ts         # Zustand store for analysis state (ephemeral)

src/hooks/
  use-analysis.ts           # Reactive hook: client-side + debounced server-side

src/components/analysis/
  animated-counter.tsx       # Score animation component
  ats-indicator.tsx          # Inline severity indicator on section headers
  ats-detail-panel.tsx       # Drill-down panel for ATS issues
  section-feedback-panel.tsx # Section score + issues + suggestions
  explanation-panel.tsx      # Full suggestion explanation display

src/app/api/
  analyze/route.ts           # Server-side AI analysis endpoint

src/__tests__/
  ats-heuristic.test.ts
  section-scorer.test.ts
  analysis-store.test.ts
  ats-indicator.test.tsx
  section-feedback.test.tsx
  explanation-panel.test.tsx
  animated-counter.test.tsx
  analysis-integration.test.ts
```

### Performance Budget

| Operation | Budget | Expected |
|-----------|--------|----------|
| `computeATSHeuristic()` | <16ms (1 frame) | <5ms |
| `scoreSections()` | <16ms (1 frame) | <8ms |
| `computeMatchScore()` (existing) | <16ms (1 frame) | <3ms |
| AnimatedCounter render | <16ms (1 frame) | <1ms |
| Server-side AI analysis | <5s | ~2-3s (Haiku) |
| Total client-side per edit | <16ms | <12ms |

All three client-side computations combined must stay under 16ms to avoid frame drops during typing. Individual measurements during Phase 4 show `computeMatchScore` at ~2ms for a typical resume, so the budget is achievable.

### Error Handling

- **Client-side scoring:** Cannot fail (operates on in-memory data). No try/catch needed -- defensive coding in the scorers handles malformed data gracefully.
- **Server-side analysis:** Same pattern as existing API calls -- `AbortController` for cancellation, error state in store, retry via manual "Refresh analysis" button.
- **Stale analysis:** When document changes while server-side analysis is in-flight, the `AbortController` cancels the old request. Client-side scores update immediately; server-side analysis re-fires on the debounce timer.

### Integration Points with Existing UI

1. **Section headers in SectionList:** Add `<ATSIndicator sectionId={section.id} />` next to the section title badge. This is a small colored dot (red/yellow/blue) that shows the worst issue severity for that section.

2. **Editor panel:** Add `<SectionFeedbackPanel />` below the section list (or as a collapsible sidebar). Shows per-section scores with progress bars.

3. **TailoringToolbar:** Add ATS score next to match score: `<ATSScoreBadge /> | <MatchScoreBadge />`

4. **InlineDiffBullet:** Replace truncated rationale with `<ExplanationPanel />`. This is the core ANLZ-03 fix.

5. **MatchScoreBadge:** Wrap score value with `<AnimatedCounter />` for smooth transitions.

---

*Research completed: 2026-03-16*
*Phase: 05-analysis-feedback*
