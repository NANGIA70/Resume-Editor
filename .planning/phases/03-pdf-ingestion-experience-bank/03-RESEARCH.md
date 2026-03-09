# Phase 3 Research: PDF Ingestion & Experience Bank

**Phase:** 03-pdf-ingestion-experience-bank
**Requirements:** INPT-01 (PDF upload and parsing), INPT-03 (Experience bank CRUD)
**Researched:** 2026-03-09
**Confidence:** HIGH

## Executive Summary

Phase 3 adds two interconnected capabilities: (1) uploading a PDF or LaTeX resume and parsing it into the existing `ResumeDocument` model, and (2) a persistent experience bank that stores the user's full professional inventory. These are tightly coupled -- parsed resume content seeds the experience bank, giving users an immediate populated inventory rather than requiring tedious manual data entry.

**Key architectural decisions for planning:**
1. **Keep pdf-parse v1.1.1** for text extraction (already installed, proven in ATS validation) -- do not upgrade to v2
2. Use **Claude API with structured output** (`output_config.format` + JSON schema matching `ResumeDocument`) to structure raw extracted text into sections
3. Use **`@unified-latex/unified-latex-util-parse`** for `.tex` file parsing (AST-based extraction, far more reliable than PDF for LaTeX-authored resumes)
4. Use **SQLite via better-sqlite3 + Drizzle ORM** for the experience bank (zero-ops, relational, type-safe)
5. Use **react-dropzone** with shadcn/ui styling for the upload UI (drag-and-drop, file type validation)
6. Implement a **two-step review flow**: parse then review/correct, then optionally seed the experience bank
7. Store the **Anthropic SDK** (`@anthropic-ai/sdk`) as a new dependency; use **Claude Sonnet** (not Opus) for cost-efficient parsing

---

## 1. PDF Text Extraction with pdf-parse

### Current State

The project already has `pdf-parse` v1.1.1 installed and working. It is used in `src/lib/validation/ats-check.ts` for ATS parseability validation. The import pattern works around a known v1.1.1 quirk (the index.js test-mode check):

```typescript
// Import from lib/pdf-parse directly to avoid the pdf-parse index.js
// test-mode check that tries to read a non-existent test fixture file.
const pdfParse = require('pdf-parse/lib/pdf-parse');
```

### v1.1.1 vs v2: Stay on v1.1.1 (RECOMMENDED)

The project's STATE.md records the decision: "pdf-parse v1.1.1 over v2 -- v2 has breaking class-based API; v1 function-call API is simpler and stable." The v2 rewrite (current latest 2.4.5) has a completely different class-based API (`new PDFParse({ url })` + `parser.getText()`), named exports instead of default, and drops Node.js 18/19 support. Since v1.1.1 is already integrated and working, upgrading introduces risk with zero functional benefit for our use case.

**API pattern (v1.1.1):**
```typescript
const pdfParse = require('pdf-parse/lib/pdf-parse');

async function extractText(pdfBuffer: Buffer): Promise<string> {
  const result = await pdfParse(pdfBuffer);
  return result.text;
  // result also has: result.numpages, result.info, result.metadata
}
```

### Multi-Column Layout Handling

**The core problem:** PDF is a page-description format, not a document-structure format. Text is stored as drawing commands ("place glyph X at coordinate Y") with no guaranteed reading order. Multi-column resume layouts produce interleaved text from different columns. `pdf-parse` v1.1.1 extracts text linearly in internal PDF draw order.

**Strategy: Delegate structure reconstruction to Claude, not to the PDF parser.**

Rather than trying to solve multi-column layout reconstruction in JavaScript (which requires coordinate-based spatial analysis via `pdfjs-dist` `getTextContent()` -- significant complexity), we extract raw text with `pdf-parse` and send it to Claude with a prompt that explicitly handles disordered/interleaved text. Claude is remarkably good at recognizing resume sections even from garbled text because it understands the semantic patterns (job titles, dates, bullet points, skill lists).

**This is the pragmatic v1 approach.** If raw text extraction quality becomes a bottleneck in practice (detected via user feedback in the review step), we can add `pdf.js-extract` (provides x,y coordinates) or `pdfreader` (column-aware extraction) as a preprocessing step later without changing the overall architecture.

### Image-Based PDF Detection

Image-based PDFs (scanned documents, Canva exports with text-as-image) return empty or near-empty text from `pdf-parse`. Detection is simple:

```typescript
function isImageBasedPdf(text: string, pageCount: number): boolean {
  // Heuristic: less than 50 characters per page suggests image-based
  return text.trim().length < (pageCount * 50);
}
```

When detected, show a clear user-facing message: "This PDF appears to be image-based (scanned). Please upload a text-based PDF or use the editor to enter your information manually."

**OCR is out of scope for v1.** Adding Tesseract.js or a cloud OCR service is a v2 enhancement if user demand warrants it.

### Extraction Quality Safeguards

1. **Character encoding normalization:** Replace common PDF extraction artifacts -- smart quotes to straight quotes, em dashes to hyphens, bullet characters to plain text markers
2. **Whitespace normalization:** Collapse multiple spaces/newlines, trim leading/trailing whitespace per line
3. **Minimum text threshold:** Reject PDFs with extracted text under 100 characters (likely corrupt or image-based)
4. **File size limit:** Reject PDFs over 10MB (resumes should be under 1MB; large files suggest embedded images or corrupted data)

---

## 2. Claude API for Structuring Extracted Text

### Approach: Structured Output with JSON Schema

Send the raw extracted text to Claude with a system prompt instructing it to parse the text into a `ResumeDocument`-compatible JSON structure. Use Claude's **structured output** feature (`output_config.format` with `type: "json_schema"`) to guarantee the response conforms to our schema.

### SDK Installation

