# Phase 11: Experience Bank Dedup & AI Enhancement - Context

**Gathered:** 2026-03-19
**Status:** Ready for planning

<domain>
## Phase Boundary

Three distinct features: (1) Experience bank duplicate detection with side-by-side merge UI, (2) Deep Analysis mode with multi-persona AI review before tailoring, (3) Cover letter generation in two formats (table + standard prose). Does NOT include activity feed, billing, chatbot, or LinkedIn import.

</domain>

<decisions>
## Implementation Decisions

### Dedup detection
- Two-level dedup: first match entries by title+org+date range (fuzzy, >80% threshold), then compare individual bullets within matched pairs for string similarity
- Trigger: BOTH auto-detect after parsing a new resume AND manual "Scan for Duplicates" button on experience bank page
- After auto-detect: notification "Found N potential duplicates. Review?" — non-blocking, user reviews later
- Count badge on Experience Bank sidebar nav item: "Experience Bank (3)" — amber/red badge, disappears when all resolved
- Library: fuzzball (already in research stack, not yet installed)

### Dedup merge UI
- Side-by-side view showing the duplicate pair in two columns
- Entry-level: choose which title/org/dates to keep
- Bullet-level: Keep Left / Keep Right / Keep Both / Merge buttons per bullet pair
- "Merge" button: AI (Claude) combines both bullet versions into one that uses the strongest verb, most specific metrics, clearest impact. User sees the merged result and can edit before accepting
- Preview the merged entry before confirming
- "Confirm Merge" button creates the canonical entry and removes the duplicate
- Accessible from Experience Bank page via a "Duplicates" filter/tab

### Deep Analysis mode
- Toggle switch above the intensity selector on the JD/tailoring page
- Label: "Deep Analysis" with description "Multi-perspective AI review for richer suggestions. Takes ~30s longer."
- When ON + user selects intensity: runs the full multi-persona pipeline before the standard tailoring
- 4 personas run in PARALLEL (not sequential): Recruiter, Hiring Manager, Domain Expert, ATS Software
  - Recruiter: keywords, formatting, ATS compatibility
  - Hiring Manager: impact, relevance, cultural fit
  - Domain Expert: role-specific technical depth (adapts to JD — e.g., Director of Engineering for SWE)
  - ATS Software: literal keyword matching, formatting flags
- Each persona produces a structured review
- A synthesis step combines all 4 reviews + generates "perfect version" reference points
- These feed into the standard tailoring pipeline as enriched context
- Results: same inline diff accept/reject format + extra "Analysis Insights" panel showing what each persona found
- Progress stepper during loading: "Recruiter reviewing... ✓" → "Hiring Manager reviewing... ✓" → "Domain Expert reviewing... ✓" → "ATS analyzing... ✓" → "Synthesizing suggestions..." (parallel but displayed sequentially for UX clarity)

### Cover letter generation
- Location: on the JD/tailoring page, "Generate Cover Letter" button alongside tailoring options (requires JD + resume loaded)
- Format selection BEFORE generation: dropdown with "Table Format" (user's personal style) and "Standard Prose" (traditional paragraph)
- Table format: two-column table mapping "What you're looking for" → "Where my experience overlaps", with brief intro and honest gap disclosure. Based on user's Overleaf template (Apple_Cover_Letter_MLE/)
- Standard prose format: traditional 3-4 paragraph cover letter (intro, why this role, key qualifications, closing)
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

</decisions>

<specifics>
## Specific Ideas

- The table-format cover letter is a real competitive differentiator — no other resume tool generates this format
- User's template: "What you're looking for" | "Where my experience overlaps" with specific job requirement → personal experience mapping. Honest gap disclosure at the end ("To be upfront about gaps: ...")
- Deep Analysis should feel like having a hiring committee review your resume — each persona catches different things
- Progress stepper creates transparency and excitement while waiting (~30s)
- Dedup merge with AI-combined bullets saves significant manual work

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/db/bank-repository.ts` — experience bank CRUD with userId scoping, findAllByUser
- `src/app/api/bank/` — bank API routes (GET, POST, PUT, DELETE, seed)
- `src/components/bank/` — bank-page, bank-entry-card, bank-entry-form, bank-entry-list, bank-seed-dialog
- `src/lib/ai/client.ts` — getAnthropicClient() and getAnthropicClientForUser(userId)
- `src/lib/ai/prompts/` — existing tailoring prompts (tailor-keyword, tailor-minor, tailor-balanced, tailor-restart)
- `src/lib/crypto/api-key-encryption.ts` — decrypt for per-user API key retrieval
- `src/components/tailoring/` — intensity-selector, inline-diff-bullet, accept-reject-controls, explanation-panel
- `src/app/api/compile/route.ts` — LaTeX compilation infrastructure (pdflatex)
- Apple_Cover_Letter_MLE/ — user's personal cover letter LaTeX template (main.tex, body.tex, info.tex)

### Established Patterns
- Claude API calls: Haiku for extraction, Sonnet for generation
- Structured output via output_config.format (JSON schema)
- Tailoring store (useTailoringStore) for session state
- API routes with requireAuth() + userId scoping
- Optimistic CRUD with revert on failure

### Integration Points
- `src/app/(app)/bank/page.tsx` — experience bank page, needs "Duplicates" tab/filter + dedup badge
- `src/components/app-sidebar.tsx` — needs dedup count badge on Experience Bank nav item
- `src/app/(app)/jd/page.tsx` — JD page, needs Deep Analysis toggle + Cover Letter button
- `src/components/jd/intensity-selector.tsx` — needs Deep Analysis toggle above it
- `src/lib/store/tailoring-store.ts` — needs deepAnalysisEnabled flag + persona results
- `src/app/api/tailor/route.ts` — needs to check deepAnalysis flag and run persona pipeline

</code_context>

<deferred>
## Deferred Ideas

- rawLatex sync overhaul — resume formatting, add/remove bullets/sections not working properly (separate concern, not this phase)
- Grounded quantification suggestions — instead of generic "add quantification", show a concrete rewrite of the actual bullet (could enhance the tailoring prompts later)
- Activity feed for dashboard — requires logging infrastructure

</deferred>

---

*Phase: 11-experience-bank-dedup-ai-enhancement*
*Context gathered: 2026-03-19*
