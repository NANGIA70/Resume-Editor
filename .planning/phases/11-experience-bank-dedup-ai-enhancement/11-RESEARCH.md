# Phase 11: Experience Bank Dedup & AI Enhancement - Research

**Researched:** 2026-03-19
**Domain:** Fuzzy string matching, multi-persona AI pipelines, cover letter generation (LaTeX + PDF)
**Confidence:** HIGH

## Summary

Phase 11 has three distinct features that share minimal code overlap: (1) experience bank deduplication using fuzzball.js for fuzzy matching with a side-by-side merge UI, (2) a Deep Analysis mode that fires 4 parallel Claude persona calls before standard tailoring, and (3) cover letter generation in two formats (table and standard prose) with pdflatex compilation.

The project already has all the foundational infrastructure: `bankRepository` for experience bank CRUD, `getAnthropicClientForUser(userId)` for per-user API keys, `compileLatex()` for pdflatex compilation, and the tailoring store/pipeline pattern for AI suggestions. The cover letter template (Apple_Cover_Letter_MLE/) provides the exact LaTeX structure for table-format letters. Fuzzball is the only new dependency needed (decided in v2 roadmap but not yet installed).

**Primary recommendation:** Structure this as 3-4 plans: (1) dedup detection backend + sidebar badge, (2) dedup merge UI, (3) Deep Analysis pipeline + toggle UI, (4) cover letter generation + PDF download. Each feature is independent and well-bounded.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Two-level dedup: first match entries by title+org+date range (fuzzy, >80% threshold), then compare individual bullets within matched pairs for string similarity
- Trigger: BOTH auto-detect after parsing a new resume AND manual "Scan for Duplicates" button on experience bank page
- After auto-detect: notification "Found N potential duplicates. Review?" -- non-blocking, user reviews later
- Count badge on Experience Bank sidebar nav item: "Experience Bank (3)" -- amber/red badge, disappears when all resolved
- Library: fuzzball (already in research stack, not yet installed)
- Side-by-side view showing the duplicate pair in two columns
- Entry-level: choose which title/org/dates to keep
- Bullet-level: Keep Left / Keep Right / Keep Both / Merge buttons per bullet pair
- "Merge" button: AI (Claude) combines both bullet versions into one that uses the strongest verb, most specific metrics, clearest impact. User sees merged result and can edit before accepting
- Preview the merged entry before confirming
- "Confirm Merge" creates canonical entry and removes the duplicate
- Accessible from Experience Bank page via a "Duplicates" filter/tab
- Toggle switch above the intensity selector on the JD/tailoring page
- Label: "Deep Analysis" with description "Multi-perspective AI review for richer suggestions. Takes ~30s longer."
- When ON + user selects intensity: runs the full multi-persona pipeline before the standard tailoring
- 4 personas run in PARALLEL: Recruiter, Hiring Manager, Domain Expert, ATS Software
- A synthesis step combines all 4 reviews + generates "perfect version" reference points
- These feed into the standard tailoring pipeline as enriched context
- Results: same inline diff accept/reject format + extra "Analysis Insights" panel showing what each persona found
- Progress stepper during loading: displayed sequentially for UX clarity even though parallel
- Location: on the JD/tailoring page, "Generate Cover Letter" button alongside tailoring options
- Format selection BEFORE generation: dropdown with "Table Format" and "Standard Prose"
- Table format: two-column table mapping "What you're looking for" -> "Where my experience overlaps", with brief intro and honest gap disclosure. Based on Apple_Cover_Letter_MLE/ template
- Standard prose format: traditional 3-4 paragraph cover letter
- Output: editable preview panel (rendered content) + "Download as PDF" button
- User can edit the generated text before downloading
- Inputs: resume + JD + experience bank (same as tailoring)
- Uses getAnthropicClientForUser(userId) for per-user API key

### Claude's Discretion
- Exact fuzzball threshold tuning and similarity algorithm params
- Persona prompt engineering (specific instructions per persona)
- "Perfect version" generation strategy
- Cover letter LaTeX compilation approach (reuse existing pdflatex infrastructure or HTML-to-PDF)
- How to render the editable cover letter preview (LaTeX preview vs rich text)
- Dedup scan performance optimization (batching, caching)
- Deep Analysis result caching (avoid re-running for same JD+resume combo)

