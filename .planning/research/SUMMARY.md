# Project Research Summary

**Project:** ResumeForge
**Domain:** AI-powered resume tailoring web application
**Researched:** 2026-03-09
**Confidence:** HIGH

## Executive Summary

ResumeForge is an AI-powered resume tailoring application that combines Claude API intelligence with LaTeX-quality PDF output to help users optimize resumes for specific job descriptions. The competitive landscape (Jobscan, Teal, Kickresume, Huntr, Rezi, Enhancv) is crowded with tools that offer single-mode AI rewriting and WYSIWYG editors, but none combine a full experience bank with multi-level tailoring intensity, inline change annotations, and LaTeX-powered rendering. These three capabilities -- experience bank-driven content selection, four distinct intensity levels, and granular accept/reject per suggestion -- form the core differentiation.

The recommended approach is a Next.js 16 monolith (App Router, React 19, TypeScript 5.9) with a template-slot architecture where Claude generates structured content that slots into pre-built LaTeX templates. This avoids the critical pitfall of LLM-generated LaTeX syntax errors. The application uses SQLite via Drizzle ORM for the experience bank (local-first, zero-ops for v1), CodeMirror 6 for the raw LaTeX editor path, and Docker-hosted TeX Live for server-side PDF compilation. A dual-editor approach (visual editor for most users, raw LaTeX for power users) shares a single ResumeDocument model as the source of truth.

The primary risks are: (1) PDF parsing accuracy varies wildly across resume formats -- mitigate with a test corpus and graceful fallbacks; (2) AI hallucination of fabricated experience or metrics -- mitigate with anti-hallucination prompts, source attribution, and a diff-based review UI; (3) Claude API cost explosion from sending full experience banks on every request -- mitigate with model tiering (Sonnet for simple tasks, Opus reserved for complex restarts), context pre-filtering, and prompt caching; (4) LaTeX compilation latency and Docker image size -- mitigate with a curated TeX Live subset, persistent daemon containers, and compilation caching.

## Key Findings

### Recommended Stack

The stack centers on Next.js 16.1.x with React 19.2.x and TypeScript 5.9.x. Turbopack (now default and stable in Next.js 16) handles bundling. The Anthropic SDK (`@anthropic-ai/sdk`) provides direct Claude API access for backend analysis, while Vercel AI SDK 6.x handles streaming UI via `useChat` and `streamText()`. Tailwind CSS 4.x and shadcn/ui (CLI v4) provide the component layer. For state management, Zustand 5.x was chosen over Jotai for its simpler centralized-store model suited to a single-user app.

**Core technologies:**
- **Next.js 16 + React 19:** Full-stack framework with App Router, React Server Components, and Turbopack -- reduces client JS by 50-70% and keeps the editor responsive while offloading AI/PDF work to the server
- **@anthropic-ai/sdk + Vercel AI SDK 6:** Direct SDK for prompt engineering and structured outputs; AI SDK for streaming chat UI -- hybrid approach gives full control where needed and reduced boilerplate where possible
- **CodeMirror 6 + codemirror-lang-latex:** Browser-based LaTeX editor with syntax highlighting, autocompletion, and code folding -- the same foundation Overleaf uses
- **TeX Live 2025 via Docker:** Server-side LaTeX-to-PDF compilation with `pdflatex`, invoked via `child_process.exec` from Next.js API routes -- battle-tested approach used by every serious LaTeX service
- **SQLite + Drizzle ORM:** Local-first database with type-safe, code-first schema -- zero ops for v1, minimal migration path to PostgreSQL for multi-user
- **Zustand 5:** 3KB client state management for resume document state, editor mode, intensity level, and AI suggestion state
- **pdf-parse v2:** PDF text extraction (TypeScript rewrite with explicit Next.js support); unpdf as a fallback for edge cases

See [STACK.md](./STACK.md) for full technology table, version compatibility matrix, installation commands, and alternatives considered.

### Expected Features

The feature landscape was mapped across 14 competitor products. Ten features are table stakes, four are differentiators unique to ResumeForge, and eight are anti-features to deliberately avoid.

**Must have (table stakes):**
- Resume upload and PDF parsing -- every competitor supports this; foundational input
- Job description text input -- the universal tailoring workflow (paste-a-JD)
- AI-powered content rewriting via Claude -- now standard across all major tools; quality is the differentiator
- Match score with keyword highlighting -- popularized by Jobscan; users expect a numeric alignment score
- ATS compatibility checks -- 98% of companies use ATS; users are anxious about filtering
- Professional PDF output via LaTeX -- clean, ATS-parseable, consistently formatted
- 3-5 ATS-friendly resume templates -- minimum viable template selection at launch
- Visual editor (primary editing path) -- most users are non-technical

