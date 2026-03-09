# Architecture Research

**Domain:** AI-powered resume tailoring web application (PDF ingestion, LaTeX editing, AI content generation, experience bank, PDF output)
**Researched:** 2026-03-09
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Client (Browser)                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │ Resume Upload│  │ Visual Editor│  │ LaTeX Editor │  │ JD Input   │  │
│  │ (PDF Drop)   │  │ (WYSIWYG)   │  │ (CodeMirror) │  │ (Paste)    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
│         │                 │                 │                │          │
│  ┌──────┴─────────────────┴─────────────────┴────────────────┴───────┐  │
│  │                    React State / Context                          │  │
│  │    (resume document model, experience bank, JD, editor state)     │  │
│  └──────────────────────────┬────────────────────────────────────────┘  │
└─────────────────────────────┼───────────────────────────────────────────┘
                              │ HTTP / fetch
┌─────────────────────────────┼───────────────────────────────────────────┐
│                    Next.js API Routes (Server)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │ /api/parse   │  │ /api/tailor  │  │ /api/compile │  │ /api/bank  │  │
│  │ (PDF ingest) │  │ (AI rewrite) │  │ (LaTeX→PDF)  │  │ (CRUD)     │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
│         │                 │                 │                │          │
│  ┌──────┴───────┐  ┌──────┴───────┐  ┌──────┴───────┐  ┌────┴───────┐  │
│  │ PDF Parser   │  │ Claude API   │  │ LaTeX        │  │ Database   │  │
│  │ Service      │  │ Service      │  │ Compile Svc  │  │ Service    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └────────────┘  │
├─────────────────────────────────────────────────────────────────────────┤
│                        External Services                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────────┐  │
│  │ pdf-parse /  │  │ Anthropic    │  │ Docker TeX Live Container    │  │
│  │ pdfjs-dist   │  │ Claude API   │  │ (pdflatex / xelatex)        │  │
│  └──────────────┘  └──────────────┘  └──────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────────────┤
│                         Data Store                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │
│  │ Experience   │  │ Resume       │  │ LaTeX        │                  │
│  │ Bank (DB)    │  │ Documents    │  │ Templates    │                  │
│  └──────────────┘  └──────────────┘  └──────────────┘                  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **PDF Parser Service** | Extract text, structure, and metadata from uploaded PDF resumes | `pdf-parse` or `pdfjs-dist` for text extraction; AI-assisted structuring into sections |
| **LaTeX Editor (Raw)** | Code editing for LaTeX-savvy users with syntax highlighting and preview | CodeMirror 6 with LaTeX language mode, client-side only (dynamic import) |
| **Visual Editor** | WYSIWYG-style editing for non-technical users, backed by LaTeX | Custom React component that maps form fields/rich text to LaTeX template slots |
| **Claude API Service** | Resume analysis, content rewriting, experience bank recommendations | Anthropic Claude API with structured outputs, prompt chains for each intensity level |
| **LaTeX Compile Service** | Convert .tex source to PDF | Docker container running TeX Live with pdflatex/xelatex, invoked via child process or REST |
| **Experience Bank** | Store and retrieve full professional inventory (jobs, projects, skills, education, certs) | Database (SQLite for v1, PostgreSQL for scale) with structured schema |
| **JD Analyzer** | Parse and extract requirements, keywords, and priorities from job descriptions | Claude API call that returns structured analysis of the JD |
| **Resume Document Model** | Canonical internal representation of a resume (sections, entries, bullets) | TypeScript interfaces shared between client and server |

