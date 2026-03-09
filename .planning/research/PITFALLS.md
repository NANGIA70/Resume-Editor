# Pitfalls Research

**Domain:** AI-powered resume tailoring web app (PDF parsing, LaTeX compilation, LLM content generation, experience bank, formatting fidelity)
**Researched:** 2026-03-09
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: PDF Text Extraction Produces Garbled or Misordered Content

**What goes wrong:**
PDF parsing libraries (pdf-parse, pdfjs-dist) return text in internal PDF draw order rather than visual reading order. Multi-column resume layouts produce interleaved text from different columns. Font-subset PDFs return garbled Unicode. Image-based PDFs (common from Canva exports or scanned documents) return empty strings. Contact information placed in headers or text boxes is silently dropped.

**Why it happens:**
PDFs are page-description formats, not document-structure formats. Text is stored as drawing commands ("place glyph X at coordinate Y") rather than as a logical document tree. There is no guaranteed reading order. Font subsets may not include Unicode mapping tables. Multi-column layouts have no semantic column markers -- the parser sees interleaved draw operations.

**How to avoid:**
- Never assume pdf-parse output preserves section structure. Treat raw text extraction as a "best effort" step that requires post-processing.
- Use spatial analysis (text node coordinates from pdfjs-dist `getTextContent()`) to reconstruct reading order rather than relying on the default text stream order.
- Detect image-based PDFs early by checking if extracted text length is near zero relative to page count, and fail gracefully with a user-facing message ("This PDF appears to be image-based. Please upload a text-based PDF or use the LaTeX editor.").
- Build a test corpus of 15-20 real resumes covering single-column, multi-column, Canva-exported, scanned, and LaTeX-generated PDFs. Run extraction against all of them as a regression suite.
- Consider using unpdf or pdf2json for coordinate-aware extraction instead of plain pdf-parse for structural reconstruction.

**Warning signs:**
- Bullet points from the "Skills" section appear interleaved with "Experience" bullets in test output.
- Contact info (email, phone, LinkedIn) is missing from parsed output.
- Special characters (em dashes, bullets, smart quotes) appear as replacement characters or question marks.
- Parsing works perfectly on your test PDF but fails on the first real user upload.

**Phase to address:**
Phase 1 (Core Infrastructure). PDF parsing reliability must be validated before any AI analysis can work correctly, since garbage-in guarantees garbage-out for all downstream features.

---

### Pitfall 2: LLM Generates Invalid LaTeX That Breaks Compilation

**What goes wrong:**
When Claude rewrites resume content and outputs LaTeX, it introduces syntax errors that prevent compilation: unescaped special characters (`&`, `%`, `$`, `#`, `_`), hallucinated LaTeX commands or package names that don't exist, mismatched braces, commands incompatible with the document's custom resume class, or references to packages not installed in the server's TeX Live distribution. Research from March 2025 ("LaTeX Compilation: Challenges in the Era of LLMs") confirms that package hallucination is a significant issue, with models inventing non-existent packages to fill reasoning gaps.

**Why it happens:**
LLMs are probabilistic text generators, not compilers. They produce plausible-looking LaTeX based on training data patterns but have no mechanism to verify syntactic validity. Resume templates often use custom document classes (`.cls` files) with non-standard commands, which the LLM has not seen enough examples of. Claude may also hallucinate package names or commands from one LaTeX class while generating code for a different one.

**How to avoid:**
- Never let the LLM generate raw LaTeX from scratch for the final output. Instead, use a template-slot architecture: the LaTeX template defines the structure, and the LLM only produces content strings that get inserted into predefined slots.
- Build a LaTeX validation layer that compiles the output and catches errors before returning to the user. If compilation fails, feed the error message back to Claude for self-correction (research shows a 29.2% increase in passing rate after two iterations of compiler-feedback correction).
- Escape all LLM-generated text before insertion into LaTeX: replace `&` with `\&`, `%` with `\%`, `_` with `\_`, `#` with `\#`, `$` with `\$`.
- Maintain a whitelist of LaTeX commands the LLM is allowed to use, and strip or reject anything outside that whitelist.
- Pin the exact TeX Live version in your Docker image and test all template compilations against it during CI.