**Should have (differentiators):**
- Full experience bank with AI-driven content swapping -- no competitor does this; the AI knows everything about the user, not just what is on the current resume
- Four intensity levels (keyword / minor / balanced / restart) -- no competitor offers this range; the "restart from experience bank" level is unique
- Inline change annotations with per-suggestion accept/reject -- only Huntr offers this; most tools give no visibility into what changed
- LaTeX-powered dual-editor (visual + raw) -- no AI resume tool offers a built-in LaTeX editor

**Defer (v2+):**
- Cover letter generation -- natural extension but not core; defer to v1.x
- Raw LaTeX editor path -- add when power users request it
- User accounts, authentication, and billing -- defer until public launch
- Chatbot interface for iterative refinement -- structured controls are faster and more reliable
- LinkedIn import -- manual entry for v1 ensures higher data quality
- Multiple output variations side-by-side -- increases cost and decision paralysis

See [FEATURES.md](./FEATURES.md) for the full feature landscape, competitor matrix, dependency graph, prioritization matrix, and anti-feature analysis.

### Architecture Approach

The architecture is a Next.js monolith with four internal services (PDF Parser, Claude API, LaTeX Compiler, Database) accessed via API Route Handlers. A canonical `ResumeDocument` TypeScript model is the single source of truth -- all operations (parsing, editing, AI rewriting, LaTeX generation) read from and write to this model. The visual editor and raw LaTeX editor both operate on the same model and never communicate directly. LaTeX compilation runs in an isolated Docker container for security and reproducibility.

**Major components:**
1. **Resume Document Model** -- canonical TypeScript data structure (sections, entries, bullets, metadata) shared between client and server; the lingua franca between all components
2. **Claude API Service** -- prompt chain architecture with four distinct prompt templates per intensity level; structured outputs for reliable JSON; streaming for long generations
3. **LaTeX Compile Service** -- Docker container with TeX Live, invoked via `child_process.execFile`; template-slot architecture where AI-generated content slots into pre-built templates
4. **Experience Bank** -- SQLite database with document-oriented schema; entries carry inline skill tags for AI filtering; designed for direct serialization into LLM prompt context
5. **Diff/Annotation Engine** -- compares original vs. tailored `ResumeDocument` to produce inline annotations for the accept/reject UI
6. **PDF Parser** -- `pdf-parse` text extraction followed by AI-assisted structuring into the `ResumeDocument` model; results always presented for user review

See [ARCHITECTURE.md](./ARCHITECTURE.md) for system diagrams, project structure, data flow documentation, architectural patterns, scaling considerations, and anti-patterns.

### Critical Pitfalls

1. **PDF text extraction produces garbled or misordered content** -- PDFs store text as drawing commands with no guaranteed reading order; multi-column layouts interleave, font subsets garble, image-based PDFs return nothing. Avoid by treating extraction as best-effort, using coordinate-based spatial analysis, detecting image-based PDFs early, and building a regression test corpus of 15-20 real resumes.

2. **LLM generates invalid LaTeX that breaks compilation** -- Claude produces plausible-looking but syntactically invalid LaTeX (unescaped special characters, hallucinated packages, mismatched braces). Avoid by using a template-slot architecture where the LLM only generates content strings (never raw LaTeX structure), escaping all LLM output before insertion, and implementing a compile-then-correct feedback loop (29.2% passing rate increase after two correction iterations).

3. **AI fabricates experience, skills, or metrics the user never had** -- LLMs optimize for impressive, persuasive text and will invent percentages, technologies, and accomplishments. Avoid with explicit anti-hallucination prompt constraints, structured JSON output with source attribution to experience bank entries, diff-based review UI, and `[VERIFY]` tags on uncertain content.

4. **Claude API cost explosion from unoptimized context windows** -- sending the full experience bank on every request at Opus pricing can cost $0.50-$2.00 per request. Avoid by using Sonnet for most operations (5x cheaper), pre-filtering experience entries by JD relevance, implementing prompt caching, and setting explicit `max_tokens` limits.

5. **Formatting fidelity lost in the parse-modify-render round trip** -- the user's carefully formatted PDF will look different after round-tripping through text extraction, AI modification, and LaTeX re-rendering. Avoid by being transparent about re-typesetting, implementing page-count guards, offering side-by-side preview, and preserving original LaTeX source for in-place editing when possible.

See [PITFALLS.md](./PITFALLS.md) for all eight pitfalls with detailed prevention strategies, warning signs, recovery strategies, and phase-to-pitfall mapping.

## Implications for Roadmap

Based on research, the suggested phase structure follows component dependencies and delivers working functionality at each stage.