## Recommended Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (app)/                    # Main application routes (route group)
│   │   ├── page.tsx              # Landing / upload page
│   │   ├── editor/
│   │   │   └── page.tsx          # Editor page (visual + LaTeX tabs)
│   │   ├── bank/
│   │   │   └── page.tsx          # Experience bank management
│   │   └── layout.tsx            # App shell layout
│   ├── api/                      # API Route Handlers
│   │   ├── parse/
│   │   │   └── route.ts          # PDF upload and parsing
│   │   ├── tailor/
│   │   │   └── route.ts          # AI tailoring endpoint
│   │   ├── compile/
│   │   │   └── route.ts          # LaTeX compilation endpoint
│   │   └── bank/
│   │       ├── route.ts          # Experience bank CRUD
│   │       └── [id]/
│   │           └── route.ts      # Single experience entry
│   └── layout.tsx                # Root layout
├── components/                   # React components
│   ├── editor/                   # Editor-related components
│   │   ├── LatexEditor.tsx       # CodeMirror wrapper (raw LaTeX)
│   │   ├── VisualEditor.tsx      # WYSIWYG form-based editor
│   │   ├── PreviewPane.tsx       # Live PDF preview
│   │   ├── DiffAnnotations.tsx   # Inline change annotations
│   │   └── IntensitySelector.tsx # Four-level intensity picker
│   ├── upload/                   # Upload flow components
│   │   ├── PdfDropzone.tsx       # Drag-and-drop PDF upload
│   │   └── JdInput.tsx           # Job description paste area
│   ├── bank/                     # Experience bank components
│   │   ├── ExperienceList.tsx    # Browse/search experiences
│   │   ├── ExperienceForm.tsx    # Add/edit experience entry
│   │   └── SwapSuggestions.tsx   # AI-suggested content swaps
│   └── ui/                       # Shared UI primitives
├── lib/                          # Server-side business logic
│   ├── pdf/                      # PDF parsing logic
│   │   ├── parser.ts             # PDF text extraction
│   │   └── structurer.ts         # AI-assisted section identification
│   ├── ai/                       # Claude API integration
│   │   ├── client.ts             # Anthropic SDK wrapper
│   │   ├── prompts/              # Prompt templates per intensity level
│   │   │   ├── keyword.ts        # Level 1: keyword alignment
│   │   │   ├── minor.ts          # Level 2: minor tweaks
│   │   │   ├── balanced.ts       # Level 3: balanced restructure
│   │   │   └── restart.ts        # Level 4: complete restart
│   │   ├── jd-analyzer.ts        # Job description analysis
│   │   ├── tailoring.ts          # Orchestrates the tailoring pipeline
│   │   └── schemas.ts            # Structured output JSON schemas
│   ├── latex/                    # LaTeX generation and compilation
│   │   ├── compiler.ts           # Interface to Docker TeX Live container
│   │   ├── templates/            # Base LaTeX resume templates
│   │   └── generator.ts          # Document model -> LaTeX source
│   ├── bank/                     # Experience bank data access
│   │   ├── repository.ts         # Database queries
│   │   └── types.ts              # Experience entry types
│   └── resume/                   # Resume document model
│       ├── model.ts              # TypeScript interfaces for resume structure
│       ├── serializer.ts         # Model <-> LaTeX round-trip
│       └── differ.ts             # Diff original vs tailored for annotations
├── types/                        # Shared TypeScript types
│   └── index.ts
└── config/                       # App configuration
    └── index.ts
```

### Structure Rationale

- **`app/`:** Next.js App Router conventions. Route groups `(app)` keep the URL structure clean. API routes co-located under `app/api/` keep server endpoints discoverable.
- **`components/`:** Organized by feature domain (editor, upload, bank) rather than by component type. Each feature folder contains everything needed for that area of the UI.
- **`lib/`:** Server-side only business logic, organized by domain. This is the core of the application -- PDF parsing, AI integration, LaTeX compilation, and data access all live here. Never imported by client components directly.
- **`types/`:** Shared TypeScript interfaces used by both client and server, especially the resume document model.

## Architectural Patterns

### Pattern 1: Document Model as Single Source of Truth

**What:** A canonical TypeScript data model represents a resume as structured data (sections, entries, bullets, metadata). All operations -- parsing, editing, AI rewriting, LaTeX generation -- read from and write to this model. The model is the lingua franca between every component.

**When to use:** Always. This is the foundational pattern. Without it, the system devolves into ad-hoc string manipulation between incompatible formats.

**Trade-offs:**
- Pro: Clean separation of concerns; each component only needs to know the model, not the formats of other components
- Pro: Enables visual editor and LaTeX editor to work on the same underlying data
- Pro: Makes diffing (original vs tailored) straightforward
- Con: Round-tripping between LaTeX source and the model is non-trivial; custom LaTeX beyond the model's expressiveness may be lossy

**Example:**
```typescript
// lib/resume/model.ts
interface ResumeDocument {
  metadata: ResumeMetadata;
  sections: ResumeSection[];
}