**Warning signs:**
- Compilation succeeds for English-only content but fails when the LLM includes Unicode characters, URLs with underscores, or company names with ampersands (e.g., "AT&T").
- Compilation works in development but fails in the Docker container due to missing packages.
- The LLM suggests using a package like `\usepackage{resumeformat}` that doesn't exist.

**Phase to address:**
Phase 2 (LaTeX Compilation Pipeline). Must be solved before the AI rewriting feature can produce downloadable PDFs. The template-slot architecture should be designed from the start rather than retrofitted.

---

### Pitfall 3: AI Fabricates Experience, Skills, or Metrics the User Never Had

**What goes wrong:**
The LLM "improves" resume content by inventing specifics: fabricating percentage improvements ("increased revenue by 47%"), adding technologies the user never used, embellishing job titles, or generating bullet points that describe work the user never performed. At higher intensity levels (balanced restructure, complete restart), the risk multiplies because the model has more creative latitude. Research shows that even with prompt engineering, GPT-4-class models hallucinate in 23-53% of cases depending on domain and prompt quality.

**Why it happens:**
LLMs are trained to produce impressive, persuasive text. Resume content is a domain where "more impressive" training examples are overrepresented. The model has no access to ground truth about the user's actual experience and optimizes for plausibility and impact rather than truthfulness. When the experience bank is sparse, the model fills gaps with plausible fabrications.

**How to avoid:**
- Design the prompt architecture with explicit anti-hallucination constraints: "You may ONLY use information from the provided experience bank and existing resume. Do NOT invent metrics, technologies, or accomplishments. If you cannot find relevant content, leave the section unchanged and flag it for the user."
- Implement a diff-based review UI that highlights every change the AI made, with clear visual distinction between rephrased content vs. newly inserted content. Users must approve changes before they become final.
- For intensity levels 3-4 (balanced/complete restart), require that every bullet point maps back to a specific experience bank entry. Enforce this structurally by having the LLM return structured JSON with source attribution before rendering.
- Add a post-generation verification step: compare the output against the experience bank and flag any claims that cannot be traced to a source entry.
- Include a confidence signal in the prompt: instruct Claude to mark any content it is less than fully certain about with a `[VERIFY]` tag.

**Warning signs:**
- The AI output includes specific percentages or metrics that weren't in the original resume or experience bank.
- Skills listed in the tailored output don't appear anywhere in the user's experience bank.
- Users report that the AI "made up" accomplishments during testing.
- The output is suspiciously more impressive than the input across the board.

**Phase to address:**
Phase 3 (AI Integration). Anti-hallucination measures must be baked into the prompt architecture from the first AI integration, not added as an afterthought. The diff-based review UI is equally critical and should ship with the initial AI feature.

---

### Pitfall 4: Experience Bank Schema Is Too Rigid or Too Flat

**What goes wrong:**
The experience bank is modeled as a flat list of entries (jobs, skills, projects) without capturing the relationships between them -- which skills were used at which job, which projects belong to which role, how certifications relate to skill areas. This makes it impossible for the AI to intelligently select and recombine content for different job descriptions. Alternatively, the schema is over-normalized to the point where simple queries require multiple joins and the code complexity becomes unmanageable.

**Why it happens:**
Developers default to either a single "experiences" table with a type column (too flat) or a heavily normalized relational model with separate tables for jobs, projects, skills, certifications, bullet points, and a web of join tables (too complex for a v1). Neither extreme serves the AI well: the flat model lacks the relationship data the AI needs to make intelligent swaps, while the over-normalized model is painful to query and serialize for the LLM context window.