### Phase 1: Foundation (Resume Document Model + LaTeX Pipeline)
**Rationale:** The `ResumeDocument` model is the foundational data structure that every other component depends on. The LaTeX generation and compilation pipeline must work before any user-facing PDF output is possible. Research confirms that getting the model and template-slot architecture right early avoids the anti-pattern of LaTeX string manipulation and prevents costly schema migrations later.
**Delivers:** User can manually fill in a resume via a form, generate LaTeX from the model, compile to PDF, and download it. Validates the core model-to-PDF pipeline end-to-end.
**Addresses:** LaTeX PDF generation (P1), ATS-friendly templates (P1), experience bank schema design
**Avoids:** Pitfall 4 (rigid experience bank schema), Pitfall 2 (invalid LaTeX from LLM -- template-slot architecture designed from start), Pitfall 5 (LaTeX compilation fragility -- Docker image optimized early)

### Phase 2: Dual Editor Experience
**Rationale:** Both editing paths (visual and raw LaTeX) must be built on top of the Phase 1 model and compiler. The visual editor is the primary path for most users and is a P1 feature. The raw LaTeX editor can follow. Research shows that non-technical users are intimidated by LaTeX, so the visual editor must be the default.
**Delivers:** Two-path editing experience with live PDF preview. Users can switch between visual forms and raw LaTeX, with both reading/writing the same `ResumeDocument` model.
**Uses:** CodeMirror 6 + codemirror-lang-latex, shadcn/ui components, Zustand for editor state
**Implements:** Visual Editor component, LaTeX Editor component, Preview Pane, editor tab switching

### Phase 3: PDF Ingestion and Experience Bank
**Rationale:** PDF upload is the user's entry point (P1 table-stakes feature). The experience bank is the core differentiator and must be populated before AI tailoring can work at intensity levels 3-4. Research shows these are tightly coupled: parsed resume content seeds the experience bank.
**Delivers:** Users can upload a PDF resume, see it parsed into the editor, and build/manage their experience bank. Parsed resume entries auto-populate the bank.
**Addresses:** Resume upload and parsing (P1), Experience bank (P1)
**Avoids:** Pitfall 1 (garbled PDF extraction -- test corpus validation), Pitfall 4 (schema designed in Phase 1, validated here with real data)

### Phase 4: AI Tailoring (Core Value Proposition)
**Rationale:** This is the heart of the product but depends on all prior phases: the document model (Phase 1), editors (Phase 2), PDF parsing and experience bank (Phase 3). Research confirms that each intensity level requires its own prompt template, not a parameterized single prompt. The diff/annotation engine must ship with the initial AI feature to build user trust.
**Delivers:** Complete AI-powered tailoring flow: JD analysis, four intensity levels, inline change annotations with accept/reject, experience bank content swap suggestions, match score with keyword highlighting.
**Uses:** @anthropic-ai/sdk for structured outputs, Vercel AI SDK for streaming, Zod for schema validation
**Implements:** Claude API Service, JD Analyzer, Tailoring Pipeline (4 prompt chains), Diff/Annotation Engine, Swap Suggestions UI, Match Score
**Avoids:** Pitfall 3 (AI hallucination -- anti-hallucination prompts + source attribution from day one), Pitfall 7 (indistinguishable intensity levels -- separate prompt templates), Pitfall 8 (cost explosion -- model tiering + context pre-filtering)

### Phase 5: Polish and Production Hardening
**Rationale:** Research shows that prompt quality, compilation latency, and cost optimization all require iteration based on real usage data. Template expansion, real-time ATS scoring, and explanation annotations are P2 features that enhance the core experience.
**Delivers:** Production-quality experience with optimized prompts, additional templates, real-time ATS score updates, AI explanation annotations, resume version management.
**Addresses:** P2 features (raw LaTeX editor polish, section-by-section feedback, additional templates, version management)

### Phase 6: Scale Preparation (v2+)
**Rationale:** Authentication, billing, and multi-user features are explicitly deferred per PROJECT.md until product-market fit is established.
**Delivers:** User accounts, PostgreSQL migration, payment/billing, cover letter generation.

### Phase Ordering Rationale

- **Model-first:** The `ResumeDocument` model is the dependency root -- PDF parsing, AI rewriting, LaTeX generation, and both editors all depend on it. Building it first (Phase 1) establishes the contract that all subsequent phases build against.
- **Pipeline before intelligence:** The LaTeX compilation pipeline (Phase 1-2) must work before AI features (Phase 4) can produce downloadable output. Users need to see a PDF to trust the tool.
- **Data before reasoning:** The experience bank (Phase 3) must be populated before the AI can do intelligent content selection (Phase 4, intensity levels 3-4). Research confirms that "balanced" and "restart" levels are meaningless without the bank.
- **Pitfall mitigation built in, not bolted on:** The template-slot architecture (Pitfall 2 prevention) is designed in Phase 1, not retrofitted. Anti-hallucination prompts (Pitfall 3 prevention) ship with the first AI feature in Phase 4. Cost controls (Pitfall 8 prevention) are implemented during Phase 4, not after the first bill.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1:** LaTeX template design -- need to research ATS-friendly LaTeX resume classes and test compilation with the curated TeX Live subset. The `ResumeDocument` model-to-LaTeX serializer is non-trivial.
- **Phase 3:** PDF parsing accuracy -- need hands-on testing with diverse resume formats. The spatial analysis approach (coordinate-based reading order) is more complex than plain text extraction.
- **Phase 4:** Prompt engineering for four intensity levels -- each level is a separate product behavior requiring iterative testing with real resumes and JDs. Anti-hallucination effectiveness needs empirical validation.
- **Phase 4:** Claude API cost modeling -- need to measure actual token usage per intensity level and validate that the Sonnet/Opus tiering keeps costs under budget.