interface ResumeMetadata {
  name: string;
  email: string;
  phone?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  location?: string;
}

interface ResumeSection {
  id: string;
  type: 'experience' | 'education' | 'skills' | 'projects' | 'certifications' | 'custom';
  title: string;
  entries: ResumeEntry[];
  order: number;
}

interface ResumeEntry {
  id: string;
  title: string;          // Job title, degree, project name
  organization: string;   // Company, university
  location?: string;
  startDate?: string;
  endDate?: string;       // null = "Present"
  bullets: string[];      // Achievement/description bullets
  tags: string[];         // Skills/keywords for matching
  bankEntryId?: string;   // Link back to experience bank source
}
```

### Pattern 2: Prompt Chain per Intensity Level

**What:** Each of the four intensity levels (keyword alignment, minor tweaks, balanced restructure, complete restart) has its own prompt template and may require a different number of Claude API calls. Lower intensities work on individual sections; higher intensities may require multi-step reasoning over the entire experience bank.

**When to use:** For the AI tailoring pipeline. Each intensity level is a distinct workflow, not just a parameter tweak on the same prompt.

**Trade-offs:**
- Pro: Each level can be tuned independently for quality
- Pro: Lower levels are faster and cheaper (fewer tokens, fewer calls)
- Pro: Higher levels can use structured outputs to get reliable JSON back from Claude
- Con: Four separate prompt chains to maintain and iterate on
- Con: Prompt engineering is iterative and time-consuming

**Example:**
```typescript
// lib/ai/tailoring.ts
async function tailorResume(
  resume: ResumeDocument,
  jdAnalysis: JDAnalysis,
  experienceBank: ExperienceEntry[],
  intensity: 'keyword' | 'minor' | 'balanced' | 'restart'
): Promise<TailoringResult> {
  switch (intensity) {
    case 'keyword':
      // Single call: inject keywords into existing bullets
      return await keywordAlignment(resume, jdAnalysis);

    case 'minor':
      // Per-section calls: reword bullets for relevance
      return await minorTweaks(resume, jdAnalysis);

    case 'balanced':
      // Multi-step: analyze sections, suggest swaps from bank,
      // rewrite with new content
      return await balancedRestructure(resume, jdAnalysis, experienceBank);

    case 'restart':
      // Full rebuild: select best content from bank,
      // structure from scratch, generate all copy
      return await completeRestart(jdAnalysis, experienceBank);
  }
}
```

### Pattern 3: LaTeX Compilation as Isolated Service

**What:** LaTeX compilation runs in a Docker container with a full TeX Live installation. The Next.js server writes .tex source to a temporary directory, invokes the container (or a persistent service), and retrieves the compiled PDF. The compilation is completely isolated from the application server.

**When to use:** Always for PDF generation. LaTeX compilation requires a multi-gigabyte TeX distribution that should not be installed directly on the application server.

**Trade-offs:**
- Pro: Clean isolation; TeX Live updates do not affect the app
- Pro: Security: user-provided LaTeX cannot escape the container
- Pro: Reproducible builds across environments
- Con: Docker dependency in development and production
- Con: Cold-start latency if the container is not kept warm (mitigate with a persistent daemon container)
- Con: TeX Live Docker images are large (2-4 GB)

**Example:**
```typescript
// lib/latex/compiler.ts
import { execFile } from 'child_process';
import { writeFile, readFile, mkdtemp } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

async function compileLatex(texSource: string): Promise<Buffer> {
  const workDir = await mkdtemp(join(tmpdir(), 'resume-'));
  const texPath = join(workDir, 'resume.tex');
  await writeFile(texPath, texSource);

  return new Promise((resolve, reject) => {
    execFile('docker', [
      'run', '--rm',
      '-v', `${workDir}:/data`,
      '-w', '/data',
      'texlive-resume:latest',   // Custom slim image with needed packages
      'pdflatex',
      '-interaction=nonstopmode',
      'resume.tex'
    ], async (error) => {
      if (error) return reject(error);
      const pdf = await readFile(join(workDir, 'resume.pdf'));
      resolve(pdf);
    });
  });
}
```

## Data Flow

### Core Tailoring Flow (Primary User Journey)

```
User uploads PDF resume
    |
    v