**How to avoid:**
- Model the experience bank as a document-oriented structure with deliberate denormalization for the AI context. Core entities: `Role` (job/position with company, dates, description), `BulletPoint` (individual accomplishment tied to a Role, with embedded skill tags), `Project` (can be tied to a Role or standalone), `Skill` (with proficiency level and linked Roles/Projects), `Education`, `Certification`.
- Each `BulletPoint` should carry inline skill tags (e.g., `["Python", "AWS", "data-pipeline"]`) so the AI can filter by skill match without joins.
- Store the full experience bank as a serializable JSON document that can be injected directly into the LLM prompt context. Design the schema with serialization in mind from day one.
- Include a `relevance_context` field on BulletPoints where the user can note what kind of roles this accomplishment is most relevant for (e.g., "backend engineering", "data science", "management").
- Version the experience bank so users can see what the AI pulled from and when entries were last updated.

**Warning signs:**
- You find yourself writing complex queries to answer "what skills did the user demonstrate at Company X?"
- The AI prompt includes the entire experience bank as a flat text dump with no structure, and the AI struggles to attribute content correctly.
- Adding a new entity type (e.g., "Volunteer Experience" or "Publications") requires a schema migration and code changes in multiple places.
- The experience bank context exceeds Claude's practical context window because of redundant denormalized data.

**Phase to address:**
Phase 1 (Core Infrastructure) for schema design. Phase 3 (AI Integration) for validating that the schema supports effective AI content selection. Getting the schema right early avoids a painful migration later.

---

### Pitfall 5: Server-Side LaTeX Compilation Is Slow, Fragile, and Expensive

**What goes wrong:**
A full TeX Live installation is 3-5 GB, making Docker images enormous, cold starts slow, and deployments painful. Minimal TeX Live installations save space but break on any resume template that uses a package outside the minimal set. Font cache rebuilds can cause individual compilations to hang for minutes. File ownership issues in Docker cause permission errors. LaTeX compilation of a multi-page document can take 10-30 seconds, which feels unacceptable in a web UI where users expect near-instant feedback.

**Why it happens:**
TeX Live is a 40-year-old ecosystem designed for desktop use, not cloud-native web services. Package dependency resolution is fragile (one missing package = compilation failure). The full distribution includes thousands of packages for every human language and academic discipline, but there's no easy way to install "just the packages resumes use." Docker amplifies these problems: large images mean slow CI/CD, slow horizontal scaling, and high storage costs.

**How to avoid:**
- Build a curated TeX Live installation that includes only the packages used by your supported resume templates, plus common dependencies (fontspec, geometry, hyperref, titlesec, enumitem, xcolor, fancyhdr, etc.). Document every package and why it's included. Test this installation against all supported templates in CI.
- Use `texliveonfly` during development to discover missing packages, then freeze the package list for production.
- Pre-warm font caches in the Docker image build step (run `fc-cache -fv` during image build, not at runtime).
- Implement compilation timeouts (15 seconds max) with clear error messages. If compilation exceeds the timeout, return the error rather than hanging.
- Cache compiled PDFs keyed on a hash of the LaTeX source. If the same source is recompiled (e.g., user re-downloads), serve the cached PDF.
- Run LaTeX compilation as an async job with a progress indicator in the UI rather than blocking the request.
- Pin TeX Live version (e.g., TeX Live 2025) in the Dockerfile and never auto-update in production.

**Warning signs:**
- Docker image build takes 10+ minutes due to TeX Live installation.
- Compilation works locally but fails in CI/CD or production with "Package X not found."
- Users report that PDF generation is "slow" or "hangs" -- often a font cache rebuild happening at runtime.
- Costs for container hosting are unexpectedly high due to image size.

**Phase to address:**
Phase 2 (LaTeX Compilation Pipeline). The Docker image and compilation pipeline should be built and optimized before any user-facing PDF generation feature ships.

---

### Pitfall 6: Formatting Fidelity Lost in the Parse-Modify-Render Round Trip

**What goes wrong:**
The user uploads a carefully formatted PDF resume. The system parses it, the AI modifies content, and the output PDF looks noticeably different: spacing is off, fonts don't match, section ordering changed, bullet alignment is wrong, or the resume spilled onto a second page. The user's trust is destroyed because the tool made their resume look worse, not better.