### Deferred Ideas (OUT OF SCOPE)
- rawLatex sync overhaul -- resume formatting, add/remove bullets/sections not working properly (separate concern, not this phase)
- Grounded quantification suggestions -- instead of generic "add quantification", show a concrete rewrite of the actual bullet (could enhance the tailoring prompts later)
- Activity feed for dashboard -- requires logging infrastructure
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| EXPB-01 | System detects near-duplicate experience entries across resume versions | fuzzball.js `token_set_ratio` for title+org, `ratio` for bullets, two-level matching algorithm, auto-trigger after seed + manual scan button |
| EXPB-02 | User can review and merge duplicate entries with side-by-side comparison | Side-by-side merge UI with entry-level field selection, bullet-level Keep/Merge actions, AI merge via Claude Haiku, preview before confirm |
| AITL-01 | User can toggle "Deep Analysis" mode before selecting tailoring intensity | Toggle switch component above IntensitySelector, `deepAnalysisEnabled` flag in tailoring store, persisted in sessionStorage |
| AITL-02 | Deep Analysis runs multi-persona review and generates ideal reference versions before producing suggestions | 4 parallel Claude Sonnet calls (Recruiter, Hiring Manager, Domain Expert, ATS), synthesis call, enriched context injection into standard tailoring pipeline |
| AITL-03 | User can generate a cover letter from resume, experience bank, and target JD | Claude Sonnet generation, two format templates (table LaTeX + standard prose LaTeX), pdflatex compilation, editable textarea preview, PDF download |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| fuzzball | ^2.1.x | Fuzzy string matching for dedup detection | Port of Python's fuzzywuzzy, has built-in dedupe, token_set_ratio, extract; decided in v2 roadmap |
| @anthropic-ai/sdk | ^0.78.0 (existing) | Claude API calls for persona pipeline + cover letter | Already installed, used throughout the project |

### Supporting (all existing)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| zustand | ^5.0.11 | Dedup store + tailoring store extensions | Client state for dedup pairs, merge progress, deep analysis state |
| zod | ^4.3.6 | Request validation for new API routes | Validate dedup scan, merge, deep-analysis, cover-letter endpoints |
| lucide-react | ^0.577.0 | Icons for dedup UI, Deep Analysis toggle, cover letter | Merge icons, persona icons, download icon |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| fuzzball | fuse.js | Fuse.js is better for search-as-you-type; fuzzball is better for pairwise string similarity and dedup (has built-in `dedupe()` function) |
| pdflatex (cover letter) | jsPDF/html2canvas | Project already has pdflatex infrastructure; reusing it avoids a new dependency and ensures consistent PDF quality |
| Rich text editor (cover letter) | contenteditable / TipTap | A plain textarea is sufficient for editing generated text; rich text adds complexity without proportional value for cover letters |

**Installation:**
```bash
npm install fuzzball
```

## Architecture Patterns

### Recommended Project Structure
```
src/
  lib/
    dedup/
      dedup-service.ts          # Core dedup detection logic (fuzzball)
      dedup-types.ts            # DuplicatePair, MergeDecision types
    ai/
      prompts/
        deep-analysis-personas.ts  # 4 persona system prompts
        deep-analysis-synthesis.ts # Synthesis prompt
        cover-letter-table.ts      # Table format cover letter prompt
        cover-letter-prose.ts      # Standard prose cover letter prompt
      deep-analysis-service.ts     # Parallel persona pipeline
      cover-letter-service.ts      # Cover letter generation
    store/
      dedup-store.ts               # Zustand store for dedup state
  app/
    api/
      bank/
        dedup/
          route.ts                 # POST: scan for duplicates
        merge/
          route.ts                 # POST: merge two entries
      deep-analysis/
        route.ts                   # POST: run multi-persona analysis
      cover-letter/
        route.ts                   # POST: generate cover letter
        pdf/
          route.ts                 # POST: compile cover letter to PDF
  components/
    bank/
      dedup-notification.tsx       # "Found N duplicates" toast/banner
      dedup-review-panel.tsx       # Side-by-side merge UI
      dedup-bullet-row.tsx         # Per-bullet merge controls
    jd/
      deep-analysis-toggle.tsx     # Toggle switch component
      deep-analysis-insights.tsx   # Analysis Insights panel
      deep-analysis-stepper.tsx    # Progress stepper during loading
      cover-letter-dialog.tsx      # Format selector + generation trigger
      cover-letter-preview.tsx     # Editable preview + download button
```