Phases with standard patterns (lower research overhead):
- **Phase 2:** Editor implementation -- CodeMirror 6 and shadcn/ui are well-documented with extensive examples. The visual editor is standard React form-binding.
- **Phase 5:** Polish and optimization -- standard performance tuning, UX iteration, and template expansion. No novel technical challenges.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified against npm and official release blogs. Compatibility matrix confirmed. Next.js 16, React 19, Tailwind 4, and AI SDK 6 are all stable releases. |
| Features | HIGH | 14 competitor products analyzed with current pricing and feature sets. Feature landscape is well-mapped. Differentiators validated against competitive gaps. |
| Architecture | HIGH | Architecture follows established patterns (document model, template-slot, Docker isolation). Build order respects verified component dependencies. Overleaf's open-source CLSI validates the LaTeX compilation approach. |
| Pitfalls | HIGH | Pitfalls grounded in academic research (LLM hallucination rates, LaTeX compilation challenges paper), documented community issues (pdf.js GitHub issues), and domain expertise (resume parsing difficulty, ATS compatibility). Recovery strategies included for each. |

**Overall confidence:** HIGH

### Gaps to Address

- **PDF parsing accuracy across diverse formats:** Theoretical analysis is strong, but empirical testing with a real resume corpus is needed during Phase 3 implementation. Build the test corpus early.
- **Prompt engineering for intensity level differentiation:** Research confirms the need for separate prompt chains, but the actual prompt content requires iterative development and A/B testing with real resumes during Phase 4.
- **LaTeX template ATS compatibility:** Need to test generated PDFs against actual ATS systems (or ATS simulation tools) to validate that LaTeX output is genuinely parseable. Theoretical confidence is high (LaTeX produces text-selectable PDFs), but empirical validation is needed.
- **Claude API cost at scale:** Cost modeling is based on token count estimates. Actual per-request costs need measurement during Phase 4 to validate that the Sonnet-first strategy keeps average cost under $0.10 per tailoring operation.
- **Visual editor <-> LaTeX round-trip fidelity:** The model-to-LaTeX direction is straightforward, but LaTeX-to-model parsing (for the raw editor path) is constrained to supported templates only. The boundary of what custom LaTeX the system can ingest needs definition during Phase 2.

## Sources

### Primary (HIGH confidence)
- [Next.js 16 / 16.1 Release Blog](https://nextjs.org/blog/next-16-1) -- framework version, Turbopack stability, App Router features
- [npm package registry](https://www.npmjs.com/) -- version verification for @anthropic-ai/sdk, ai (Vercel AI SDK), pdf-parse, zustand, codemirror, drizzle-orm
- [Vercel AI SDK 6 Blog](https://vercel.com/blog/ai-sdk-6) -- streaming architecture, agent abstraction, provider model
- [Claude API Documentation](https://platform.claude.com/docs/) -- structured outputs, prompt engineering best practices, prompt caching
- [Tailwind CSS v4 Release](https://tailwindcss.com/blog/tailwindcss-v4) -- CSS-first configuration, performance characteristics

### Secondary (MEDIUM confidence)
- [LaTeX Compilation Challenges in the Era of LLMs (arXiv, March 2025)](https://arxiv.org/html/2603.02873) -- LLM LaTeX compilation failure rates, package hallucination data
- [Hallucination survey literature (Frontiers, 2025)](https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2025.1622292/full) -- 23-53% hallucination rates across domains
- Competitor product analysis (Jobscan, Teal, Kickresume, Huntr, Rezi, Enhancv, 8 others) -- feature sets, pricing, UX patterns verified via product websites and review articles
- [Overleaf CLSI (GitHub)](https://github.com/overleaf/clsi) -- LaTeX compilation web API architecture reference

### Tertiary (LOW confidence)
- Resume parsing difficulty blogs -- anecdotal but consistent with pdf.js GitHub issues and domain knowledge
- ATS compatibility claims (Jobscan's "98% of companies use ATS") -- marketing claims, directionally accurate but exact percentages unverifiable

---
*Research completed: 2026-03-09*
*Ready for roadmap: yes*