```bash
pnpm add @anthropic-ai/sdk
```

The `@anthropic-ai/sdk` package (latest ^0.78.x) provides the direct TypeScript SDK. This is the project's chosen approach per STACK.md.

### Model Selection: Claude Sonnet (not Opus)

Resume parsing is a structured extraction task, not a creative generation task. Claude Sonnet is sufficient and 5x cheaper:

| Model | Input Cost | Output Cost | Resume Parse Quality |
|-------|-----------|-------------|---------------------|
| Claude Sonnet 4.5 | $3/M tokens | $15/M tokens | Excellent for extraction |
| Claude Opus 4.5 | $15/M tokens | $75/M tokens | Overkill for this task |

Estimated cost per resume parse: ~2,000 input tokens (resume text + system prompt) + ~3,000 output tokens (structured JSON) = ~$0.05 per parse with Sonnet.

### JSON Schema Design for Structured Output

The schema must match the existing `ResumeDocument` interface from `src/types/resume.ts`. Since Claude's structured output uses JSON Schema (not Zod), we define a JSON schema that maps to our TypeScript types:

```typescript
const resumeParseSchema = {
  type: "object",
  properties: {
    metadata: {
      type: "object",
      properties: {
        firstName: { type: "string" },
        lastName: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        location: { type: "string" },
        linkedin: { type: "string" },
        github: { type: "string" },
        website: { type: "string" },
        summary: { type: "string" },
      },
      required: ["firstName", "lastName", "email"],
      additionalProperties: false,
    },
    sections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["experience", "education", "skills", "projects",
                   "certifications", "awards", "volunteer", "publications", "custom"]
          },
          title: { type: "string" },
          entries: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                organization: { type: "string" },
                location: { type: "string" },
                startDate: { type: "string" },
                endDate: { type: "string" },
                url: { type: "string" },
                bullets: {
                  type: "array",
                  items: { type: "string" }
                },
                skills: {
                  type: "array",
                  items: { type: "string" }
                },
              },
              required: ["title", "bullets", "skills"],
              additionalProperties: false,
            }
          }
        },
        required: ["type", "title", "entries"],
        additionalProperties: false,
      }
    }
  },
  required: ["metadata", "sections"],
  additionalProperties: false,
};
```

**Note:** The schema returned by Claude is a simplified parse result. The API route handler then enriches it with generated IDs (`nanoid`), default values (`visible: true`, `order` indices), `templateId`, and timestamps to produce a full `ResumeDocument`.

### System Prompt Design

```
You are a resume parser. Given raw text extracted from a PDF resume, parse it
into structured sections. The text may have disordered content from multi-column
layouts -- use your understanding of resume conventions to reconstruct the
correct structure.

Rules:
1. Extract the person's name, email, phone, location, and any URLs (LinkedIn,
   GitHub, personal website) into metadata.
2. Identify sections by their headings (Experience, Education, Skills, Projects,
   Certifications, Awards, Volunteer, Publications, or similar variants).
3. For each section, extract entries with title, organization, location, dates,
   and bullet points.
4. Dates should be in "YYYY-MM" format where possible. Use "Present" for
   current positions.
5. For skills sections, put the skill items in the "skills" array, not bullets.
6. If a section heading is ambiguous, use the "custom" type.
7. Preserve the original text faithfully -- do NOT rephrase, embellish, or add
   information not present in the source text.
8. If text appears garbled or interleaved, make your best effort to reconstruct
   the intended reading order.
```

### API Route: POST /api/parse

```typescript
// src/app/api/parse/route.ts
import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File;

  // 1. Validate file type and size
  // 2. Extract text with pdf-parse (or unified-latex for .tex)
  // 3. Detect image-based PDF (low text extraction)
  // 4. Send to Claude with structured output schema
  // 5. Enrich response with IDs, defaults, timestamps
  // 6. Validate against resumeDocumentSchema
  // 7. Return parsed ResumeDocument
}
```

### Grammar Compilation Latency

The first request with a new schema has 100-300ms overhead while Claude compiles the grammar. After that, it is cached for 24 hours. For production, consider warming the cache by sending a dummy request during server startup.

### Error Handling for Claude API

1. **Rate limits (429):** Implement exponential backoff with jitter (3 retries, 1s/2s/4s delays)
2. **Timeout:** Set a 30-second timeout for the API call (resume parsing should complete in 5-15 seconds)
3. **Malformed response:** Even with structured output, validate the response against the Zod schema before returning to the client
4. **API outage:** Show a user-friendly error: "Resume parsing is temporarily unavailable. You can use the editor to enter your information manually."

---

## 3. LaTeX File Parsing (.tex Upload)

### Why Support .tex Files

Many technical users author resumes directly in LaTeX. Parsing a `.tex` file is fundamentally more reliable than parsing a PDF because the source is structured text, not a render format. Section boundaries, entries, and bullet points are explicitly marked with LaTeX commands.

### Library: @unified-latex/unified-latex (RECOMMENDED)

`unified-latex` is the most comprehensive JavaScript/TypeScript LaTeX parser. It produces a full AST using PEG.js grammar, integrates with the unified.js ecosystem, and is actively maintained (v1.8.3).

**Key packages needed:**
```bash
pnpm add @unified-latex/unified-latex-util-parse @unified-latex/unified-latex-util-split @unified-latex/unified-latex-util-arguments @unified-latex/unified-latex-util-to-string
```

### Parsing Strategy

For `.tex` files, we use a **hybrid approach**: parse the LaTeX AST to extract text content from sections, then send that semi-structured text to Claude for final structuring into `ResumeDocument` format. This is more reliable than trying to map arbitrary LaTeX commands directly to our data model (resume templates use wildly different custom commands and class files).