### Pattern 1: Two-Level Dedup Detection
**What:** First pass matches entries by title+organization+date range using `fuzz.token_set_ratio` (>80% threshold). Second pass compares individual bullet texts within matched pairs using `fuzz.ratio`.
**When to use:** After resume parsing seeds experience bank, or on manual "Scan for Duplicates" click.
**Example:**
```typescript
// src/lib/dedup/dedup-service.ts
import fuzz from 'fuzzball';
import type { ExperienceBankEntry } from '@/types/experience-bank';

interface DuplicatePair {
  entryA: ExperienceBankEntry;
  entryB: ExperienceBankEntry;
  entryScore: number;       // title+org+dates similarity
  bulletMatches: BulletMatch[];
}

interface BulletMatch {
  bulletA: { id: string; text: string };
  bulletB: { id: string; text: string };
  score: number;
}

const ENTRY_THRESHOLD = 80;  // % for title+org match
const BULLET_THRESHOLD = 70; // % for bullet-level match

function buildEntrySignature(entry: ExperienceBankEntry): string {
  return [entry.title, entry.organization ?? '', entry.startDate ?? '', entry.endDate ?? '']
    .filter(Boolean)
    .join(' ');
}

export function detectDuplicates(entries: ExperienceBankEntry[]): DuplicatePair[] {
  const pairs: DuplicatePair[] = [];

  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const sigA = buildEntrySignature(entries[i]);
      const sigB = buildEntrySignature(entries[j]);
      const entryScore = fuzz.token_set_ratio(sigA, sigB);

      if (entryScore >= ENTRY_THRESHOLD) {
        // Second pass: compare bullets
        const bulletMatches = matchBullets(entries[i].bullets, entries[j].bullets);
        pairs.push({
          entryA: entries[i],
          entryB: entries[j],
          entryScore,
          bulletMatches,
        });
      }
    }
  }

  return pairs;
}

function matchBullets(
  bulletsA: ExperienceBankEntry['bullets'],
  bulletsB: ExperienceBankEntry['bullets']
): BulletMatch[] {
  const matches: BulletMatch[] = [];
  const usedB = new Set<number>();

  for (const a of bulletsA) {
    let bestScore = 0;
    let bestIdx = -1;

    for (let j = 0; j < bulletsB.length; j++) {
      if (usedB.has(j)) continue;
      const score = fuzz.ratio(a.text, bulletsB[j].text);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = j;
      }
    }

    if (bestIdx >= 0 && bestScore >= BULLET_THRESHOLD) {
      usedB.add(bestIdx);
      matches.push({
        bulletA: { id: a.id, text: a.text },
        bulletB: { id: bulletsB[bestIdx].id, text: bulletsB[bestIdx].text },
        score: bestScore,
      });
    }
  }

  return matches;
}
```

