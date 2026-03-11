# Phase 4: AI Tailoring - Context

**Gathered:** 2026-03-11
**Status:** Ready for planning

<domain>
## Phase Boundary

AI-powered resume tailoring: JD input, keyword extraction, match scoring, 4 intensity levels (keyword/minor/balanced/restart), content swap suggestions from experience bank, and inline change annotations with accept/reject. Does NOT include the analysis/feedback layer (Phase 5) or chatbot refinement (v2).

</domain>

<decisions>
## Implementation Decisions

### JD Input Flow
- Separate step/screen: user pastes JD on its own page before entering the editor with tailoring controls
- Auto-extract keywords from JD, show them as editable tags the user can review before tailoring begins
- JDs are saveable with labels so users can re-tailor for the same job later (store in SQLite alongside experience bank)

### Match Score Display
- Percentage badge in the toolbar ("73% match") that updates as user accepts/rejects suggestions
- Expandable detailed breakdown on click: hard skills, soft skills, keywords, structure categories
- Score updates in real-time with PDF preview

### Tailoring Output UX
- Inline diff highlights in the editor: red (removed) / green (added) styling directly on the resume content
- Accept/reject controls per bullet point (not per word, not per section — per bullet is the granularity)
- For LaTeX-first users: visual diff by default, toggle to see a LaTeX code diff view for power users
- PDF preview updates live as user accepts/rejects suggestions (using existing 800ms debounce)
- "Re-tailor" button + suggestion to try a different intensity level when user rejects all suggestions

### Intensity Level Behavior
- **Keyword alignment**: Lightly rephrase existing bullets to naturally include JD keywords. Do NOT add or remove content. Smallest change footprint.
- **Minor**: Rewrite bullet points for better targeting while keeping the same structure, entries, and sections.
- **Balanced**: Restructure sections, rewrite language, AND suggest content swaps from experience bank. Moderate change.
- **Complete restart**: Guided rebuild — uses experience bank to select the best content for this JD, but keeps the user's current resume structure as a skeleton. Does NOT ignore the current resume entirely.
- Visual guide showing what each level does when selecting (before user commits)
- Each level has its own Claude prompt template (not parameterized — truly separate prompts)

### Experience Bank Swaps
- Swaps are always suggestions that require explicit user approval — never auto-swap, even at restart level
- Swap reason shown on hover/expand (e.g., "This project mentions distributed systems which the JD requires")
- AI pre-filters the experience bank to relevant entries before sending to Claude (semantic/keyword filtering — research should investigate embeddings/RAG approach)
- Swaps only suggested at balanced and restart levels

### Semantic Search / RAG (Research Investigation)
- Investigate using embeddings on experience bank entries for semantic search
- Could embed JD + bank entries and retrieve most relevant before sending to Claude
- This affects how the AI picks content from the bank — pre-filtering vs sending everything
- Research should determine if a vector DB (e.g., sqlite-vss) or simple embedding similarity is sufficient for v1

### Claude's Discretion
- Review step before applying suggestions (show in editor as pending vs separate review screen) — Claude picks the smoothest UX
- Intensity level switching behavior (keep accepted changes or fresh start) — Claude picks the safest approach
- Swap suggestion presentation format (inline cards vs sidebar panel) — Claude designs
- Bank scope filtering strategy (entire bank vs pre-filtered) — Claude decides based on research findings
- Cost optimization strategy (model tiers, caching, batching) — Claude handles
- Error handling and fallback behavior — Claude handles

</decisions>

<specifics>
## Specific Ideas

- User explicitly wants the keyword extraction to be visible and editable — not a black box
- The "guided rebuild" for restart level was a specific choice: don't throw away the resume structure, use it as scaffolding
- Match score breakdown by category matters — not just a single number
- Swap reasons tied to specific JD requirements (not generic "this is relevant")
- JD saving is important — users apply to multiple jobs and want to come back to a JD

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/ai/client.ts`: Singleton Anthropic client with direct API URL override — reuse for all tailoring calls
- `src/lib/ai/prompts/resume-parse.ts`: Prompt template pattern — follow same structure for tailoring prompts
- `src/lib/ai/enrichment.ts`: Parse result enrichment pattern — similar pattern for tailoring result processing
- `src/hooks/use-debounced-compile.ts`: Debounced API calls with AbortController — reuse pattern for tailoring API
- `src/lib/db/bank-repository.ts`: Experience bank CRUD + bulkCreate — use findAll/findByCategory for swap pre-filtering
- `src/lib/store/resume-store.ts`: Zustand store with persist + temporal (undo/redo) — extend with tailoring state
- `src/components/upload/parse-review-banner.tsx`: Review mode pattern (accept/discard) — similar pattern for tailoring suggestions

### Established Patterns
- API routes at `src/app/api/` with Zod validation
- Claude Sonnet for cost-efficient AI calls
- JSON response parsing with markdown code block extraction
- Error handling with `[tag]` prefixed console logging

### Integration Points
- New `/api/tailor` endpoint alongside existing `/api/compile` and `/api/parse`
- New `/api/jd` endpoint for saving/loading job descriptions
- Tailoring state in Zustand store (pending suggestions, accepted changes, current JD)
- Editor UI needs suggestion overlay components (inline diffs, accept/reject buttons)
- Preview panel already handles live PDF updates — just needs to reflect accepted changes

</code_context>

<deferred>
## Deferred Ideas

- Resume library (multiple resumes, not just one active) — future phase
- JD projects (per-application workspace with base resume + tailored version) — future phase
- Word/DOCX file upload — future phase
- Chatbot interface for iterative refinement — v2
- Multiple output variations side-by-side — v2

</deferred>

---

*Phase: 04-ai-tailoring*
*Context gathered: 2026-03-11*