**Step 1: AST-based section extraction**
```typescript
import { getParser } from '@unified-latex/unified-latex-util-parse';
import { splitOnMacro } from '@unified-latex/unified-latex-util-split';
import { toString } from '@unified-latex/unified-latex-util-to-string';

function extractTexSections(texSource: string): { heading: string; content: string }[] {
  const parser = getParser();
  const ast = parser.parse(texSource);

  // Split on \section and \subsection commands
  const { segments, macros } = splitOnMacro(ast.content, ['section', 'subsection']);

  return macros.map((macro, i) => ({
    heading: toString(macro.args?.[0]?.content ?? []),
    content: toString(segments[i + 1] ?? []),
  }));
}
```

**Step 2: Send semi-structured text to Claude** with a modified system prompt noting that the text is from a LaTeX source and section boundaries have been pre-identified.

### Simplification for v1

In v1, `.tex` parsing follows the same two-step flow as PDF:
1. Extract readable text from the `.tex` file (either via unified-latex AST-to-string, or simply by stripping LaTeX commands with a regex preprocessor)
2. Send to the same Claude structured output endpoint

The unified-latex AST approach is preferred because it preserves section boundaries, which gives Claude better context for correct parsing. But even a simple regex strip (`\command{...}` -> content inside braces) would work for most resume templates.

### File Detection

Determine parse path by file extension and MIME type:

| File Extension | MIME Type | Parse Path |
|---|---|---|
| `.pdf` | `application/pdf` | pdf-parse text extraction -> Claude |
| `.tex` | `application/x-tex` or `text/plain` | unified-latex AST extraction -> Claude |
| `.latex` | `application/x-latex` | unified-latex AST extraction -> Claude |

---

## 4. Experience Bank Data Model

### Design Principles

The experience bank is a **separate data store** from the active resume. It represents the user's full professional inventory -- everything they have ever done. The active resume is a curated subset, selected and tailored for a specific job application.

Key design constraints from PITFALLS.md:
- **Not too flat:** Must capture relationships (which skills were used at which job, which projects belong to which role)
- **Not too deep:** Must be serializable to JSON for Claude API context without excessive size
- **Extensible:** Adding a new entity type (e.g., "Publications") should not require schema migration
- **AI-ready:** Each entry carries inline skill tags so Claude can filter by skill match without complex joins

### Entity Types

The experience bank stores these entity types, unified under a single `ExperienceBankEntry` interface:

```typescript
/** Category of an experience bank entry */
export type ExperienceBankCategory =
  | 'job'           // Full-time/part-time employment
  | 'project'       // Side projects, open source, academic
  | 'education'     // Degrees, bootcamps, courses
  | 'certification' // Professional certifications
  | 'skill'         // Technical or soft skills
  | 'award'         // Awards, honors, recognitions
  | 'volunteer'     // Volunteer roles
  | 'publication';  // Papers, articles, talks

/** A single entry in the experience bank */
export interface ExperienceBankEntry {
  id: string;
  category: ExperienceBankCategory;
  title: string;              // Job title, project name, degree, cert name
  organization?: string;      // Company, university, issuer
  location?: string;
  startDate?: string;         // YYYY-MM format
  endDate?: string;           // YYYY-MM or null for current
  url?: string;
  description?: string;       // Brief summary of the role/project
  bullets: ExperienceBankBullet[];
  skills: string[];           // Inline skill tags for AI filtering
  relevanceContext?: string;  // User notes on when this is most relevant
  sourceResumeId?: string;    // ID of resume this was parsed from (if auto-populated)
  createdAt: string;
  updatedAt: string;
  archived: boolean;          // Soft delete -- hidden from UI but not destroyed
}

/** A single bullet point in the experience bank */
export interface ExperienceBankBullet {
  id: string;
  text: string;
  skills: string[];           // Skills demonstrated in this specific bullet
}
```

### Why a Unified Interface (Not Separate Tables per Category)

A single `ExperienceBankEntry` with a `category` discriminator is the right balance:

1. **Simpler schema:** One table, one set of CRUD operations, one Zod validation schema
2. **Flexible fields:** `organization`, `startDate`, `endDate`, `bullets` are optional -- a certification entry omits bullets, a skill entry omits organization
3. **Easy to add categories:** New categories (e.g., "talks", "courses") require only adding to the `ExperienceBankCategory` union -- no schema migration
4. **AI-friendly serialization:** Serialize the entire bank to JSON for Claude context with a single query
5. **Inline skill tags:** Both entries and individual bullets carry `skills` arrays, enabling fast keyword-based pre-filtering before sending to Claude

### Database Schema (Drizzle ORM + SQLite)

```typescript
// src/lib/db/schema.ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const experienceBank = sqliteTable('experience_bank', {
  id: text('id').primaryKey(),
  category: text('category').notNull(),  // ExperienceBankCategory
  title: text('title').notNull(),
  organization: text('organization'),
  location: text('location'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  url: text('url'),
  description: text('description'),
  bullets: text('bullets', { mode: 'json' }),  // JSON array of ExperienceBankBullet
  skills: text('skills', { mode: 'json' }),    // JSON array of strings
  relevanceContext: text('relevance_context'),
  sourceResumeId: text('source_resume_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});
```

**Design choice -- JSON columns for bullets and skills:** Using JSON columns instead of separate `bullets` and `entry_skills` join tables keeps the schema simple and queries fast. SQLite's JSON support is sufficient for filtering and indexing. This avoids the over-normalization anti-pattern flagged in PITFALLS.md. The trade-off is that querying individual bullets across entries requires JSON extraction functions, but this is rarely needed -- the primary access pattern is loading full entries.

### Drizzle ORM Setup

```bash
pnpm add drizzle-orm better-sqlite3
pnpm add -D drizzle-kit @types/better-sqlite3
```