### Pattern 2: Parallel Persona Pipeline with Sequential Synthesis
**What:** Fire 4 Claude API calls in parallel using `Promise.all()`, then feed combined results into a synthesis call.
**When to use:** When Deep Analysis toggle is ON and user triggers tailoring.
**Example:**
```typescript
// src/lib/ai/deep-analysis-service.ts
import type Anthropic from '@anthropic-ai/sdk';

interface PersonaReview {
  persona: string;
  findings: string[];
  suggestions: string[];
  score: number;
}

interface DeepAnalysisResult {
  reviews: PersonaReview[];
  synthesis: string;
  perfectVersions: string[];  // ideal bullet rewrites for reference
}

const ANALYSIS_MODEL = 'claude-sonnet-4-20250514';

async function runPersona(
  client: Anthropic,
  systemPrompt: string,
  userMessage: string,
  personaName: string
): Promise<PersonaReview> {
  const response = await client.messages.create({
    model: ANALYSIS_MODEL,
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0];
  if (text.type !== 'text') throw new Error(`No text from ${personaName}`);
  return JSON.parse(text.text) as PersonaReview;
}

export async function runDeepAnalysis(
  client: Anthropic,
  resumeJson: string,
  jdContent: string,
  jdAnalysis: string,
  bankEntries: string
): Promise<DeepAnalysisResult> {
  const userMessage = buildUserMessage(resumeJson, jdContent, jdAnalysis, bankEntries);

  // Phase 1: Parallel persona calls
  const [recruiter, hiringManager, domainExpert, ats] = await Promise.all([
    runPersona(client, RECRUITER_PROMPT, userMessage, 'Recruiter'),
    runPersona(client, HIRING_MANAGER_PROMPT, userMessage, 'Hiring Manager'),
    runPersona(client, DOMAIN_EXPERT_PROMPT, userMessage, 'Domain Expert'),
    runPersona(client, ATS_PROMPT, userMessage, 'ATS Software'),
  ]);

  const reviews = [recruiter, hiringManager, domainExpert, ats];

  // Phase 2: Sequential synthesis
  const synthesisResponse = await client.messages.create({
    model: ANALYSIS_MODEL,
    max_tokens: 8192,
    system: SYNTHESIS_PROMPT,
    messages: [{
      role: 'user',
      content: `## Persona Reviews\n\n${JSON.stringify(reviews, null, 2)}\n\n## Original Resume\n\n${resumeJson}\n\n## Job Description\n\n${jdContent}`,
    }],
  });

  const synthesisText = synthesisResponse.content[0];
  if (synthesisText.type !== 'text') throw new Error('No synthesis text');
  const synthesis = JSON.parse(synthesisText.text);

  return {
    reviews,
    synthesis: synthesis.summary,
    perfectVersions: synthesis.perfectVersions,
  };
}
```

### Pattern 3: Cover Letter LaTeX Generation
**What:** Generate cover letter content via Claude, inject into LaTeX templates (table or prose), compile with existing pdflatex infrastructure.
**When to use:** When user clicks "Generate Cover Letter" on the JD page.
**Example:**
```typescript
// src/lib/ai/cover-letter-service.ts
// Two templates: table (based on Apple_Cover_Letter_MLE/body.tex) and prose

interface CoverLetterResult {
  format: 'table' | 'prose';
  content: string;        // The generated text content
  latex: string;          // Complete LaTeX source ready for compilation
}