[PDF Parser] -- pdf-parse extracts text --> [AI Structurer] -- Claude API
    |                                              |
    |                                              v
    |                                    ResumeDocument model
    |                                         (parsed)
    v
User pastes Job Description
    |
    v
[JD Analyzer] -- Claude API --> JDAnalysis
    |                           { keywords, requirements,
    |                             priorities, culture_signals }
    v
User selects intensity level (1-4)
    |
    v
[Tailoring Pipeline]
    |-- reads: ResumeDocument (current)
    |-- reads: JDAnalysis
    |-- reads: ExperienceBank (for levels 3-4)
    |-- calls: Claude API (structured outputs)
    |
    v
TailoringResult
    { tailoredResume: ResumeDocument,
      annotations: ChangeAnnotation[],
      swapSuggestions: SwapSuggestion[] }
    |
    +--> [Diff Engine] --> Inline annotations on original
    |
    +--> [Editor] --> User reviews/edits tailored resume
              |
              v
         [LaTeX Generator] -- model -> .tex source
              |
              v
         [LaTeX Compiler] -- Docker TeX Live --> PDF
              |
              v
         User downloads polished PDF
```

### Experience Bank Flow

```
User manually adds experience entries
    |
    v
[Experience Form] --> POST /api/bank --> [Database]
    |
    |  (or)
    |
[PDF Parser] --> suggests entries --> User confirms --> [Database]
    |
    v
[Experience Bank] -- stored entries available for AI tailoring
    |
    v
During tailoring (levels 3-4):
    [Claude API] reads bank + JD --> suggests content swaps
    |
    v
    [SwapSuggestions UI] --> User approves/rejects swaps
    |
    v
    Approved swaps merged into ResumeDocument
```

### Editor State Flow

```
[ResumeDocument Model]
        |
        +----> [Visual Editor]
        |      (form fields bound to model properties)
        |      User edits form --> model updates --> LaTeX regenerated
        |
        +----> [LaTeX Editor]
               (CodeMirror shows raw .tex)
               User edits LaTeX --> model re-parsed --> visual editor syncs
        |
        v
Both editors write to the same model.
Switching tabs re-renders from the model, not from the other editor's state.
        |
        v