**Database initialization:**
```typescript
// src/lib/db/index.ts
import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from './schema';

const sqlite = new Database('resumeforge.db');
export const db = drizzle(sqlite, { schema });
```

**drizzle.config.ts:**
```typescript
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: 'resumeforge.db',
  },
});
```

### Relationship to ResumeDocument

The experience bank and the active resume are linked but independent:

- `ResumeEntry.bankEntryId` (optional) links a resume entry back to the bank entry it was sourced from
- `ResumeBullet.bankBulletId` (optional) links a resume bullet back to the bank bullet
- These links are informational (for attribution and tracing) -- they are NOT foreign keys that enforce referential integrity
- Editing a resume entry does NOT modify the bank entry (they diverge after initial population)
- Editing a bank entry does NOT auto-update resume entries that reference it

This is a deliberate decoupling. The resume is the user's curated output; the bank is their raw inventory. They evolve independently.

---

## 5. Storage Strategy: SQLite + Drizzle ORM for v1

### Why SQLite (Not localStorage/IndexedDB)

| Concern | localStorage | IndexedDB | SQLite |
|---------|-------------|-----------|--------|
| Relational queries | No | Limited | Full SQL |
| Data size limit | 5-10MB | 50MB+ | Unlimited |
| Server-side access | No (client only) | No (client only) | Yes |
| Backup/export | Manual JSON | Complex | Copy file |
| Migration tooling | None | None | Drizzle Kit |
| AI context loading | Client-side serialization | Client-side serialization | Server-side query |

**The critical factor:** The experience bank must be accessible from API routes (server-side) to feed Claude API calls in Phase 4. localStorage and IndexedDB are client-only -- using them would require the client to send the entire bank with every AI request, bloating request payloads and creating security concerns. SQLite on the server gives clean data access from API routes.

### Coexistence with Zustand localStorage

The active resume document continues to live in Zustand with localStorage persistence (already working from Phase 1-2). The experience bank lives in SQLite. This is intentional separation:

- **Resume state (Zustand + localStorage):** Client-side, instant, supports undo/redo, drives the visual editor
- **Experience bank (SQLite + Drizzle):** Server-side, persistent, queryable, feeds AI pipeline

### Database File Location

Store `resumeforge.db` at the project root during development. For production, use an environment variable:

```typescript
const DB_PATH = process.env.DATABASE_PATH || 'resumeforge.db';
const sqlite = new Database(DB_PATH);
```

### Migration Strategy

Use Drizzle Kit for schema migrations:

```bash
pnpm drizzle-kit generate  # Generate migration SQL from schema changes
pnpm drizzle-kit migrate   # Apply pending migrations
pnpm drizzle-kit studio    # Visual database inspector at https://local.drizzle.studio
```

For v1 (single user, local), migrations are applied on app startup. No need for a separate migration step.

---

## 6. Upload UI Patterns

### File Upload Component: react-dropzone + shadcn/ui

Use `react-dropzone` wrapped with shadcn/ui styling for a drag-and-drop upload experience. Several community components exist (`shadcn-dropzone`, `ts-shadcn-dropzone`, `sadmann7/file-uploader`), but for this project, a lightweight custom implementation using `react-dropzone` directly is simpler and avoids external component dependencies.

```bash
pnpm add react-dropzone
```

### Upload Flow UI Design

```
+-------------------------------------------------------+
|                                                       |
|     +-------------------------------------------+     |
|     |                                           |     |
|     |    [icon: Upload]                         |     |
|     |                                           |     |
|     |    Drag and drop your resume here         |     |
|     |    or click to browse                     |     |
|     |                                           |     |
|     |    Supports: PDF, LaTeX (.tex)            |     |
|     |    Max size: 10MB                         |     |
|     |                                           |     |
|     +-------------------------------------------+     |
|                                                       |
+-------------------------------------------------------+
```

### Accepted File Types

```typescript
const ACCEPTED_FILES = {
  'application/pdf': ['.pdf'],
  'application/x-tex': ['.tex'],
  'application/x-latex': ['.tex', '.latex'],
  'text/x-tex': ['.tex'],
  'text/plain': ['.tex'],  // Some systems report .tex as text/plain
};
```

### Upload States