// Table format template (based on user's personal template)
function buildTableLatex(
  name: string,
  email: string,
  phone: string,
  linkedin: string,
  company: string,
  recipient: string,
  bodyContent: string      // LaTeX body content from Claude
): string {
  return `\\documentclass[12pt]{letter}
\\usepackage[utf8]{inputenc}
\\usepackage[empty]{fullpage}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fontawesome5}
\\usepackage{charter}
\\usepackage[margin=1in]{geometry}
\\usepackage{tabularx}
\\usepackage{booktabs}
\\addtolength{\\topmargin}{-0.5in}
\\addtolength{\\textheight}{1.0in}
\\definecolor{gr}{RGB}{225,225,225}
\\begin{document}
% Header
\\begin{center}
{\\fontsize{28}{0}\\selectfont\\scshape ${name}}

\\href{mailto:${email}}{\\faEnvelope\\enspace ${email}}\\hfill
\\href{tel:${phone}}{\\faPhone\\enspace ${phone}}
\\end{center}

\\vspace{0.2in}
\\today\\\\

\\vspace{-0.1in}Dear ${recipient},\\\\

\\vspace{-0.1in}\\setlength\\parindent{24pt}
\\noindent
${bodyContent}

\\vspace{0.1in}
\\vfill
\\begin{flushright}
Kind Regards,

${name}
\\end{flushright}
\\end{document}`;
}
```

### Anti-Patterns to Avoid
- **Running persona calls sequentially:** Use `Promise.all()` for the 4 persona calls. Sequential calls would take 4x longer (~40s vs ~10s).
- **Storing dedup state in the database:** Duplicate pairs are ephemeral analysis results. Store them in a Zustand store, not in SQLite. Only the merge result (final canonical entry) gets persisted.
- **Building a rich text editor for cover letters:** A plain textarea with monospace font is sufficient. The user edits the content text, not the LaTeX. The LaTeX wrapping is done server-side before compilation.
- **Generating cover letter HTML then converting to PDF:** The project already has pdflatex. Use it. HTML-to-PDF (Puppeteer/jsPDF) would add heavy dependencies and produce inconsistent results.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| String similarity | Custom Levenshtein implementation | fuzzball `token_set_ratio` / `ratio` | Handles tokenization, unicode, case normalization automatically |
| PDF compilation | HTML-to-PDF pipeline | Existing `compileLatex()` in `src/lib/latex/compiler.ts` | Already works, tested, handles temp dirs and cleanup |
| Parallel API calls | Custom queue/worker system | `Promise.all()` with the Anthropic SDK | SDK handles connection pooling; Promise.all is the standard JS pattern |
| Progress tracking | WebSocket connection | Polling with `setInterval` or sequential status updates | SSE/WebSocket adds complexity; persona calls take ~10s total, a simple progress stepper with estimated timing is sufficient |

**Key insight:** Every piece of infrastructure this phase needs already exists in the codebase. The work is combining existing patterns (Claude API calls, pdflatex compilation, Zustand stores, authenticated API routes) with one new library (fuzzball) in new configurations.

## Common Pitfalls

### Pitfall 1: O(n^2) Dedup Scan Performance
**What goes wrong:** Comparing every entry pair becomes slow with large experience banks (100+ entries = 4,950 comparisons).
**Why it happens:** Naive nested loop for all pairs without early exit.
**How to avoid:** Pre-group entries by category (only compare job-to-job, project-to-project). Use `fuzz.extract()` with a cutoff to skip low-similarity pairs early. For a typical user with 20-50 entries, even O(n^2) is instant (<100ms), so optimize only if needed.
**Warning signs:** Scan taking >1 second, UI freezing during scan.

### Pitfall 2: Fuzzball in Browser Bundle
**What goes wrong:** fuzzball (15KB compressed) runs fine on server but importing it client-side unnecessarily bloats the bundle.
**Why it happens:** Importing fuzzball in a component file.
**How to avoid:** Keep all fuzzball logic in the API route handler (`/api/bank/dedup`). The client only sends a request and receives duplicate pair results. The dedup service module should only be imported server-side.

### Pitfall 3: Deep Analysis Rate Limiting
**What goes wrong:** 4 parallel Claude calls + synthesis + standard tailoring call = 6 API calls in rapid succession. May hit rate limits for lower-tier users.
**Why it happens:** Anthropic rate limits are per-minute and per-key.
**How to avoid:** Use `Promise.allSettled()` instead of `Promise.all()` so partial results are still usable. If a persona call fails, log it and continue with remaining results. Consider adding a small stagger (100ms between calls) if rate limit errors occur. The synthesis step already naturally adds a delay before the final tailoring call.
**Warning signs:** 429 errors from Claude API, all 4 persona calls failing simultaneously.

### Pitfall 4: LaTeX Special Characters in Cover Letters
**What goes wrong:** Claude generates cover letter text with characters like &, %, $, #, _ that break pdflatex compilation.
**Why it happens:** Generated text is treated as raw LaTeX.
**How to avoid:** The project already has `escape-latex` (installed, see package.json). Escape user-provided content (name, company, etc.) before injecting into the LaTeX template. For the body content, instruct Claude to output valid LaTeX (the table format body uses `tabularx` which requires `&` separators -- the prompt must specify this). Use the Claude-fix-LaTeX retry pattern from the compile route as a safety net.
**Warning signs:** Compilation errors mentioning "Missing $ inserted" or "Misplaced alignment tab character &".

### Pitfall 5: Cover Letter Preview Mismatch
**What goes wrong:** User edits text in the preview textarea, but the edits don't match what appears in the PDF because LaTeX formatting differs from plain text.
**Why it happens:** The editable preview shows plain text, but the PDF is compiled from LaTeX.
**How to avoid:** For the table format, structure the preview as an HTML table that mirrors the LaTeX tabularx layout. For prose, a plain textarea works fine. When downloading PDF, re-inject the edited content into the LaTeX template before compilation. The user edits content, not LaTeX.

### Pitfall 6: Merge Deleting Instead of Archiving
**What goes wrong:** After merging, the "removed" entry is hard-deleted, losing data permanently.
**Why it happens:** Using DELETE instead of the existing `archive()` method.
**How to avoid:** The bank repository already has `archive()` which sets `archived=true`. After creating the merged canonical entry, archive (not delete) the source entries. This preserves history and allows undo.

## Code Examples

### Fuzzball Token Set Ratio for Entry Matching
```typescript
// fuzzball token_set_ratio handles word order differences and subset matching
import fuzz from 'fuzzball';

// "Software Engineer at Google" vs "Google - Software Engineer"
fuzz.token_set_ratio("Software Engineer Google 2020-2023", "Google Software Engineer 2020 2023");
// Returns ~95+ (high match despite different ordering)

