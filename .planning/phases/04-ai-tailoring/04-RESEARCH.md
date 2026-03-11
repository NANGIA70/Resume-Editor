# Phase 4: AI Tailoring - Research

**Researched:** 2026-03-11
**Phase:** 04-ai-tailoring
**Confidence:** HIGH

## Table of Contents

1. [Claude Prompt Engineering for Resume Tailoring](#1-claude-prompt-engineering-for-resume-tailoring)
2. [Diff/Annotation Engine](#2-diffannotation-engine)
3. [Match Score Algorithm](#3-match-score-algorithm)
4. [Experience Bank Pre-Filtering](#4-experience-bank-pre-filtering)
5. [JD Storage Schema](#5-jd-storage-schema)
6. [LaTeX-Aware Tailoring](#6-latex-aware-tailoring)
7. [Cost Optimization](#7-cost-optimization)
8. [Validation Architecture](#validation-architecture)

---

## 1. Claude Prompt Engineering for Resume Tailoring

### Prompt Template Architecture

Each of the four intensity levels requires a **separate prompt template** (not a parameterized variant). The CONTEXT.md decisions are explicit: "Each level has its own Claude prompt template (not parameterized -- truly separate prompts)."

The existing prompt pattern from `src/lib/ai/prompts/resume-parse.ts` provides the template: a system prompt string + a JSON schema for structured output. Tailoring prompts follow the same structure but with four distinct files.

**File layout (following existing `src/lib/ai/prompts/` convention):**
```
src/lib/ai/prompts/
  resume-parse.ts          # existing
  tailor-keyword.ts        # Level 1: keyword alignment
  tailor-minor.ts          # Level 2: minor tweaks
  tailor-balanced.ts       # Level 3: balanced restructure
  tailor-restart.ts        # Level 4: complete restart
  jd-analyze.ts            # JD keyword extraction + analysis
```

### Prompt Design Per Intensity Level

Each prompt must explicitly define **scope**, **authority**, and **constraints** (per PITFALLS.md Pitfall 7):

#### Level 1: Keyword Alignment
- **Scope:** Individual bullet text within existing entries only
- **Authority:** May rephrase existing text. May NOT add new content, restructure, remove bullets, or change section/entry order.
- **Constraints:** Output must contain the same number of sections, entries, and bullets as input. Only the `text` field of bullets may differ. Must naturally weave in JD keywords -- no stuffing.
- **Claude call pattern:** Single call. Input = resume document + JD keywords. Output = array of `{ bulletId, originalText, suggestedText, keywordsIncorporated }`.
- **Anti-hallucination:** "You may ONLY rephrase existing bullet text. Do NOT invent metrics, technologies, or accomplishments. If a keyword cannot be naturally incorporated, leave the bullet unchanged."

#### Level 2: Minor Tweaks
- **Scope:** Bullet text within existing entries. May rewrite more aggressively for targeting.
- **Authority:** May rewrite bullets substantially. May reorder bullets within an entry. May NOT add/remove entries, sections, or change section order.
- **Constraints:** Same structure skeleton. Bullet count per entry may change (consolidation or splitting allowed). No content invention.
- **Claude call pattern:** Per-section calls for parallelism, or single call for small resumes. Output = per-entry array of `{ entryId, originalBullets, suggestedBullets, rationale }`.
- **Anti-hallucination:** "You may ONLY use information present in the original resume. If you rephrase, the underlying accomplishment must be identical. Tag any claim you are uncertain about with [VERIFY]."

#### Level 3: Balanced Restructure
- **Scope:** Full resume. May restructure sections, rewrite language, AND suggest content swaps from experience bank.
- **Authority:** May reorder sections. May suggest replacing entries with bank alternatives. May rewrite all text. May add a summary section if missing.
- **Constraints:** Swaps are suggestions, never auto-applied. Every suggestion must cite source (original bullet or bank entry ID).
- **Claude call pattern:** Multi-step. Step 1: Analyze JD + identify gaps. Step 2: Match bank entries to gaps. Step 3: Generate restructured resume with swap suggestions.
- **Anti-hallucination:** "Every bullet point in your output MUST have a `sourceId` field pointing to either an original resume bullet or a bank entry. If you cannot attribute a claim, do not include it."

#### Level 4: Complete Restart (Guided Rebuild)
- **Scope:** Full rebuild using experience bank as source material, with original resume structure as skeleton.
- **Authority:** May select entirely different entries from the bank. May rebuild all bullet text. Keeps the section structure skeleton (types and order) from the original resume.
- **Constraints:** Must use original resume section types as scaffolding. Every bullet must trace to a bank entry. Never fabricate.
- **Claude call pattern:** Multi-step. Step 1: Analyze JD requirements. Step 2: Rank all bank entries by relevance. Step 3: Select best content and generate resume.
- **Anti-hallucination:** "This is a rebuild, not a fabrication. Every bullet you write must be a rephrasing of content from a specific experience bank entry. Return the `bankEntryId` and `bankBulletId` for every bullet. If the bank is insufficient to fill a section, return it empty with a `[NEEDS_CONTENT]` flag."

### Structured Output Schema

All levels return the same top-level schema (a `TailoringResult`), but with different fields populated depending on the level:

```typescript
interface TailoringResult {
  suggestions: BulletSuggestion[];
  swapSuggestions: SwapSuggestion[];  // Only populated at balanced/restart
  matchScore: MatchScoreBreakdown;
  warnings: string[];                  // e.g., "[VERIFY]" flagged items
}

interface BulletSuggestion {
  sectionId: string;
  entryId: string;
  bulletId: string;                    // Original bullet ID (null for new bullets)
  action: 'rewrite' | 'add' | 'remove' | 'keep';
  originalText: string;
  suggestedText: string;
  rationale: string;
  sourceId?: string;                   // Bank entry/bullet ID for attribution
  keywordsIncorporated?: string[];
  confidence: 'high' | 'medium' | 'low';
}

interface SwapSuggestion {
  sectionId: string;
  currentEntryId: string;
  suggestedBankEntryId: string;
  reason: string;                      // "This project mentions distributed systems..."
  relevanceScore: number;              // 0-1
}
```

The JSON schema passed to `output_config.format` must remain relatively flat -- deeply nested optional fields increase grammar compilation time (per PITFALLS.md Integration Gotchas). The schema above keeps nesting to two levels max.

### Few-Shot Examples

Each prompt template should include 2-3 examples wrapped in `<example>` tags showing:
- An original bullet, a JD excerpt, and the expected rewrite
- A case where the bullet should remain unchanged (keyword cannot be naturally incorporated)
- (For levels 3-4) A swap suggestion with proper attribution

Anthropic's documentation confirms that 3-5 few-shot examples dramatically improve accuracy and format adherence.

### Long Document Ordering

Per Anthropic's prompting best practices, longform data (resume, bank, JD) should go **at the top** of the prompt, with instructions and query at the bottom. This can improve response quality by up to 30% for complex multi-document inputs.

**Prompt structure order:**
1. System prompt (cached -- see cost optimization)
2. JD text (user message, large)
3. Resume document JSON (user message, large)
4. Experience bank entries JSON (user message, large -- levels 3-4 only)
5. Instructions and constraints (user message, at the end)

---

## 2. Diff/Annotation Engine

### Requirements Recap

- Inline diff highlights: red (removed) / green (added) directly on resume content
- Per-bullet accept/reject granularity
- LaTeX diff toggle for power users
- PDF preview updates live on accept/reject

### Diff Computation Approach

The diff operates at **two granularities**:

1. **Structural diff** (entry level): Which entries are added, removed, swapped, or reordered. This is determined by the `BulletSuggestion.action` field from Claude's output -- no algorithmic diffing needed.

2. **Text diff** (within a bullet): For `rewrite` suggestions, compute a word-level diff between `originalText` and `suggestedText` to show inline red/green highlights.

**Recommended library:** The [`diff`](https://www.npmjs.com/package/diff) package (jsdiff) by kpdecker. It provides `diffWords(oldStr, newStr)` which returns an array of change objects (`{ added: boolean, removed: boolean, value: string }`). This is the most popular, actively maintained option with 40M+ weekly downloads, and already used transitively by Vitest in the project.

```typescript
import { diffWords } from 'diff';

interface WordChange {
  text: string;
  type: 'added' | 'removed' | 'unchanged';
}

function computeBulletDiff(original: string, suggested: string): WordChange[] {
  const changes = diffWords(original, suggested);
  return changes.map(change => ({
    text: change.value,
    type: change.added ? 'added' : change.removed ? 'removed' : 'unchanged',
  }));
}
```

### UI Component Architecture

The diff display does NOT require a full diff viewer library (like `react-diff-viewer-continued`). Those are designed for code/file diffs. Instead, build a custom inline annotation component:

```
<BulletSuggestionRow>
  ├── <InlineDiff>           // Red/green word-level highlights
  │     Renders WordChange[] as styled spans
  ├── <AcceptRejectControls>  // Checkmark / X buttons
  │     Accept: applies suggestedText to the resume document
  │     Reject: keeps originalText, removes suggestion
  └── <RationaleTooltip>     // Hover to see why the change was made
```

**Existing pattern to follow:** `src/components/upload/parse-review-banner.tsx` already implements a review mode with accept/discard. The tailoring suggestion UI follows the same pattern but at bullet granularity instead of document granularity.

### State Management for Suggestions

Extend the Zustand store with tailoring state:

```typescript
interface TailoringState {
  // JD and analysis
  currentJd: JobDescription | null;
  jdKeywords: string[];                    // Editable tags
  jdAnalysis: JDAnalysis | null;

  // Tailoring results
  suggestions: BulletSuggestion[];
  swapSuggestions: SwapSuggestion[];
  matchScore: MatchScoreBreakdown | null;

  // Per-suggestion decisions
  suggestionDecisions: Record<string, 'accepted' | 'rejected' | 'pending'>;

  // UI state
  tailoringIntensity: IntensityLevel;
  isTailoring: boolean;
  tailoringError: string | null;
  showLatexDiff: boolean;                  // Power user toggle
}
```

The `suggestionDecisions` map tracks the user's accept/reject choices by suggestion ID. When a suggestion is accepted:
1. The resume document is updated (bullet text replaced)
2. The match score recalculates
3. The PDF preview recompiles (via existing 800ms debounce)

When rejected, the suggestion is marked as rejected and visually dimmed but kept available for reconsideration.

### LaTeX Diff View (Power Users)

For `rawLatex` documents, the diff must operate on the LaTeX source instead of the structured model. Two approaches:

**Approach A (Recommended):** Apply changes to the structured model first, then regenerate LaTeX. Show a diff between the original `rawLatex` and the newly generated LaTeX. This leverages the existing template rendering pipeline.

**Approach B:** Have Claude output LaTeX-aware diffs directly. Risky because Claude may generate invalid LaTeX (Pitfall 2). Not recommended.

For the toggle UI, use the `diff` library's `diffLines` function on the two LaTeX sources and render with a simple side-by-side or unified diff view. A lightweight custom component suffices -- no need for `react-diff-viewer-continued` as a dependency.

### Accept/Reject Flow

```
User triggers tailoring
    → Claude returns TailoringResult
    → Suggestions stored in Zustand (all 'pending')
    → Editor renders inline diffs on each bullet
    → User clicks Accept on bullet B1
        → document.sections[x].entries[y].bullets[z].text = suggestion.suggestedText
        → suggestionDecisions[B1] = 'accepted'
        → matchScore recalculated client-side
        → PDF preview recompiles (debounced)
    → User clicks Reject on bullet B2
        → suggestionDecisions[B2] = 'rejected'
        → Inline diff hidden, original text restored visually
        → matchScore recalculated
    → "Accept All" / "Reject All" buttons for batch operations
```

---

## 3. Match Score Algorithm

### Requirements Recap

- Percentage badge ("73% match") in toolbar
- Expandable breakdown: hard skills, soft skills, keywords, structure
- Updates in real-time as user accepts/rejects

### Scoring Methodology

The match score should be computed **client-side** after the initial JD analysis, so it can update instantly on accept/reject without API calls. The JD analysis (done server-side by Claude) provides the scoring rubric.

#### JD Analysis Output (from Claude)

```typescript
interface JDAnalysis {
  hardSkills: JDRequirement[];       // e.g., "Python", "AWS", "distributed systems"
  softSkills: JDRequirement[];       // e.g., "leadership", "communication"
  keywords: string[];                // Important terms not in skill categories
  experienceLevel: string;           // e.g., "senior", "mid", "entry"
  educationRequirements: string[];
  industryTerms: string[];
  priorities: JDPriority[];          // Ranked list of what matters most
}

interface JDRequirement {
  term: string;
  importance: 'required' | 'preferred' | 'nice-to-have';
  context: string;                   // Where in the JD this appears
}

interface JDPriority {
  category: string;
  weight: number;                    // 0-1, sums to 1.0
}
```

#### Client-Side Scoring Algorithm

```typescript
function computeMatchScore(
  resume: ResumeDocument,
  jdAnalysis: JDAnalysis
): MatchScoreBreakdown {
  const resumeText = extractAllText(resume).toLowerCase();
  const resumeSkills = extractAllSkills(resume);

  // 1. Hard skills match (weight: 0.35)
  const hardSkillScore = scoreRequirements(
    jdAnalysis.hardSkills, resumeText, resumeSkills
  );

  // 2. Soft skills match (weight: 0.15)
  const softSkillScore = scoreRequirements(
    jdAnalysis.softSkills, resumeText, resumeSkills
  );

  // 3. Keyword coverage (weight: 0.30)
  const keywordScore = scoreKeywords(
    jdAnalysis.keywords, resumeText
  );

  // 4. Structure/completeness (weight: 0.20)
  const structureScore = scoreStructure(
    resume, jdAnalysis
  );

  const overall = Math.round(
    hardSkillScore.score * 0.35 +
    softSkillScore.score * 0.15 +
    keywordScore.score * 0.30 +
    structureScore.score * 0.20
  );

  return {
    overall,
    breakdown: {
      hardSkills: hardSkillScore,
      softSkills: softSkillScore,
      keywords: keywordScore,
      structure: structureScore,
    },
  };
}
```

Each sub-score function checks presence of terms (exact match + stemmed match + synonym match for common variations). The `importance` field weights individual items: `required` terms count 2x, `preferred` 1x, `nice-to-have` 0.5x.

**Stemming/matching approach:** Use simple substring matching + a small lookup table for common variations (e.g., "JavaScript"/"JS"/"javascript", "machine learning"/"ML"). Avoid pulling in a full NLP library. The keyword list from JD analysis already provides normalized terms.

#### Structure Score Heuristics

- Has a summary section? (+10 if JD is senior-level)
- Section count appropriate? (experience, skills, education present)
- Bullet count per entry reasonable? (3-5 per entry is optimal)
- Resume fits one page? (penalty for overflow)

### Real-Time Updates

The score recalculates on every accept/reject by re-running `computeMatchScore` against the current document state. This is a pure computation (no API call), fast enough to run synchronously in a React effect.

```typescript
// In the editor component
const matchScore = useMemo(
  () => jdAnalysis ? computeMatchScore(document, jdAnalysis) : null,
  [document, jdAnalysis]
);
```

---

## 4. Experience Bank Pre-Filtering

### The Problem

The experience bank can grow large (50+ entries, 15K+ tokens). Sending everything to Claude in every tailoring request wastes tokens and money, and may exceed practical context limits.

### Options Evaluated

#### Option A: Keyword Matching (Simple, Cheap)

Extract keywords from the JD. For each bank entry, compute keyword overlap between the entry's `skills[]`, `bullets[].skills[]`, `bullets[].text`, `relevanceContext`, and `title` against the JD keywords.

**Pros:** Zero extra dependencies. Zero extra API calls. Works with existing `bankRepository.findAll()`. Runs in milliseconds.
**Cons:** Misses semantic similarity ("distributed systems" won't match "microservices architecture"). Lower recall for creative matching.

**Implementation:**
```typescript
function preFilterByKeyword(
  entries: ExperienceBankEntry[],
  jdKeywords: string[],
  topK: number = 15
): ExperienceBankEntry[] {
  const normalizedKeywords = jdKeywords.map(k => k.toLowerCase());

  const scored = entries.map(entry => {
    const entryText = [
      entry.title,
      entry.organization ?? '',
      entry.description ?? '',
      entry.relevanceContext ?? '',
      ...entry.skills,
      ...entry.bullets.flatMap(b => [b.text, ...b.skills]),
    ].join(' ').toLowerCase();

    const matchCount = normalizedKeywords.filter(kw =>
      entryText.includes(kw)
    ).length;

    return { entry, score: matchCount / normalizedKeywords.length };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(s => s.entry);
}
```

#### Option B: Embedding-Based Semantic Search (Higher Quality, More Complex)

Generate embeddings for each bank entry and the JD. Use cosine similarity to find the most relevant entries.

**Key finding: Anthropic does not offer its own embedding model.** Their recommended partner is Voyage AI. Other options include OpenAI's `text-embedding-3-small` and open-source models via `@xenova/transformers` (runs locally in Node.js).

**sqlite-vec** is the successor to sqlite-vss for SQLite-native vector search. It works with `better-sqlite3` (already in the project). Installation: `npm install sqlite-vec`. It stores vectors as BLOBs in ordinary SQLite tables and supports KNN queries.

**Pros:** Catches semantic similarity that keyword matching misses. Better recall for creative content matching.
**Cons:** Adds dependency on an embedding provider (external API or local model). Requires embedding generation on bank entry creation/update. Adds complexity (vector storage, re-indexing). 384-1024 dimensions per entry stored in SQLite.

**Implementation sketch with sqlite-vec:**
```typescript
import * as sqliteVec from 'sqlite-vec';

// In db initialization
sqliteVec.load(rawDb);

// Create embeddings table
rawDb.exec(`
  CREATE VIRTUAL TABLE IF NOT EXISTS bank_embeddings
  USING vec0(id TEXT PRIMARY KEY, embedding FLOAT[384])
`);

// On bank entry create/update
async function embedAndStore(entry: ExperienceBankEntry) {
  const text = serializeEntryForEmbedding(entry);
  const embedding = await generateEmbedding(text); // External API call
  rawDb.prepare(`
    INSERT OR REPLACE INTO bank_embeddings(id, embedding)
    VALUES (?, ?)
  `).run(entry.id, new Float32Array(embedding));
}

// Pre-filter by semantic similarity
function findSimilarEntries(jdEmbedding: Float32Array, topK: number) {
  return rawDb.prepare(`
    SELECT id, distance
    FROM bank_embeddings
    WHERE embedding MATCH ?
    ORDER BY distance
    LIMIT ?
  `).all(new Float32Array(jdEmbedding), topK);
}
```

#### Option C: Two-Pass Hybrid (Recommended)

Use keyword matching as the primary filter (fast, free). For levels 3-4 where quality matters most, optionally fall back to embedding similarity if keyword matching returns too few results.

**v1 recommendation:** Start with Option A (keyword matching only). It is sufficient for a v1 where the bank is typically under 50 entries. Add embeddings in a later iteration if keyword matching proves insufficient, since the architecture supports it (entries already have `skills[]` and `relevanceContext` fields designed for this).

**Rationale:**
- The bank is small in v1 (one user, typically 20-50 entries). Sending all 50 entries to Claude Sonnet costs ~$0.003 in input tokens. Pre-filtering saves cents, not dollars.
- Keyword matching + Claude's own reasoning is often sufficient. Claude can assess relevance from the full context when the bank is small.
- Embeddings add three dependencies: an embedding provider, sqlite-vec, and an embedding-on-write hook. Each is a failure point.
- The `relevanceContext` field on bank entries (already in the schema) provides user-annotated relevance hints that keyword matching can leverage effectively.

**Upgrade path:** If/when the bank exceeds ~100 entries or keyword matching demonstrably misses relevant content, add sqlite-vec + a local embedding model (`@xenova/transformers` with `all-MiniLM-L6-v2`, 384 dimensions, runs fully local, no API dependency).

---

## 5. JD Storage Schema

### Requirements

- JDs saveable with labels
- Users can re-tailor for the same job later
- Store in SQLite alongside experience bank

### Drizzle Schema

Add a new table to `src/lib/db/schema.ts`:

```typescript
export const jobDescriptions = sqliteTable('job_descriptions', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),              // User-provided name, e.g., "Senior SWE at Stripe"
  content: text('content').notNull(),           // Full JD text
  keywords: text('keywords', { mode: 'json' }).$type<string[]>(),  // Extracted keywords (editable)
  analysis: text('analysis', { mode: 'json' }).$type<JDAnalysis>(), // Cached Claude analysis
  companyName: text('company_name'),
  roleTitle: text('role_title'),
  url: text('url'),                             // Link to original posting
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});
```

### Zod Validation Schema

```typescript
export const jobDescriptionSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(200),
  content: z.string().min(10).max(50000),
  keywords: z.array(z.string()).optional(),
  analysis: z.any().optional(),              // JDAnalysis validated separately
  companyName: z.string().max(200).optional(),
  roleTitle: z.string().max(200).optional(),
  url: z.string().url().optional().or(z.literal('')),
  createdAt: z.string(),
  updatedAt: z.string(),
  archived: z.boolean().default(false),
});

export const createJobDescriptionSchema = jobDescriptionSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  keywords: true,
  analysis: true,
});
```

### API Endpoints

- `POST /api/jd` -- Create a new saved JD (auto-extract keywords via Claude)
- `GET /api/jd` -- List all saved JDs (with optional `?archived=true`)
- `GET /api/jd/[id]` -- Get a single JD with its cached analysis
- `PUT /api/jd/[id]` -- Update label, keywords, or content
- `DELETE /api/jd/[id]` -- Soft-delete (archive)
- `POST /api/jd/[id]/analyze` -- Re-analyze a JD (regenerate keywords and analysis)

### JD Analysis Caching

The `analysis` column caches Claude's JD analysis so re-tailoring the same JD does not require re-analyzing it. The analysis is invalidated (set to null) when `content` or `keywords` are updated.

---

## 6. LaTeX-Aware Tailoring

### Two Paths

The app has two document modes:
1. **Template-rendered:** Resume lives as a `ResumeDocument` model. LaTeX is generated from the model on compile.
2. **Raw LaTeX:** User uploaded `.tex`/`.zip`. The `rawLatex` field contains their original LaTeX. Compilation uses `rawLatex` directly (see `src/app/api/compile/route.ts` lines 40-43).

### Template-Rendered Path (Default)

Claude operates on the structured `ResumeDocument` model, not on LaTeX. The tailoring pipeline:
1. Claude receives resume as JSON (the model).
2. Claude returns suggestions as JSON (structured output).
3. Accepted suggestions update the model.
4. LaTeX is regenerated from the model via `generateLatex()`.
5. PDF compiles from generated LaTeX.

This is the safest path. Claude never touches LaTeX directly, avoiding Pitfall 2 (invalid LaTeX generation).

### Raw LaTeX Path

For users who uploaded their own LaTeX, the structured model is a "best effort" parse of their source. Modifications to the model may not round-trip perfectly to their original LaTeX style.

**Recommended approach:**

1. **Tailoring still operates on the structured model.** Claude receives the parsed `ResumeDocument` (not the raw LaTeX) and returns structured suggestions.
2. **Applying suggestions to rawLatex:** When a user accepts a suggestion, use regex-based text replacement on the `rawLatex` to find and replace the original bullet text with the suggested text. The original text is known (from the parse), so a targeted `string.replace()` is reliable for bullet-level changes.
3. **Fallback:** If the original text cannot be found in `rawLatex` (e.g., LaTeX macros transformed it), fall back to updating the structured model and regenerating LaTeX via the template path. Warn the user that their original formatting will change.

```typescript
function applyBulletToRawLatex(
  rawLatex: string,
  originalText: string,
  suggestedText: string
): string | null {
  // Escape special LaTeX chars in the search pattern
  const escaped = escapeForLatexSearch(originalText);
  if (rawLatex.includes(escaped)) {
    return rawLatex.replace(escaped, escapeLatex(suggestedText));
  }
  return null; // Fallback needed
}
```

### LaTeX Diff Toggle

For power users, show a side-by-side diff of the original `rawLatex` vs. the modified `rawLatex` (after applying accepted suggestions). Use `diffLines` from the `diff` package for line-level LaTeX diff display. This is a read-only view alongside the visual diff.

---

## 7. Cost Optimization

### Current Pricing (March 2026)

| Model | Input (per 1M tokens) | Output (per 1M tokens) | Best For |
|-------|----------------------|------------------------|----------|
| Claude Opus 4.6 | $5.00 | $25.00 | Most capable |
| Claude Sonnet 4.6 | $3.00 | $15.00 | Balanced |
| Claude Haiku 4.5 | $1.00 | $5.00 | Fast, cheap |

Source: [Anthropic Pricing](https://platform.claude.com/docs/en/about-claude/pricing)

**Note:** The project already uses `claude-sonnet-4-20250514` (see STATE.md decision). Sonnet 4.6 is the current generation equivalent.

### Model Selection Per Operation

| Operation | Recommended Model | Rationale | Est. Cost Per Call |
|-----------|-------------------|-----------|-------------------|
| JD Analysis (keyword extraction) | Haiku 4.5 | Simple extraction task, small output | ~$0.005 |
| Keyword Alignment (Level 1) | Sonnet 4.6 | Needs language quality for natural rephrasing | ~$0.02 |
| Minor Tweaks (Level 2) | Sonnet 4.6 | Rewriting requires good language model | ~$0.03 |
| Balanced Restructure (Level 3) | Sonnet 4.6 | Multi-step but Sonnet is sufficient | ~$0.05-0.08 |
| Complete Restart (Level 4) | Sonnet 4.6 | Longest context (bank + resume + JD) | ~$0.08-0.12 |
| Match Score (after initial JD analysis) | None (client-side) | Pure computation, no API call | $0 |

**Decision: Use Haiku for JD analysis, Sonnet for all tailoring levels.** Opus is unnecessary -- Sonnet's quality is sufficient for resume rewriting, and the cost difference is meaningful at scale ($3/$15 vs $5/$25). Reserve Opus consideration for a future quality comparison if Sonnet proves insufficient.

### Prompt Caching Strategy

Prompt caching reduces cost by up to 90% for repeated prefixes and latency by up to 85%. Cache reads cost 0.1x the base input token price.

**What to cache:**
- System prompts (identical across all requests at the same intensity level) -- mark with `cache_control`
- Few-shot examples (identical across requests) -- include in the cached prefix

**How to implement:**
```typescript
const response = await client.messages.create({
  model: 'claude-sonnet-4-20250514',
  max_tokens: 4096,
  system: [
    {
      type: 'text',
      text: TAILOR_KEYWORD_SYSTEM_PROMPT,
      cache_control: { type: 'ephemeral' },  // 5-min TTL, auto-refreshed
    },
  ],
  messages: [
    {
      role: 'user',
      content: [
        { type: 'text', text: `<jd>${jdText}</jd>` },
        { type: 'text', text: `<resume>${JSON.stringify(resumeDoc)}</resume>` },
        { type: 'text', text: TAILORING_INSTRUCTIONS },
      ],
    },
  ],
  output_config: { format: tailoringJsonSchema },
});
```

The system prompt + few-shot examples (typically 2-3K tokens) are cached. The JD and resume change per request, so they are not cached. Minimum 1,024 tokens for a cache checkpoint.

**Expected savings:** System prompt (~2K tokens) cached across multiple tailoring attempts for the same session. Saves ~$0.005 per subsequent call. More significant for users who iterate (try multiple intensity levels on the same resume + JD).

### Token Budget Controls

Set explicit `max_tokens` on every API call:

| Operation | max_tokens |
|-----------|-----------|
| JD Analysis | 2,048 |
| Keyword Alignment | 4,096 |
| Minor Tweaks | 4,096 |
| Balanced Restructure | 8,192 |
| Complete Restart | 8,192 |

### Rate Limiting

Even for v1 single-user, add basic rate limiting to prevent accidental cost explosions:
- Max 20 tailoring operations per hour per session
- Max 100 API calls per day total
- Track token usage in the JD table (cumulative tokens used per JD)
- Log per-request cost using response `usage` fields

### Batch API

Not applicable for interactive tailoring (requires real-time response). But useful if a future feature does batch analysis of multiple JDs.

---

## Validation Architecture

### Overview

Validation occurs at every boundary in the tailoring pipeline to catch errors early and prevent data corruption.

### Layer 1: Input Validation (API Route)

Every API endpoint validates inputs with Zod before processing:

```
POST /api/tailor
  ├── Validate document: resumeDocumentSchema.safeParse()     [existing]
  ├── Validate JD: jobDescriptionSchema.safeParse()           [new]
  ├── Validate intensity: z.enum(['keyword','minor','balanced','restart'])
  └── Validate bank entries: ExperienceBankEntry[] (if levels 3-4)
```

**Existing pattern:** `src/app/api/compile/route.ts` validates with `resumeDocumentSchema.safeParse(body.document)`. The `/api/tailor` route follows the same pattern.

### Layer 2: Claude Output Validation

Claude's structured output is constrained by `output_config.format` (JSON schema), but the schema only guarantees format, NOT accuracy. Post-processing validates semantic correctness:

```typescript
function validateTailoringResult(
  result: TailoringResult,
  originalDoc: ResumeDocument,
  bankEntries: ExperienceBankEntry[],
  intensity: IntensityLevel
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Structural integrity
  for (const suggestion of result.suggestions) {
    // Verify referenced sections/entries/bullets exist in original
    if (!findBullet(originalDoc, suggestion.sectionId, suggestion.entryId, suggestion.bulletId)) {
      errors.push(`Suggestion references non-existent bullet ${suggestion.bulletId}`);
    }

    // 2. Anti-hallucination: check source attribution (levels 3-4)
    if (['balanced', 'restart'].includes(intensity) && suggestion.action === 'add') {
      if (!suggestion.sourceId) {
        warnings.push(`New bullet has no source attribution: "${suggestion.suggestedText.slice(0, 50)}..."`);
      } else if (!bankEntries.find(e => e.id === suggestion.sourceId)) {
        errors.push(`Source ID ${suggestion.sourceId} not found in bank`);
      }
    }

    // 3. Scope enforcement
    if (intensity === 'keyword' && suggestion.action !== 'rewrite' && suggestion.action !== 'keep') {
      errors.push(`Keyword level cannot ${suggestion.action} bullets`);
    }
  }

  // 4. Verify swap suggestions reference valid bank entries
  for (const swap of result.swapSuggestions) {
    if (!bankEntries.find(e => e.id === swap.suggestedBankEntryId)) {
      errors.push(`Swap references non-existent bank entry ${swap.suggestedBankEntryId}`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}
```

### Layer 3: Document Integrity After Accept

When a user accepts a suggestion, the modified document is validated:

```typescript
function applySuggestion(
  document: ResumeDocument,
  suggestion: BulletSuggestion
): ResumeDocument {
  const updated = applyBulletChange(document, suggestion);

  // Validate the modified document still passes Zod schema
  const validation = resumeDocumentSchema.safeParse(updated);
  if (!validation.success) {
    console.error('[tailor] Document invalid after applying suggestion:', validation.error);
    throw new Error('Suggestion would produce an invalid document');
  }

  return updated;
}
```

### Layer 4: LaTeX Compilation Guard

After accepting suggestions, the modified document compiles to LaTeX and then to PDF. Compilation failure is caught and surfaced:

- If compilation fails after a suggestion is accepted, revert the suggestion and show an error
- Use the existing debounced compile hook -- compilation is already async with error handling
- For raw LaTeX documents, validate that the text replacement did not break LaTeX syntax

### Layer 5: Match Score Sanity

The client-side match score is validated:
- Score must be 0-100 (clamp if computation produces values outside range)
- Breakdown scores must sum reasonably (each sub-score 0-100)
- If match score drops after accepting a suggestion, show a warning ("This change may reduce your match score")

### Layer 6: Cost Guard

Track cumulative API cost per session and per day:

```typescript
interface UsageTracker {
  sessionCalls: number;
  sessionInputTokens: number;
  sessionOutputTokens: number;
  sessionCostUsd: number;
  dailyCalls: number;
  dailyCostUsd: number;
}
```

Refuse to make API calls if:
- Session calls exceed 20
- Daily cost exceeds $5.00 (configurable)
- Any single request would exceed 50K input tokens

### Error Recovery

| Failure | Recovery |
|---------|----------|
| Claude returns invalid JSON despite schema | Retry once with same prompt. If still invalid, show error and suggest trying a different intensity level. |
| Claude hallucinates content (detected by validation) | Strip invalid suggestions, show remaining valid ones. Log the failure for prompt improvement. |
| LaTeX compilation fails after suggestion acceptance | Revert the suggestion. Show the compilation error. Suggest using the template-rendered path. |
| Claude API timeout (>30s) | Show partial results if streaming was used. Otherwise show "try again" with a simpler request (e.g., downgrade intensity). |
| Claude API rate limit (429) | Exponential backoff with jitter (1s, 2s, 4s). Show user a "please wait" message. |
| Experience bank is empty (levels 3-4) | Downgrade to level 2 behavior. Show a message: "Add more entries to your experience bank for better results at this intensity level." |

### Test Strategy

| Test Type | What It Validates | How |
|-----------|-------------------|-----|
| Unit: prompt construction | Each prompt template produces valid schema-constrained prompts | Vitest tests asserting prompt structure, token count, schema completeness |
| Unit: diff computation | `diffWords` produces correct change arrays for various bullet rewrites | Vitest tests with known input/output pairs |
| Unit: match score | Score calculation is deterministic and handles edge cases (empty resume, empty JD) | Vitest tests with fixture data |
| Unit: keyword pre-filter | Pre-filter ranks relevant entries higher than irrelevant ones | Vitest tests with known bank + JD combinations |
| Integration: Claude structured output | Claude returns valid `TailoringResult` JSON for each intensity level | Integration tests with real API calls (skip in CI, run manually) |
| Integration: end-to-end tailoring | Full pipeline: JD analysis -> pre-filter -> tailoring -> validation -> apply | Integration tests combining mocked Claude responses with real validation |
| Integration: JD CRUD | Save/load/update/delete JDs with analysis caching | Vitest tests against in-memory SQLite |
| Validation: anti-hallucination | Post-processing catches fabricated content | Unit tests with intentionally hallucinated Claude responses |
| Validation: scope enforcement | Level 1 cannot restructure, level 2 cannot add entries, etc. | Unit tests per intensity level with out-of-scope suggestions |

---

## Key Dependencies and Risks

### New Dependencies

| Package | Purpose | Size | Risk |
|---------|---------|------|------|
| `diff` | Word-level text diffing for inline annotations | 37KB | LOW -- widely used, stable API, already a transitive dependency |
| `sqlite-vec` (deferred) | Vector search in SQLite for bank pre-filtering | ~2MB | MEDIUM -- deferred to post-v1; keyword matching is sufficient initially |

### Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Claude hallucination at levels 3-4 | HIGH | HIGH | Anti-hallucination prompts + source attribution + validation layer + user review |
| Prompt quality iteration takes longer than coding | HIGH | MEDIUM | Start with simple prompts, iterate based on real output quality. Budget time for prompt tuning. |
| Raw LaTeX bullet replacement breaks formatting | MEDIUM | MEDIUM | Fallback to template rendering. Warn users about formatting changes. |
| Match score feels arbitrary to users | MEDIUM | LOW | Transparent breakdown. Clear explanation of methodology. User can dismiss. |
| Cost overruns during development/testing | MEDIUM | LOW | Rate limiting. Token budgets. Use Haiku for testing. Track costs daily. |

---

## Sources

- [Anthropic Prompt Caching Documentation](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Anthropic Structured Outputs Documentation](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Anthropic Prompting Best Practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- [Anthropic Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [Anthropic Embeddings Guidance](https://platform.claude.com/docs/en/build-with-claude/embeddings)
- [Anthropic Token-Saving Updates](https://claude.com/blog/token-saving-updates)
- [Claude API Pricing 2026 Breakdown (DevTk.AI)](https://devtk.ai/en/blog/claude-api-pricing-guide-2026/)
- [Claude Prompt Engineering Best Practices 2026 (PromptBuilder)](https://promptbuilder.cc/blog/claude-prompt-engineering-best-practices-2026)
- [sqlite-vec -- Vector Search for SQLite (GitHub)](https://github.com/asg017/sqlite-vec)
- [Using sqlite-vec in Node.js (alexgarcia.xyz)](https://alexgarcia.xyz/sqlite-vec/js.html)
- [Building a Vector DB with SQLite in Node.js (DEV Community)](https://dev.to/sfundomhlungu/how-to-build-a-vector-database-with-sqlite-in-nodejs-1epd)
- [diff (jsdiff) -- npm](https://www.npmjs.com/package/diff)
- [jsdiff GitHub](https://github.com/kpdecker/jsdiff)
- [react-diff-viewer-continued (GitHub)](https://github.com/Aeolun/react-diff-viewer-continued)
- [Anthropic Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval)
- [Hands-On with Anthropic's Structured Output (Towards Data Science)](https://towardsdatascience.com/hands-on-with-anthropics-new-structured-output-capabilities/)

---
*Research for Phase 4: AI Tailoring (ResumeForge)*
*Researched: 2026-03-11*