| State | UI |
|-------|-----|
| **Idle** | Dropzone with upload icon and instructions |
| **Drag over** | Highlighted border, "Drop to upload" text |
| **Uploading** | Progress bar (indeterminate -- we don't know upload progress from FormData) |
| **Parsing** | Multi-step progress: "Extracting text..." -> "Analyzing structure..." -> "Building sections..." |
| **Review** | Parsed result shown in editor with highlighted changes, accept/reject controls |
| **Error** | Error message with retry button and fallback ("Use editor instead") |

### Progress Indication

Since the parse API call involves two steps (text extraction + Claude API call), use a multi-step progress indicator:

1. "Uploading file..." (file transfer)
2. "Extracting text from PDF..." (pdf-parse)
3. "Analyzing resume structure..." (Claude API)
4. "Building document..." (enrichment + validation)

Even if we cannot track real progress within each step, showing named steps reduces perceived wait time (research shows named steps reduce abandonment vs. a generic spinner).

---

## 7. Two-Step Review & Correction Flow

### Why a Review Step Is Essential

PDF parsing is inherently imperfect. Multi-column layouts, unusual formatting, and font encoding issues all produce extraction artifacts. The user MUST review and correct the parsed result before it becomes their active resume or seeds the experience bank. Skipping this step would destroy user trust the first time the parser misidentifies a section.

### Flow Design

```
[Upload] --> [Parse API] --> [Review Screen] --> [Accept] --> [Editor + Bank Seeding]
                                   |
                                   +--> [Reject/Edit] --> [Manual corrections in review] --> [Accept]
```

### Review Screen Layout

The review screen shows the parsed `ResumeDocument` in the existing visual editor with additional controls:

1. **Section-by-section review:** Each parsed section is shown with a green checkmark (accept) or yellow warning (needs review) indicator
2. **Inline editing:** Users can edit any field directly in the review screen (using the same form components from Phase 2)
3. **Section type correction:** If the parser assigned the wrong section type (e.g., "Projects" identified as "Experience"), users can change it via a dropdown
4. **Accept All / Accept Section:** Users can accept the entire parse or section-by-section
5. **Discard:** Users can discard the entire parse and start fresh in the editor

### Implementation Approach

The review screen is NOT a separate page or component tree -- it is the existing editor with a "review mode" overlay. This means:

1. Parse the PDF into a `ResumeDocument`
2. Call `setDocument(parsedDocument)` on the Zustand store (replaces current document)
3. Show a toast/banner: "Resume parsed! Review the result and make corrections before accepting."
4. Optionally, set a `reviewMode: true` flag in the store that shows accept/reject controls on each section

This approach reuses all Phase 2 editor components (section forms, drag-and-drop, preview) without building a parallel review UI.

---

## 8. Auto-Population: Parsed Resume Seeds the Experience Bank

### Flow

After the user accepts the parsed resume (or after corrections), offer to seed the experience bank:

```
[Accepted Parse] --> [Seed Bank Dialog]
                         |
                         +--> "Import all entries to Experience Bank?" [Yes / No / Select]
                         |
                         +--> [If Yes] Create ExperienceBankEntry for each ResumeEntry
                         |
                         +--> [If Select] Show checkboxes per entry, user picks which to import
```

### Mapping: ResumeEntry -> ExperienceBankEntry

```typescript
function resumeEntryToBankEntry(
  entry: ResumeEntry,
  section: ResumeSection,
  resumeId: string
): ExperienceBankEntry {
  const categoryMap: Record<ResumeSectionType, ExperienceBankCategory> = {
    experience: 'job',
    education: 'education',
    skills: 'skill',
    projects: 'project',
    certifications: 'certification',
    awards: 'award',
    volunteer: 'volunteer',
    publications: 'publication',
    custom: 'job',  // Default; user can reclassify
  };

  return {
    id: nanoid(),
    category: categoryMap[section.type],
    title: entry.title,
    organization: entry.organization,
    location: entry.location,
    startDate: entry.startDate,
    endDate: entry.endDate,
    url: entry.url,
    description: undefined,
    bullets: entry.bullets.map(b => ({
      id: nanoid(),
      text: b.text,
      skills: [],  // Skills can be auto-tagged later via AI
    })),
    skills: entry.skills,
    relevanceContext: undefined,
    sourceResumeId: resumeId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    archived: false,
  };
}
```

### Backlink: Bank Entry -> Resume Entry

After seeding, update the resume entries with `bankEntryId` references:

```typescript
// After creating bank entries, update the resume entries with backlinks
for (const [resumeEntry, bankEntry] of entryPairs) {
  updateEntry(sectionId, resumeEntry.id, { bankEntryId: bankEntry.id });
  for (const [resumeBullet, bankBullet] of bulletPairs) {
    // Update resume bullet with bankBulletId
  }
}
```

---

## 9. Experience Bank CRUD API

### API Routes

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/bank` | List all entries (supports `?category=job&archived=false` filters) |
| POST | `/api/bank` | Create a new entry |
| GET | `/api/bank/[id]` | Get a single entry |
| PUT | `/api/bank/[id]` | Update an entry |
| DELETE | `/api/bank/[id]` | Soft-delete (set `archived: true`) |
| POST | `/api/bank/seed` | Bulk-create entries from a parsed resume |

### Zod Validation Schema for Experience Bank

```typescript
// src/lib/db/bank-schema.ts
import { z } from 'zod';

export const experienceBankCategorySchema = z.enum([
  'job', 'project', 'education', 'certification',
  'skill', 'award', 'volunteer', 'publication',
]);

export const experienceBankBulletSchema = z.object({
  id: z.string(),
  text: z.string().max(500),
  skills: z.array(z.string()),
});

export const experienceBankEntrySchema = z.object({
  id: z.string(),
  category: experienceBankCategorySchema,
  title: z.string().min(1).max(200),
  organization: z.string().max(200).optional(),
  location: z.string().max(100).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  description: z.string().max(1000).optional(),
  bullets: z.array(experienceBankBulletSchema),
  skills: z.array(z.string()),
  relevanceContext: z.string().max(500).optional(),
  sourceResumeId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archived: z.boolean().default(false),
});

export const createBankEntrySchema = experienceBankEntrySchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
```

### Repository Pattern

```typescript
// src/lib/db/bank-repository.ts
import { db } from './index';
import { experienceBank } from './schema';
import { eq, and } from 'drizzle-orm';

export const bankRepository = {
  async findAll(filters?: { category?: string; archived?: boolean }) { ... },
  async findById(id: string) { ... },
  async create(entry: NewBankEntry) { ... },
  async update(id: string, updates: Partial<BankEntry>) { ... },
  async archive(id: string) { ... },
  async bulkCreate(entries: NewBankEntry[]) { ... },
};
```

---

## 10. Experience Bank UI

### Bank Management Page

Create a dedicated `/bank` page (or a panel within the editor) for managing the experience bank. The UI should feel like a "saved inventory" (per UX Pitfalls in PITFALLS.md), not a tedious data entry form.

### Component Architecture

```
src/components/bank/
  bank-page.tsx           # Main bank management page
  bank-entry-list.tsx     # Filterable list of entries by category
  bank-entry-card.tsx     # Card view of a single entry (expandable)
  bank-entry-form.tsx     # Create/edit form for an entry
  bank-category-tabs.tsx  # Tab navigation by category (Jobs, Projects, Skills, etc.)
  bank-seed-dialog.tsx    # Dialog for importing parsed resume entries
```

### UI Patterns

1. **Category tabs:** Top-level tabs for each category (All, Jobs, Projects, Education, Skills, Certifications, Awards, Volunteer, Publications)
2. **Card list:** Each entry shown as a collapsible card with title, organization, dates, and skill tags
3. **Inline editing:** Click a card to expand and edit in-place (using the same shadcn form components from Phase 2)
4. **Search/filter:** Text search across titles, organizations, and skills
5. **Archive (soft delete):** Swipe-to-archive or explicit archive button; archived entries hidden by default but restorable
6. **Empty state:** When a category has no entries, show a friendly prompt: "No [category] entries yet. Import from a resume or add one manually."

---

## 11. New Dependencies

### Required Dependencies

| Package | Version | Size | Purpose |
|---------|---------|------|---------|
| `@anthropic-ai/sdk` | ^0.78.x | ~50KB | Claude API client for resume parsing |
| `better-sqlite3` | ^11.x | Native addon | SQLite database driver |
| `drizzle-orm` | ^1.0.x | ~7KB | Type-safe ORM for database access |
| `react-dropzone` | ^14.x | ~10KB | Drag-and-drop file upload |

### Required Dev Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `drizzle-kit` | ^1.0.x | Database migration tooling + Drizzle Studio |
| `@types/better-sqlite3` | ^11.x | TypeScript types for better-sqlite3 |

### Optional Dependencies (LaTeX parsing)

| Package | Version | Size | Purpose |
|---------|---------|------|---------|
| `@unified-latex/unified-latex-util-parse` | ^1.8.x | ~50KB | LaTeX AST parsing |
| `@unified-latex/unified-latex-util-split` | ^1.8.x | ~5KB | Split AST by section commands |
| `@unified-latex/unified-latex-util-to-string` | ^1.8.x | ~5KB | Convert AST nodes to strings |

### Installation Command

```bash
# Core
pnpm add @anthropic-ai/sdk better-sqlite3 drizzle-orm react-dropzone

# Dev tools
pnpm add -D drizzle-kit @types/better-sqlite3

# LaTeX parsing (if .tex upload is included in v1)
pnpm add @unified-latex/unified-latex-util-parse @unified-latex/unified-latex-util-split @unified-latex/unified-latex-util-to-string
```

### Total Bundle Impact

- **Client-side:** react-dropzone adds ~10KB gzipped. The rest (Anthropic SDK, better-sqlite3, Drizzle) are server-only and do not affect client bundle.
- **Server-side:** better-sqlite3 is a native addon (~2MB compiled). Drizzle ORM is 7KB. Anthropic SDK is ~50KB.
- **Database file:** SQLite database starts at 0 bytes and grows with entries. A full experience bank with 100+ entries will be under 1MB.

---

## 12. Project File Structure Changes

### New Files

```
src/
├── app/
│   ├── api/
│   │   ├── parse/
│   │   │   └── route.ts              # PDF/LaTeX upload and parsing endpoint
│   │   └── bank/
│   │       ├── route.ts              # Experience bank list + create
│   │       ├── seed/
│   │       │   └── route.ts          # Bulk-create from parsed resume
│   │       └── [id]/
│   │           └── route.ts          # Single entry get/update/delete
│   ├── (app)/
│   │   └── bank/
│   │       └── page.tsx              # Experience bank management page
├── components/
│   ├── upload/
│   │   ├── resume-dropzone.tsx       # Drag-and-drop file upload component
│   │   ├── parse-progress.tsx        # Multi-step parsing progress indicator
│   │   └── parse-review-banner.tsx   # Review mode banner in editor
│   └── bank/
│       ├── bank-page.tsx             # Bank management page content
│       ├── bank-entry-list.tsx       # Filterable entry list
│       ├── bank-entry-card.tsx       # Expandable entry card
│       ├── bank-entry-form.tsx       # Create/edit entry form
│       ├── bank-category-tabs.tsx    # Category tab navigation
│       └── bank-seed-dialog.tsx      # Import dialog after parsing
├── lib/
│   ├── ai/
│   │   ├── client.ts                # Anthropic SDK wrapper (singleton)
│   │   └── prompts/
│   │       └── resume-parse.ts      # System prompt for resume parsing
│   ├── pdf/
│   │   ├── extractor.ts             # PDF text extraction with pdf-parse
│   │   └── tex-extractor.ts         # LaTeX text extraction with unified-latex
│   └── db/
│       ├── index.ts                 # Database connection (better-sqlite3 + Drizzle)
│       ├── schema.ts                # Drizzle table definitions
│       ├── bank-repository.ts       # Experience bank data access layer
│       └── bank-schema.ts           # Zod schemas for bank entry validation
├── types/
│   └── experience-bank.ts           # ExperienceBankEntry TypeScript interfaces
drizzle/                              # Generated migration files
drizzle.config.ts                     # Drizzle Kit configuration
resumeforge.db                        # SQLite database file (gitignored)
```

### Files Modified

| File | Changes |
|------|---------|
| `src/lib/store/resume-store.ts` | Add `reviewMode` flag, `setDocument` already exists |
| `src/app/(app)/page.tsx` or `src/app/page.tsx` | Add upload button/area to the main editor page |
| `package.json` | New dependencies |
| `.gitignore` | Add `resumeforge.db`, `drizzle/` migration output |

### Files NOT Modified

| File | Reason |
|------|--------|
| `src/types/resume.ts` | Data model unchanged; `bankEntryId` and `bankBulletId` already exist |
| `src/lib/resume/schema.ts` | Zod schema unchanged |
| `src/lib/latex/*` | Templates and compiler unchanged |
| `src/lib/validation/ats-check.ts` | ATS validation unchanged |

---

## 13. Validation Architecture

### Success Criteria Verification Matrix

| Success Criterion | Verification Method | Automated? |
|---|---|---|
| SC1: User can upload a PDF resume and see it parsed into the visual editor with sections correctly identified | Upload 5 test resumes (single-column, two-column, LaTeX-generated, minimal, verbose); verify sections are correctly identified in the editor | Semi-automated (API test + manual review) |
| SC2: User can review and correct any parsing errors before accepting the parsed result | Upload a PDF with a deliberately tricky layout; verify that the review banner appears, edits are possible, and accept/reject controls work | Manual |
| SC3: User can create, edit, and delete experience bank entries across all categories | CRUD operations for each of the 8 categories; verify database persistence; unit test repository + API routes | Automated (Vitest) |
| SC4: Parsed resume content auto-populates the experience bank with entries the user can review and keep or discard | Parse a resume, accept, trigger bank seeding; verify entries appear in bank with correct category and backlinks | Semi-automated (integration test) |
| SC5: Experience bank entries persist across sessions and are available for AI tailoring | Create entries, restart the dev server, verify entries are still present; verify GET /api/bank returns all entries | Automated (Vitest) |

### Unit Tests

**PDF extraction tests (Vitest):**
- `extractText` returns non-empty string from a valid PDF buffer
- `extractText` throws/returns empty for a corrupt buffer
- `isImageBasedPdf` returns true when text length < 50 * pageCount
- Text normalization (smart quotes, em dashes, extra whitespace)

**LaTeX extraction tests (Vitest):**
- `extractTexSections` correctly identifies `\section{}` boundaries
- `extractTexSections` handles nested `\subsection{}`
- `extractTexSections` handles custom resume commands gracefully (does not crash)

**Claude parse response enrichment tests (Vitest):**
- Enrichment adds IDs, `visible: true`, `order` indices, timestamps
- Enrichment produces a valid `ResumeDocument` per Zod schema
- Missing optional fields default correctly

**Experience bank repository tests (Vitest):**
- `create` inserts an entry and returns it with an ID
- `findAll` returns all non-archived entries
- `findAll({ category: 'job' })` filters correctly
- `update` modifies fields and updates `updatedAt`
- `archive` sets `archived: true` without deleting
- `bulkCreate` inserts multiple entries atomically

**Experience bank API route tests (Vitest):**
- POST `/api/bank` creates an entry and returns 201
- GET `/api/bank` returns array of entries
- PUT `/api/bank/[id]` updates an entry
- DELETE `/api/bank/[id]` archives an entry (not hard delete)
- POST `/api/bank/seed` creates multiple entries

**Parse API route tests (Vitest):**
- POST `/api/parse` with a valid PDF returns a `ResumeDocument`
- POST `/api/parse` with an image-based PDF returns a descriptive error
- POST `/api/parse` with a `.tex` file returns a `ResumeDocument`
- POST `/api/parse` with an oversized file returns 400
- POST `/api/parse` with an unsupported file type returns 400

### Integration Tests

**Upload-to-editor flow (Vitest + Testing Library):**
- Upload component renders dropzone with accepted file types
- Uploading a file triggers the parse API call
- Parsed result populates the Zustand store
- Review banner appears after successful parse
- Accept button dismisses review mode

**Bank seeding flow (Vitest):**
- After parse acceptance, seed dialog appears
- Accepting seed creates bank entries matching parsed sections
- Bank entries have correct `sourceResumeId` backlinks
- Resume entries have correct `bankEntryId` backlinks

**Bank management (Vitest + Testing Library):**
- Bank page renders category tabs
- Creating an entry adds it to the list
- Editing an entry updates the display
- Archiving an entry removes it from the default view
- Category filter shows only matching entries

### Test Corpus for PDF Parsing

Build a corpus of 5-10 test resume PDFs covering:
1. **Single-column, LaTeX-generated:** Clean extraction expected
2. **Two-column layout:** Tests multi-column text interleaving
3. **Canva-exported PDF:** Tests unusual font encoding and layout
4. **Minimal resume (name + 2 sections):** Tests handling of sparse content
5. **Verbose resume (3+ pages):** Tests handling of long content
6. **PDF with special characters:** Em dashes, smart quotes, accented names, ampersands
7. **Image-based PDF (optional):** Tests early detection and error messaging

Store test PDFs in `src/__tests__/fixtures/resumes/` and use them in both unit tests (for extraction) and manual testing (for end-to-end flow).

### Manual Testing Checklist

- [ ] Upload a single-column PDF resume; verify all sections correctly identified in editor
- [ ] Upload a two-column PDF resume; verify content is not garbled (may need corrections)
- [ ] Upload a `.tex` file; verify sections extracted correctly
- [ ] Upload an image-based PDF; verify clear error message appears
- [ ] Upload a file over 10MB; verify rejection with size error
- [ ] Upload a non-PDF/non-TeX file; verify rejection with type error
- [ ] Review parsed result: edit a field, verify change persists
- [ ] Review parsed result: change a section type, verify it updates
- [ ] Accept parsed result; verify it loads in the main editor
- [ ] Accept and seed experience bank; verify entries appear in bank
- [ ] Create a new bank entry manually via the bank page
- [ ] Edit an existing bank entry; verify changes persist
- [ ] Archive a bank entry; verify it disappears from default view
- [ ] Filter bank entries by category; verify correct filtering
- [ ] Restart the dev server; verify bank entries are still present (SQLite persistence)
- [ ] Verify uploaded PDF is NOT stored permanently (privacy)

---

## 14. Risks and Mitigations

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| PDF extraction produces garbled text for multi-column resumes | User sees incorrectly parsed sections | MEDIUM | Delegate structure reconstruction to Claude; user review step catches errors; offer .tex upload as alternative |
| Claude API rate limits during parsing | Parse fails or is slow | LOW | Implement retry with exponential backoff; show clear error with "try again" option |
| Claude API cost during development/testing | Development budget consumed | MEDIUM | Use fixtures/mocks for unit tests; only call real API in integration tests; use Sonnet (5x cheaper than Opus) |
| better-sqlite3 native addon compilation fails | Cannot install dependency | LOW | Provide prebuilt binaries (better-sqlite3 includes prebuild); document Node.js version requirements |
| Experience bank schema needs restructuring later | Painful migration | LOW | Design with extensibility (single table, JSON columns for complex fields, unified interface); Drizzle Kit handles schema migrations |
| Image-based PDFs not detected early | User waits for parsing, then gets empty result | LOW | Check text extraction length before calling Claude; fail fast with clear message |
| LaTeX parsing fails on custom resume templates | .tex upload unusable for some users | MEDIUM | Fall back to regex-based text stripping if unified-latex fails; send raw text to Claude |
| Anthropic SDK version conflicts with Vercel AI SDK | Import errors | LOW | Test both coexisting; per STACK.md, they are designed to coexist |

---

## 15. Suggested Plan Breakdown

Based on the research above, Phase 3 naturally decomposes into the following plans:

| Plan | Name | Key Deliverables | Dependencies |
|------|------|-----------------|--------------|
| 03-01 | Database Setup + Experience Bank Model | SQLite + Drizzle ORM setup, schema, repository, Zod validation, CRUD API routes, unit tests | None |
| 03-02 | PDF Text Extraction + Claude Parsing | pdf-parse extractor, Claude API client, structured output prompt, `/api/parse` route, enrichment logic, unit tests | None (parallel with 03-01) |
| 03-03 | Upload UI + Parse Review Flow | react-dropzone component, parse progress indicator, review mode in editor, accept/reject controls | 03-01, 03-02 |
| 03-04 | Experience Bank UI + Bank Seeding | Bank management page, category tabs, entry cards, CRUD forms, seed dialog, bank population from parsed resume | 03-01, 03-03 |
| 03-05 | LaTeX Parsing + Polish | .tex file upload support via unified-latex, end-to-end testing with resume corpus, error handling polish | 03-02, 03-03 |

**Note:** Plans 03-01 and 03-02 can be developed in parallel since they have no mutual dependencies. This enables faster delivery of the phase.

---

## Sources

### PDF Parsing
- [pdf-parse -- npm](https://www.npmjs.com/package/pdf-parse) -- v1.1.1 API, v2.4.5 breaking changes
- [7 PDF Parsing Libraries for Node.js (Strapi)](https://strapi.io/blog/7-best-javascript-pdf-parsing-libraries-nodejs-2025) -- library comparison
- [pdf.js-extract -- npm](https://www.npmjs.com/package/pdf.js-extract) -- coordinate-aware text extraction
- [pdfreader -- GitHub](https://github.com/adrienjoly/npm-pdfreader) -- column-aware PDF text extraction with CV parsing examples
- [Pdf-parse Guide (GeneralistProgrammer)](https://generalistprogrammer.com/tutorials/pdf-parse-npm-package-guide) -- v2 API documentation

### Claude API Structured Output
- [Structured Outputs -- Claude API Docs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) -- official documentation
- [Claude API Structured Output Complete Guide (Thomas Wiegold)](https://thomas-wiegold.com/blog/claude-api-structured-output/) -- implementation guide
- [Hands-On with Anthropic's Structured Output (Towards Data Science)](https://towardsdatascience.com/hands-on-with-anthropics-new-structured-output-capabilities/) -- practical examples
- [Anthropic SDK TypeScript -- GitHub](https://github.com/anthropics/anthropic-sdk-typescript) -- SDK source and documentation
- [Claude Prompting Best Practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) -- prompt engineering guidelines

### LaTeX Parsing
- [unified-latex -- GitHub](https://github.com/siefkenj/unified-latex) -- LaTeX AST parsing and manipulation
- [@unified-latex/unified-latex-util-parse -- npm](https://www.npmjs.com/package/@unified-latex/unified-latex-util-parse) -- parse TeX strings to AST
- [@unified-latex/unified-latex-util-split -- npm](https://www.npmjs.com/package/@unified-latex/unified-latex-util-split) -- split AST by macro boundaries
- [latex-utensils -- npm](https://www.npmjs.com/package/latex-utensils) -- alternative LaTeX parser

### Database (SQLite + Drizzle)
- [Drizzle ORM -- SQLite Getting Started](https://orm.drizzle.team/docs/get-started-sqlite) -- official setup guide
- [Next.js + Drizzle ORM + SQLite Example (GitHub)](https://github.com/gustavocadev/nextjs-drizzle-orm-sqlite) -- reference implementation
- [Getting Started with Drizzle ORM (Better Stack)](https://betterstack.com/community/guides/scaling-nodejs/drizzle-orm/) -- tutorial with better-sqlite3

### Upload UI
- [shadcn-dropzone -- GitHub](https://github.com/diragb/shadcn-dropzone) -- shadcn/ui file upload component
- [TS Shadcn Dropzone](https://ts-shadcn-dropzone.vercel.app/) -- TypeScript-first dropzone with per-file validation
- [File Uploader by sadmann7 -- GitHub](https://github.com/sadmann7/file-uploader) -- full-featured shadcn/ui file uploader
- [react-dropzone](https://react-dropzone.js.org/) -- core drag-and-drop file upload library

---
*Phase 3 research for: ResumeForge -- PDF Ingestion & Experience Bank*
*Researched: 2026-03-09*