// "Machine Learning Engineer at Meta" vs "ML Engineer at Facebook"
fuzz.token_set_ratio("Machine Learning Engineer Meta", "ML Engineer Facebook");
// Returns ~60 (partial match -- different abbreviation + company name change)
// This correctly falls below the 80% threshold
```

### SidebarMenuBadge Integration
```typescript
// In app-sidebar.tsx, the SidebarMenuBadge component already exists:
// Usage pattern for dedup count badge
import { SidebarMenuBadge } from '@/components/ui/sidebar';

// Inside the nav items map:
<SidebarMenuItem key={item.href}>
  <SidebarMenuButton
    render={<Link href={item.href} />}
    isActive={isActive}
    tooltip={item.title}
  >
    <item.icon />
    <span>{item.title}</span>
  </SidebarMenuButton>
  {item.href === '/bank' && dedupCount > 0 && (
    <SidebarMenuBadge className="bg-amber-500 text-white">
      {dedupCount}
    </SidebarMenuBadge>
  )}
</SidebarMenuItem>
```

### Deep Analysis Toggle Component
```typescript
// Above the IntensitySelector on the JD page
// Pattern: similar to existing toggle/checkbox components in the project
<div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
  <div className="space-y-0.5">
    <label className="text-sm font-medium">Deep Analysis</label>
    <p className="text-xs text-muted-foreground">
      Multi-perspective AI review for richer suggestions. Takes ~30s longer.
    </p>
  </div>
  <Switch checked={deepAnalysis} onCheckedChange={setDeepAnalysis} />
</div>
```

### Cover Letter API Route Structure
```typescript
// POST /api/cover-letter
// Request: { resumeDocument, jdContent, jdAnalysis, bankEntries, format: 'table' | 'prose' }
// Response: { content: string, latex: string }

// POST /api/cover-letter/pdf
// Request: { latex: string }
// Response: PDF binary (same pattern as /api/compile)
```

### Existing API Route Pattern to Follow
```typescript
// Every API route in this project follows this pattern:
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;
  // ... validate body with Zod, call service, return response
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| fuzz.ratio only | fuzz.token_set_ratio + token_sort_ratio | fuzzball v2.x | Token-based matching handles word order and subset differences much better for resume entries |
| Sequential Claude calls | Promise.all() parallel calls | Always the JS pattern | 4x faster for independent persona calls |
| claude-3-5-sonnet | claude-sonnet-4-20250514 | Already in project | Better structured output compliance, used in tailoring-service.ts |

**Deprecated/outdated:**
- fuzzball v1.x: Use v2.x for better performance and ESM support
- Claude 3.5 Sonnet: Project already uses Claude Sonnet 4 (claude-sonnet-4-20250514)

## Open Questions

1. **Cover letter preview rendering approach**
   - What we know: User needs to edit content before PDF download. The LaTeX compiles to PDF but cannot be edited visually as LaTeX.
   - What's unclear: Whether to show a plain textarea (simple but no formatting preview) or an HTML rendering that approximates the PDF layout.
   - Recommendation: Use a plain textarea for the body text + an HTML preview card that approximates the layout (header + table/paragraphs). When user edits in the textarea, the preview updates. PDF download re-injects the textarea content into the LaTeX template. This avoids LaTeX preview complexity while giving reasonable WYSIWYG feedback.

2. **Deep Analysis caching strategy**
   - What we know: Running 4 persona calls + synthesis is expensive (~5 calls). User might re-tailor with different intensity but same JD+resume.
   - What's unclear: What cache key to use (JD content hash + resume document hash?), how long to cache.
   - Recommendation: Cache deep analysis results in the tailoring store (Zustand, ephemeral). Key by `jdId + resumeDocHash`. If the same JD+resume combo is detected, skip re-running persona calls and reuse cached reviews. Cache clears on page reload (ephemeral store).

3. **Dedup notification delivery mechanism**
   - What we know: After auto-detect, show "Found N potential duplicates. Review?" notification.
   - What's unclear: Toast notification vs. persistent banner vs. redirect prompt.
   - Recommendation: Use a toast notification (already have sonner/toast patterns in the app) that links to the Experience Bank page with `?tab=duplicates` query param. The sidebar badge persists as the ongoing indicator.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.x |