[Preview Pane] -- on change (debounced) --> compile LaTeX --> show PDF
```

### Key Data Flows

1. **PDF-to-Model:** Uploaded PDF -> `pdf-parse` text extraction -> Claude API structures the flat text into `ResumeDocument` sections and entries. This is an imperfect process; the user reviews and corrects in the editor.

2. **Model-to-LaTeX:** `ResumeDocument` -> `generator.ts` applies a LaTeX template, filling in sections and entries. The generator must handle varying section types and entry formats.

3. **LaTeX-to-PDF:** `.tex` source -> Docker TeX Live container -> `pdflatex` -> `.pdf` binary -> served to client for preview or download.

4. **Tailoring round-trip:** Original `ResumeDocument` + `JDAnalysis` + `ExperienceBank` -> Claude API -> Tailored `ResumeDocument` + `ChangeAnnotation[]`. The annotations link back to the original model for inline diff display.

5. **Bank population:** PDF parsing can suggest experience entries to seed the bank. Users also add entries manually. Over time, the bank grows to represent the user's full professional inventory.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1-10 users (v1) | Monolith Next.js app, SQLite database, single Docker TeX Live container invoked per compile. No auth needed. All runs on one machine. |
| 10-100 users | Add PostgreSQL (or hosted SQLite like Turso). Keep TeX Live as a persistent daemon container instead of cold-starting per compile. Add basic auth. |
| 100-1k users | Separate LaTeX compilation into its own service with a job queue (Bull/BullMQ + Redis). Cache compiled PDFs. Rate-limit Claude API calls. Consider Vercel or similar for the Next.js app with a separate compile service. |
| 1k+ users | Horizontal scaling of compile workers. User accounts with proper auth. Consider pre-warming Claude API schema cache. CDN for static assets and cached PDFs. |

### Scaling Priorities

1. **First bottleneck: LaTeX compilation latency.** Each compile takes 2-10 seconds depending on template complexity. For live preview, this is the pain point. Mitigate with: debounced compilation (500ms+ after last edit), persistent daemon container, caching unchanged compiles, and showing a loading state gracefully.

2. **Second bottleneck: Claude API latency and cost.** Full tailoring at "balanced" or "restart" intensity may take 5-15 seconds and cost $0.05-0.20 per run. Mitigate with: streaming responses to show progress, per-section parallelization where possible, and caching JD analysis across multiple tailoring attempts for the same job.

3. **Third bottleneck: PDF parsing accuracy.** PDF is a display format, not a data format. Extraction quality varies wildly by source. Mitigate with: always showing the user the parsed result for correction, supporting direct LaTeX upload (bypasses parsing entirely), and progressively improving the AI structuring prompt.

## Anti-Patterns

### Anti-Pattern 1: LaTeX String Manipulation Without a Model

**What people do:** Directly edit the LaTeX source string to make changes (regex replacements, string concatenation to inject keywords, etc.).
**Why it's wrong:** LaTeX is a programming language with macros, environments, and complex nesting. String manipulation breaks on anything beyond trivial templates. It also makes diffing, visual editing, and AI-driven changes nearly impossible to coordinate.
**Do this instead:** Always go through the `ResumeDocument` model. Parse LaTeX into the model, make changes on the model, regenerate LaTeX from the model. Accept that custom LaTeX beyond the model's expressiveness requires the raw editor path.

### Anti-Pattern 2: Single Mega-Prompt for All Intensity Levels

**What people do:** Send one giant prompt to Claude with the resume, JD, experience bank, and a parameter like "intensity: 3" and hope the model figures out the right level of changes.
**Why it's wrong:** The four intensity levels require fundamentally different behaviors. Keyword alignment should not restructure sections. Complete restart should not preserve the original structure. A single prompt conflates these and leads to unpredictable, inconsistent results.
**Do this instead:** Separate prompt chains per intensity level. Each chain has its own system prompt, examples, and structured output schema. This makes each level independently testable and tunable.

### Anti-Pattern 3: Synchronous LaTeX Compilation in the Request Cycle

**What people do:** The API route compiles LaTeX and waits for the PDF before responding, making the entire request take 5-10+ seconds.
**Why it's wrong:** Long-running requests time out (especially on serverless platforms like Vercel, which have 10-30 second limits). Users see no feedback during the wait.
**Do this instead:** For live preview, use a debounced compilation with a loading state. For final PDF generation, consider a polling or streaming pattern: start compilation, return a job ID, client polls for completion. For v1 with few users, synchronous is acceptable as long as there is a clear loading indicator.

### Anti-Pattern 4: Storing Resumes as LaTeX Source Only

**What people do:** Use the raw LaTeX string as the storage format for the resume, requiring re-parsing every time the AI needs to reason about the content.
**Why it's wrong:** Claude (or any LLM) reasons much better about structured data than raw LaTeX. Repeatedly parsing LaTeX is wasteful and error-prone. The visual editor also cannot work directly from LaTeX.
**Do this instead:** Store the `ResumeDocument` model as the primary representation. Generate LaTeX from it on demand. If the user edits raw LaTeX, re-parse into the model before saving.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| **Anthropic Claude API** | REST via `@anthropic-ai/sdk`. Structured outputs for reliable JSON responses. Streaming for long generations. | Use `claude-sonnet-4-5` for cost efficiency on simpler tasks (keyword, minor). Use `claude-opus-4-6` for complex tasks (balanced, restart) if quality warrants the cost. Structured outputs require schema pre-compilation (100-300ms first call, then cached 24h). |
| **Docker TeX Live** | `child_process.execFile` to invoke `docker run`, or HTTP REST if using a microservice like `latex-compileservice`. | Use a slim custom Docker image with only the LaTeX packages your templates need (~500MB vs 4GB full TeX Live). Keep a daemon container running to avoid cold starts. |
| **pdf-parse / pdfjs-dist** | Direct npm import, server-side only. | `pdf-parse` is faster for text extraction. `pdfjs-dist` gives positional information (useful for understanding layout). Choose based on how much structural inference you need before handing off to AI. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| **Client <-> API Routes** | HTTP fetch / Next.js server actions | Standard REST for CRUD. Consider server actions for mutations that need to revalidate UI. File uploads via multipart form data. |
| **API Routes <-> AI Service** | Direct function call (same process) | The AI service is a library (`lib/ai/`), not a separate service. Keep it in-process for v1 simplicity. |
| **API Routes <-> LaTeX Compiler** | Function call wrapping Docker exec | For v1, invoke Docker directly from the API route. Extract to a job queue when latency matters. |
| **API Routes <-> Database** | ORM or query builder (Drizzle, Prisma) | Keep data access in `lib/bank/repository.ts`. Do not scatter raw SQL across API routes. |
| **Visual Editor <-> LaTeX Editor** | Both read/write the ResumeDocument model | They NEVER communicate directly. The model is the synchronization point. Switching tabs re-renders from the model. |
| **Resume Document Model <-> LaTeX** | `serializer.ts` handles round-trip | This is the most complex internal boundary. Model-to-LaTeX is straightforward (template application). LaTeX-to-model is hard (parsing a Turing-complete language). Scope LaTeX-to-model to only support your own templates initially. |

## Build Order (Suggested)

The following build order respects component dependencies and delivers working functionality at each stage:

### Phase 1: Foundation (No AI, No PDF)
**Build:** Resume Document Model, LaTeX Generator, LaTeX Compiler, basic Editor shell
**Delivers:** User can manually fill in a resume via a form, generate LaTeX from the model, compile to PDF, and download it. This validates the core model-to-PDF pipeline.
**Dependencies established:** The document model that everything else builds on.

### Phase 2: LaTeX Editor + Visual Editor
**Build:** CodeMirror LaTeX editor, Visual editor forms, Preview pane, editor tab switching
**Delivers:** Two-path editing experience. Users can switch between visual and raw LaTeX, with live PDF preview.
**Depends on:** Phase 1 (model, generator, compiler).

### Phase 3: PDF Ingestion
**Build:** PDF upload, text extraction, AI-assisted structuring into ResumeDocument
**Delivers:** Users can upload an existing PDF resume and get it parsed into the editor.
**Depends on:** Phase 1 (model to parse into), Phase 2 (editor to display results). Also the first integration with Claude API.

### Phase 4: Experience Bank
**Build:** Database schema, CRUD API routes, bank UI, import from parsed resume
**Delivers:** Users can build and manage their full professional inventory.
**Depends on:** Phase 1 (model types shared with bank entries), Phase 3 (seed bank from parsed PDF).

### Phase 5: AI Tailoring (Core Feature)
**Build:** JD analyzer, tailoring pipeline for all four intensity levels, diff/annotation engine, swap suggestions UI
**Delivers:** The complete AI-powered tailoring flow. This is the core value proposition.
**Depends on:** Phase 1-4 (needs the model, editor, parser, and bank all working).

### Phase 6: Polish and Iteration
**Build:** Improve prompts based on real usage, optimize compilation latency, add LaTeX templates, refine UI/UX
**Delivers:** Production-quality experience.
**Depends on:** Phase 5 (need real usage data to iterate).

## Sources

- [7 PDF Parsing Libraries for Node.js (Strapi)](https://strapi.io/blog/7-best-javascript-pdf-parsing-libraries-nodejs-2025)
- [Overleaf CLSI - LaTeX compilation web API](https://github.com/overleaf/clsi)
- [latex-compileservice - Docker LaTeX microservice](https://github.com/mattj23/latex-compileservice)
- [docker-latex-microservice (digilist)](https://github.com/digilist/docker-latex-microservice)
- [CodeMirror vs Monaco Editor comparison](https://agenthicks.com/research/codemirror-vs-monaco-editor-comparison)
- [CodeMirror 6](https://codemirror.net/)
- [Monaco Editor for React](https://www.npmjs.com/package/@monaco-editor/react)
- [node-latex - npm](https://www.npmjs.com/package/node-latex)
- [Claude API Structured Outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Claude Prompting Best Practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- [Next.js App Router Docs](https://nextjs.org/docs/app)
- [Next.js Project Structure Best Practices (2025)](https://medium.com/better-dev-nextjs-react/inside-the-app-router-best-practices-for-next-js-file-and-directory-structure-2025-edition-ed6bc14a8da3)
- [Building APIs with Next.js](https://nextjs.org/blog/building-apis-with-nextjs)
- [thomasweise/texlive Docker image](https://hub.docker.com/r/thomasweise/texlive/)

---
*Architecture research for: ResumeForge -- AI-powered resume tailoring web application*
*Researched: 2026-03-09*