**Why it happens:**
PDF parsing strips formatting metadata (font names, sizes, weights, spacing, indentation are all lost in text extraction). When the modified content is rendered through a different LaTeX template, the output inevitably looks different from the input. Even small content changes (a longer bullet point, an extra line) can cascade into layout-breaking changes in LaTeX (page overflow, orphaned headers, column misalignment). The "round trip" -- PDF in, text extraction, AI modification, LaTeX render, PDF out -- is inherently lossy.

**How to avoid:**
- For users who upload PDFs (non-LaTeX path): be transparent that the output will use a standard professional template, not replicate their original formatting. Frame this as "professionally re-typeset" rather than "we changed your formatting."
- For the LaTeX path: preserve the user's original `.tex` source and make modifications in-place rather than regenerating from scratch. Use AST-level LaTeX manipulation (parse the LaTeX into a tree, modify content nodes, re-serialize) rather than string replacement, which is brittle.
- Implement a page-count guard: after AI modification, check if the output exceeds the original page count and warn the user or automatically request the AI to condense.
- Offer a side-by-side preview (original vs. modified) so users can see exactly what changed before committing.
- For the visual editor path, build WYSIWYG editing on top of a fixed set of well-tested LaTeX templates. The user picks a template, and all editing happens within that template's constraints.

**Warning signs:**
- Test users say "it looks different" or "it doesn't look like my resume anymore" even when the content changes are minor.
- The AI-modified resume is consistently longer than the original (LaTeX content expansion pushing to extra pages).
- Font rendering differs between your preview and the downloaded PDF.
- Users abandon the flow after seeing the output preview.

**Phase to address:**
Phase 2 (LaTeX Compilation Pipeline) for template design and rendering. Phase 4 (UX Polish) for the side-by-side preview and page-count guard. Formatting fidelity is the single most important factor in user trust.

---

### Pitfall 7: Prompt Engineering Treats All Intensity Levels the Same

**What goes wrong:**
The four intensity levels (keyword alignment, minor tweaks, balanced restructure, complete restart) all use the same prompt with a parameter like "intensity=3." The AI doesn't meaningfully differentiate between levels: "keyword alignment" still rewrites bullet points, "minor tweaks" restructures sections, and "complete restart" produces output that's only slightly more aggressive than "balanced." Users lose trust in the intensity control because it doesn't behave predictably.

**Why it happens:**
Developers underestimate how different the four levels are in terms of what the AI should and shouldn't touch. A single prompt with an intensity parameter is insufficient because each level requires fundamentally different instructions about scope (what to change), authority (what the AI is allowed to invent), and output format (inline annotations vs. full rewrite).

**How to avoid:**
- Design four distinct prompt templates, not one parametric prompt. Each template should explicitly define:
  - **Scope**: what sections and elements the AI may modify.
  - **Authority**: whether the AI may add new content from the experience bank, restructure sections, or only rephrase existing text.
  - **Constraints**: what must remain unchanged (e.g., at level 1, section order is frozen; at level 2, section order and bullet count are frozen).
  - **Output format**: level 1-2 should produce inline annotations on the original; level 3-4 should produce a full rewrite.
- Include concrete examples in each prompt showing the expected transformation at that level (few-shot prompting reduces hallucination and improves format adherence).
- A/B test each level with real resumes and real job descriptions. Have users rate whether the output matches their expectation of "keyword alignment" vs. "balanced restructure."

**Warning signs:**
- During testing, you can't tell the difference between level 2 and level 3 output.
- Users at level 1 are surprised by structural changes.
- Users at level 4 feel the output is "not different enough" from the original.
- The AI ignores intensity constraints and defaults to a moderate rewrite regardless of level.

**Phase to address:**
Phase 3 (AI Integration). Prompt architecture for all four levels should be designed, tested, and validated before shipping the AI feature. Treat each level as a separate product behavior, not a parameter.

---

### Pitfall 8: Claude API Cost Explosion from Unoptimized Context Windows