| Config file | vitest.config.ts |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| EXPB-01 | Dedup detection finds near-duplicate entries | unit | `npx vitest run src/__tests__/dedup-service.test.ts -x` | Wave 0 |
| EXPB-01 | Dedup API returns duplicate pairs for user | integration | `npx vitest run src/__tests__/dedup-api.test.ts -x` | Wave 0 |
| EXPB-02 | Merge produces correct canonical entry | unit | `npx vitest run src/__tests__/dedup-merge.test.ts -x` | Wave 0 |
| EXPB-02 | Merge API creates entry and archives sources | integration | `npx vitest run src/__tests__/merge-api.test.ts -x` | Wave 0 |
| AITL-01 | Deep Analysis toggle state management | unit | `npx vitest run src/__tests__/deep-analysis-store.test.ts -x` | Wave 0 |
| AITL-02 | 4 persona calls run in parallel and produce reviews | unit | `npx vitest run src/__tests__/deep-analysis-service.test.ts -x` | Wave 0 |
| AITL-02 | Deep analysis API returns synthesis result | integration | `npx vitest run src/__tests__/deep-analysis-api.test.ts -x` | Wave 0 |
| AITL-03 | Cover letter generation produces correct LaTeX | unit | `npx vitest run src/__tests__/cover-letter-service.test.ts -x` | Wave 0 |
| AITL-03 | Cover letter PDF compilation works | integration | `npx vitest run src/__tests__/cover-letter-api.test.ts -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/dedup-service.test.ts` -- covers EXPB-01 (fuzzball matching logic)
- [ ] `src/__tests__/dedup-api.test.ts` -- covers EXPB-01 (API endpoint)
- [ ] `src/__tests__/dedup-merge.test.ts` -- covers EXPB-02 (merge logic)
- [ ] `src/__tests__/merge-api.test.ts` -- covers EXPB-02 (merge endpoint)
- [ ] `src/__tests__/deep-analysis-store.test.ts` -- covers AITL-01 (store toggle)
- [ ] `src/__tests__/deep-analysis-service.test.ts` -- covers AITL-02 (persona pipeline)
- [ ] `src/__tests__/deep-analysis-api.test.ts` -- covers AITL-02 (API endpoint)
- [ ] `src/__tests__/cover-letter-service.test.ts` -- covers AITL-03 (generation)
- [ ] `src/__tests__/cover-letter-api.test.ts` -- covers AITL-03 (PDF compilation)

## Sources

### Primary (HIGH confidence)
- Codebase inspection of `src/lib/db/bank-repository.ts`, `src/lib/ai/client.ts`, `src/lib/ai/tailoring-service.ts`, `src/lib/latex/compiler.ts` -- existing infrastructure patterns
- `Apple_Cover_Letter_MLE/` directory -- LaTeX template structure (main.tex, body.tex, info.tex) providing exact table format specification
- `src/components/ui/sidebar.tsx` -- SidebarMenuBadge component already exported and available
- `package.json` -- confirmed all dependencies, vitest test runner, escape-latex already installed
- [fuzzball.js GitHub README](https://github.com/nol13/fuzzball.js/blob/master/README.md) -- API reference for ratio, token_set_ratio, extract, dedupe functions
- [fuzzball npm](https://www.npmjs.com/package/fuzzball) -- confirmed latest version and bundle sizes

### Secondary (MEDIUM confidence)
- [Parallel Processing with Claude](https://codesignal.com/learn/courses/exploring-workflows-with-claude-in-typescript/lessons/parallel-processing-with-claude) -- Promise.all pattern for Claude API
- [Anthropic API docs](https://docs.anthropic.com/claude/reference/getting-started-with-the-api) -- rate limits and best practices
- Web search on Next.js PDF generation -- confirmed pdflatex reuse is the best approach for this project

### Tertiary (LOW confidence)
- None -- all findings verified against codebase or official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - fuzzball is the only new dep, explicitly decided in v2 roadmap; all other deps already installed
- Architecture: HIGH - all patterns follow established project conventions (API routes, Zustand stores, Claude calls, pdflatex)
- Pitfalls: HIGH - verified against actual codebase patterns (escape-latex exists, archive method exists, compiler.ts patterns)
- Deep Analysis prompts: MEDIUM - persona prompt engineering is Claude's discretion, will need iteration during implementation

**Research date:** 2026-03-19
**Valid until:** 2026-04-19 (stable domain, no fast-moving dependencies)