**What goes wrong:**
Each resume tailoring request sends the full experience bank, the full resume, the full job description, and a long system prompt to Claude. At Opus pricing ($15/$75 per million input/output tokens), costs balloon to $0.50-$2.00 per request. With even modest usage (50 tailoring operations/day among friends), monthly API costs hit $750-$3,000 -- unsustainable for a personal project.

**Why it happens:**
Developers build the happy path first: concatenate everything into the prompt, get great results, and don't think about cost until the bill arrives. The experience bank grows over time, and each new entry adds tokens to every request. Long job descriptions and detailed system prompts compound the problem.

**How to avoid:**
- Use Claude Sonnet (not Opus) as the default model for most operations. Sonnet costs $3/$15 per million tokens (5x cheaper) and is sufficient for keyword alignment and minor tweaks. Reserve Opus for complete restart level only.
- Pre-filter the experience bank before sending it to Claude. Use keyword matching or embedding similarity against the job description to select only the 10-15 most relevant experience entries, not the entire bank.
- Implement prompt caching for the system prompt and template instructions (Anthropic's prompt caching reduces costs for repeated prefixes).
- Set `max_tokens` explicitly on each API call to prevent runaway output costs.
- Track per-request token usage and cost in your database. Set up alerts for requests exceeding cost thresholds.
- Consider a two-pass architecture: Pass 1 (cheap, Haiku/Sonnet) analyzes the JD and selects relevant experience entries. Pass 2 (Sonnet/Opus) generates the actual rewrite with only the relevant context.

**Warning signs:**
- API cost in the first week of testing exceeds $50 with only a handful of test users.
- Average input token count per request exceeds 10,000 tokens.
- You're sending the same system prompt and experience bank on every request without caching.
- No token usage tracking exists -- you only find out about costs from the Anthropic dashboard.

**Phase to address:**
Phase 3 (AI Integration) for model selection and prompt optimization. Phase 5 (Production Hardening) for cost monitoring and alerting. Cost architecture should be designed during AI integration, not retrofitted.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Storing experience bank as a single JSON blob in one DB column | Fast to implement, no schema design needed | Cannot query individual entries, no referential integrity, experience bank growth causes read/write amplification | Never for production. OK for a 1-week prototype only. |
| Using string concatenation to build LaTeX output | Works for simple templates, no parser dependency | Breaks on special characters, impossible to validate, no structural guarantees | Only for templates with no user-generated content (i.e., never in this project). |
| Single Claude API call for analysis + rewriting combined | Fewer API calls, simpler code | Impossible to retry just the rewriting step if it fails, no intermediate validation, higher per-call cost | Acceptable for intensity level 1 (keyword alignment) where changes are minimal. |
| Hardcoding a single LaTeX resume template | Ship faster, avoid template management complexity | Users all get the same look, no customization, template bugs affect everyone | Acceptable for v1 MVP if the template is well-tested. Plan template abstraction for v2. |
| Skipping the compilation sandbox (running LaTeX as the app server's user) | Simpler deployment, no Docker-in-Docker complexity | LaTeX compilation can execute arbitrary code via `\write18`; a malicious .tex file could compromise the server | Never. Always sandbox LaTeX compilation in a restricted container or use `--no-shell-escape`. |
| No rate limiting on the AI tailoring endpoint | Faster development, no auth system needed | A single user (or bot) can generate hundreds of API calls, blowing through the Claude budget in minutes | Never, even for v1 with trusted users. Add basic rate limiting from day one. |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Claude API | Sending the entire experience bank in every request regardless of relevance | Pre-filter experience entries by JD relevance before sending. Use embedding similarity or keyword overlap as a cheap pre-filter. |
| Claude API | Not handling rate limits (429 responses) or API outages | Implement exponential backoff with jitter. Show users a "please wait" state rather than an error. Queue requests if concurrent users exceed rate limits. |
| Claude API | Using `output_config.format` (structured output) with overly complex schemas | Keep schemas flat. Deeply nested optional fields exponentially increase grammar compilation time. Mark only critical tools as `strict`. |
| TeX Live (Docker) | Installing texlive-full "to be safe" | Curate a minimal package list. texlive-full is 5+ GB and includes packages for Tibetan, Ethiopic, etc. that a resume app will never use. |
| TeX Live (Docker) | Not pinning the TeX Live version | Pin to a specific year (e.g., TeX Live 2025). Package updates can change behavior and break templates silently. |
| pdfjs-dist / pdf-parse | Assuming text extraction preserves document structure | Text extraction is flat. Use coordinate-based spatial analysis to reconstruct sections, or skip PDF parsing entirely for the LaTeX-native path. |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Synchronous LaTeX compilation in the request handler | PDF generation blocks the HTTP response for 10-30 seconds; server can handle only a few concurrent users | Run compilation as an async background job. Return a job ID immediately, poll or use WebSocket for completion. | 3-5 concurrent users (each compilation holds a thread/worker) |
| Loading full experience bank into every AI prompt | Prompt token counts grow linearly with experience bank size; API latency and cost increase | Pre-filter to top 10-15 relevant entries per JD. Use a two-pass architecture (cheap filter pass + expensive generation pass). | When experience bank exceeds ~50 entries (~15K tokens) |
| No PDF compilation caching | Same LaTeX source recompiled on every preview/download; wasted CPU and latency | Cache compiled PDFs by content hash. Invalidate only when source changes. | 10+ users previewing and downloading the same resume |
| Storing all uploaded PDFs in the app server's local filesystem | Works fine in development; breaks on server restart, multi-instance deployment, or disk space limits | Use object storage (S3, R2, GCS) from day one. Reference by key, not file path. | First deployment to a stateless hosting platform (Vercel, Railway, etc.) |
| No context window management for long conversations | Each successive AI request within a session sends more accumulated context; eventually hits token limits | Track token usage per request. Implement conversation compaction or stateless per-request prompting. | Users who iterate on their resume 5+ times in one session |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Running LaTeX compilation with shell escape enabled (`--shell-escape`) | LaTeX's `\write18` command allows arbitrary shell command execution. A crafted .tex file could exfiltrate data, install malware, or delete files. | Always compile with `--no-shell-escape` (the default in most TeX distributions). Run compilation in a sandboxed container with no network access and a read-only filesystem (except the output directory). |
| Storing user resumes and experience banks without encryption at rest | Resumes contain PII: full name, address, phone, email, employment history. A database breach exposes everything. | Encrypt PII fields at rest. Use per-user encryption keys if possible. Minimize PII retention -- delete uploaded PDFs after parsing. |
| Passing user-uploaded LaTeX source directly to the compiler without sanitization | Malicious LaTeX can read arbitrary files (`\input{/etc/passwd}`), write files, or cause denial-of-service via infinite loops. | Sandbox compilation. Restrict filesystem access. Set compilation timeouts. Disallow `\input` and `\include` commands that reference absolute paths. |
| Logging full prompts (which contain resume content) to application logs or error tracking services | Resume PII ends up in log aggregation services (Datadog, Sentry, etc.) accessible to anyone with log access. | Redact or exclude prompt content from logs. Log only metadata (token count, model, latency) not content. |
| No rate limiting on the Claude API endpoint | A single user or attacker can burn through the entire Claude API budget in minutes. | Implement per-user rate limiting (e.g., 10 tailoring operations per hour). Add a global budget cap that shuts off the API when monthly spend exceeds a threshold. |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Showing a loading spinner for 15-30 seconds during LaTeX compilation with no progress feedback | Users think the app is broken and refresh/abandon. Trust is lost. | Show a multi-step progress indicator: "Analyzing resume..." -> "Generating tailored content..." -> "Compiling PDF..." -> "Done!" Even if steps are approximate, perceived progress reduces abandonment. |
| AI changes are presented as a final result with no way to see what changed | Users don't trust the AI because they can't verify what it did. They worry about fabricated content. | Show a tracked-changes / diff view. Highlight additions in green, removals in red, rephrasing in yellow. Let users accept/reject individual changes. |
| The experience bank is a data entry form that feels like work, not a tool | Users abandon the experience bank because filling it out feels tedious and divorced from the resume editing flow. | Pre-populate the experience bank by parsing the user's first uploaded resume. Let users add entries naturally as they edit. Make the bank feel like a "saved inventory" not a "form to fill out." |
| No guidance on which intensity level to choose | Users pick the wrong level, get unexpected results, and blame the tool. | Provide a brief description with a concrete example for each level. Consider a recommendation: "For this job description, we suggest Level 2 (minor tweaks) because your resume already matches 70% of the keywords." |
| The LaTeX editor is presented to non-technical users | Non-technical users are intimidated by LaTeX syntax and abandon the app. | Default to the visual editor. Only show the LaTeX editor behind an explicit toggle ("Switch to LaTeX source"). Never surface LaTeX errors to visual-editor users. |
| PDF output looks different from the preview | Users feel deceived. "This isn't what I approved." | Render the preview using the same LaTeX compilation pipeline that generates the final PDF. Never use an HTML approximation of the LaTeX output for preview. |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **PDF parsing:** Often missing handling for multi-column layouts -- verify by testing with a two-column resume template (e.g., a Canva-exported PDF)
- [ ] **PDF parsing:** Often missing detection of image-based PDFs -- verify by uploading a scanned resume and checking for a graceful error message
- [ ] **LaTeX compilation:** Often missing timeout handling -- verify by feeding a document with an infinite loop (`\def\x{\x}\x`) and confirming it fails within 15 seconds
- [ ] **LaTeX compilation:** Often missing shell-escape lockdown -- verify with `\immediate\write18{echo pwned > /tmp/test}` and confirming it does NOT execute
- [ ] **AI content generation:** Often missing source attribution for experience bank references -- verify that every AI-generated bullet point can be traced to a specific experience bank entry (for levels 3-4)
- [ ] **AI content generation:** Often missing handling for empty or sparse experience banks -- verify behavior when a user has only 2-3 entries and requests a "complete restart"
- [ ] **Experience bank:** Often missing the ability to soft-delete or archive entries -- verify that removed entries don't show up in AI context but can be restored
- [ ] **Formatting fidelity:** Often missing page-count validation after AI modification -- verify that a one-page resume doesn't silently become two pages after tailoring
- [ ] **Cost controls:** Often missing per-user API budget tracking -- verify that a single user cannot generate more than N requests per hour
- [ ] **Error recovery:** Often missing graceful degradation when Claude API is down -- verify the app shows a useful message and doesn't crash

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| PDF parsing produces garbled output for a user's resume | LOW | Offer the user the LaTeX editor path as a fallback. Store the original PDF so the user can re-download it. Add the problem PDF to the test corpus for future fixes. |
| LLM generates LaTeX that won't compile | LOW | Feed the compilation error back to Claude for auto-correction (up to 2 retries). If auto-correction fails, show the user the last successfully compiled version and the AI suggestions as plain text annotations. |
| AI fabricates experience or metrics | MEDIUM | The diff-based review UI catches this if implemented. If a user reports fabricated content post-download, flag the prompt/response pair for review, adjust the anti-hallucination prompt, and notify the user. Reputational damage is the real cost. |
| Experience bank schema needs restructuring | HIGH | Requires a data migration. Mitigate by designing the schema thoughtfully in Phase 1 and versioning the schema from day one. If migration is needed, write a reversible migration script and test it against a copy of production data. |
| LaTeX compilation pipeline breaks in production | MEDIUM | Keep the previous Docker image tagged and deployable. Implement blue-green deployment so you can roll back. Have a "maintenance mode" page ready. |
| Claude API costs exceed budget | MEDIUM | Immediately switch all requests to Sonnet or Haiku. Implement per-request cost tracking retroactively. Add a global budget cap that pauses the AI feature when spend exceeds threshold. |
| Formatting fidelity complaints from users | LOW | Offer additional template options. For the PDF-upload path, be more explicit upfront that formatting will change. For the LaTeX path, ensure in-place editing preserves the user's original template. |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| PDF text extraction garbled/misordered | Phase 1: Core Infrastructure | Test corpus of 15-20 real resumes parses correctly with section boundaries detected |
| LLM generates invalid LaTeX | Phase 2: LaTeX Pipeline | Automated test: feed 10 AI-generated modifications through compilation; 100% must compile |
| AI fabricates experience/metrics | Phase 3: AI Integration | Manual review of 20 AI outputs at each intensity level; zero fabricated claims found |
| Experience bank schema too rigid/flat | Phase 1: Core Infrastructure | Schema supports adding a new entity type without migration; AI prompt serialization works correctly |
| LaTeX compilation slow/fragile | Phase 2: LaTeX Pipeline | Docker image under 1.5 GB; compilation under 15 seconds; all supported templates compile in CI |
| Formatting fidelity lost in round trip | Phase 2 + Phase 4: LaTeX Pipeline + UX Polish | Side-by-side preview available; page-count guard active; user testing confirms satisfaction |
| Intensity levels indistinguishable | Phase 3: AI Integration | Blind A/B test: 5 testers correctly identify intensity level from output alone in >80% of cases |
| Claude API cost explosion | Phase 3 + Phase 5: AI Integration + Production | Per-request cost tracking active; average cost per tailoring operation under $0.10 |

## Sources

- [What's Difficult Parsing Resumes - Part I: Converting PDFs into Readable Text](https://resumeparser.herizon.io/blog/whats-difficult-parsing-resumes-part-1)
- [What's So Hard about PDF Text Extraction?](https://www.compdf.com/blog/what-is-so-hard-about-pdf-text-extraction)
- [pdf.js Issue #17191: Reordering of PDF textcontent elements](https://github.com/mozilla/pdf.js/issues/17191)
- [pdf.js Issue #12772: PDF parse garbled](https://github.com/mozilla/pdf.js/issues/12772)
- [LaTeX Compilation: Challenges in the Era of LLMs (March 2025)](https://arxiv.org/html/2603.02873)
- [TeXpert: A Multi-Level Benchmark for Evaluating LaTeX Code Generation by LLMs](https://arxiv.org/html/2506.16990v1)
- [Library Hallucinations in LLMs (2025)](https://arxiv.org/pdf/2509.22202)
- [A Short Postmortem on Moving to Docker for LaTeX CI](https://ljvmiranda921.github.io/notebook/2018/04/23/postmortem-shift-to-docker/)
- [blang/latex-docker: Docker-based LaTeX compilation](https://github.com/blang/latex-docker)
- [AI and the Rise of Resume Fraud - NPAworldwide](https://npaworldwide.com/blog/2025/05/16/ai-and-the-rise-of-resume-fraud/)
- [Survey and Analysis of Hallucinations in Large Language Models (Frontiers, 2025)](https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2025.1622292/full)
- [Best Practices for Mitigating Hallucinations in LLMs - Microsoft](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/best-practices-for-mitigating-hallucinations-in-large-language-models-llms/4403129)
- [Claude API Prompting Best Practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- [Claude API Structured Outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Fixing LaTeX Errors - Overleaf Documentation](https://docs.overleaf.com/troubleshooting-and-support/fixing-latex-errors)
- [Common Issues with LaTeX Files - Aspose Documentation](https://docs.aspose.com/tex/net/troubleshoot-with-latex-files/)
- [Hallucinations in Code Are the Least Dangerous Form of LLM Mistakes - Simon Willison](https://simonwillison.net/2025/Mar/2/hallucinations-in-code/)
- [The State of AI Hallucinations in 2025 - Maxim AI](https://www.getmaxim.ai/articles/the-state-of-ai-hallucinations-in-2025-challenges-solutions-and-the-maxim-ai-advantage/)

---
*Pitfalls research for: AI-powered resume tailoring web app (ResumeForge)*
*Researched: 2026-03-09*
