# Phase 1 Research: Document Model & LaTeX Pipeline

**Phase:** 1 -- Document Model & LaTeX Pipeline
**Researched:** 2026-03-09
**Objective:** Research everything needed to plan this phase well -- data model design, template-slot LaTeX architecture, Docker-based compilation, ATS-friendly templates, API route design, and validation strategy.

## Table of Contents

1. [ResumeDocument TypeScript Data Model](#1-resumedocument-typescript-data-model)
2. [Template-Slot LaTeX Architecture](#2-template-slot-latex-architecture)
3. [LaTeX Compilation in Docker](#3-latex-compilation-in-docker)
4. [ATS-Friendly LaTeX Resume Templates](#4-ats-friendly-latex-resume-templates)
5. [Next.js API Route for PDF Generation](#5-nextjs-api-route-for-pdf-generation)
6. [ATS Parseability Validation](#6-ats-parseability-validation)
7. [Validation Architecture](#7-validation-architecture)
8. [Key Decisions for Planning](#8-key-decisions-for-planning)
9. [Risk Mitigations](#9-risk-mitigations)
10. [Sources](#10-sources)

---

## 1. ResumeDocument TypeScript Data Model

### Design Principles

The `ResumeDocument` model is the **dependency root** of the entire application. Every subsequent phase -- PDF parsing, AI rewriting, LaTeX generation, visual editor, and raw LaTeX editor -- reads from and writes to this model. It must be designed to:

1. **Cover all standard resume sections** without being so rigid that adding a new section type requires a migration.
2. **Serialize cleanly** to both LaTeX (for PDF generation) and JSON (for storage, AI prompt context, and API transport).
3. **Support the experience bank** by linking resume entries back to bank entries via IDs.
4. **Enable diffing** between original and AI-tailored versions for the accept/reject annotation UI.
5. **Be compatible with the JSON Resume standard** where practical, to enable future import/export.

### Recommended Model Structure

The model draws from three sources: the [JSON Resume schema](https://jsonresume.org/schema) (the industry open standard with 2.3k GitHub stars), the architecture research's `ResumeDocument` sketch, and the practical needs of LaTeX template rendering.

```typescript
// types/resume.ts

/** Top-level document model -- the single source of truth */
interface ResumeDocument {
  id: string;                    // nanoid-generated unique identifier
  metadata: ResumeMetadata;      // Contact information and document-level settings
  sections: ResumeSection[];     // Ordered list of resume sections
  templateId: string;            // Which LaTeX template to render with
  createdAt: string;             // ISO 8601 timestamp
  updatedAt: string;             // ISO 8601 timestamp
}

/** Contact and personal information */
interface ResumeMetadata {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  location?: string;             // City, State format (no full address for privacy)
  linkedin?: string;             // LinkedIn URL or username
  github?: string;               // GitHub URL or username
  website?: string;              // Personal website URL
  summary?: string;              // Professional summary / objective paragraph
}

/** A resume section (Experience, Education, Skills, etc.) */
interface ResumeSection {
  id: string;                    // Unique section ID
  type: ResumeSectionType;       // Discriminated union tag
  title: string;                 // Display title (e.g., "Professional Experience")
  order: number;                 // Sort order within the document
  entries: ResumeEntry[];        // Ordered entries within this section
  visible: boolean;              // Can be hidden without deletion
}

/** Supported section types */
type ResumeSectionType =
  | 'experience'       // Work experience / employment
  | 'education'        // Degrees, coursework
  | 'skills'           // Technical and soft skills
  | 'projects'         // Personal, open-source, or professional projects
  | 'certifications'   // Professional certifications
  | 'awards'           // Awards and honors
  | 'volunteer'        // Volunteer experience
  | 'publications'     // Papers, articles
  | 'custom';          // User-defined section

/** A single entry within a section */
interface ResumeEntry {
  id: string;                    // Unique entry ID
  title: string;                 // Job title, degree name, project name, cert name
  organization?: string;         // Company, university, issuing org
  location?: string;             // City, State or "Remote"
  startDate?: string;            // ISO 8601 partial date: "2023-06" or "2023"
  endDate?: string;              // null/undefined = "Present"
  url?: string;                  // Link to project, publication, etc.
  bullets: ResumeBullet[];       // Achievement/description bullet points
  skills: string[];              // Inline skill tags for AI matching
  bankEntryId?: string;          // Link to experience bank source entry
  visible: boolean;              // Can be hidden without deletion
}

/** An individual bullet point within an entry */
interface ResumeBullet {
  id: string;                    // Unique bullet ID (needed for per-bullet accept/reject)
  text: string;                  // The bullet point content (plain text, no LaTeX)
  bankBulletId?: string;         // Link to experience bank source bullet
  visible: boolean;              // Can be hidden without deletion
}
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Bullets as separate objects with IDs** | Required for Phase 4's per-suggestion accept/reject UI (TAIL-05). Each bullet needs a stable identity for diffing. |
| **`visible` field on sections, entries, and bullets** | Allows hiding content without data loss. Useful for template fitting (hide low-priority bullets to fit one page) and AI suggestions ("consider removing this bullet"). |
| **`skills` array on entries (not just a skills section)** | Enables AI to match specific experience entries to JD requirements by skill. Critical for Phase 4 intensity levels 3-4 where the AI selects from the experience bank by skill relevance. |
| **`bankEntryId` / `bankBulletId` back-references** | Links resume content to its source in the experience bank. Enables source attribution for AI-generated content (anti-hallucination measure from PITFALLS.md). |
| **`type` discriminator on sections** | Allows the LaTeX generator to apply different formatting per section type (e.g., skills sections render as comma-separated lists, experience sections render as entries with dates and bullets). |
| **Plain text in bullets, not LaTeX** | The model stores content, not presentation. LaTeX escaping happens at serialization time, not in the model. This is critical for the template-slot architecture. |
| **Partial ISO 8601 dates** | JSON Resume uses `"2023-06"` or `"2023"` partial dates. This maps naturally to resume conventions ("June 2023" or just "2023") and avoids forcing users to pick a specific day. |
| **`templateId` on the document** | Each document knows which template it should render with. When the user switches templates (EDIT-03), only this field changes. |

### JSON Resume Compatibility

The model is intentionally compatible with the [JSON Resume schema](https://jsonresume.org/schema) at a conceptual level:

| JSON Resume Section | ResumeDocument Mapping |
|---------------------|------------------------|
| `basics` | `ResumeMetadata` (name split into first/last for LaTeX control) |
| `work` | `ResumeSection` with `type: 'experience'` |
| `education` | `ResumeSection` with `type: 'education'` |
| `skills` | `ResumeSection` with `type: 'skills'` |
| `projects` | `ResumeSection` with `type: 'projects'` |
| `certificates` | `ResumeSection` with `type: 'certifications'` |
| `awards` | `ResumeSection` with `type: 'awards'` |
| `volunteer` | `ResumeSection` with `type: 'volunteer'` |
| `publications` | `ResumeSection` with `type: 'publications'` |

Divergences from JSON Resume:
- **Name split into `firstName`/`lastName`**: LaTeX templates often format these differently (e.g., bold last name).
- **`bullets` array instead of `highlights`**: "Bullets" is more descriptive for the resume domain and matches the LaTeX rendering concept.
- **No `level` on skills**: Skills in a resume are listed, not rated. Proficiency levels are controversial in the resume advice community and break ATS parsing.
- **`summary` lives on metadata, not on entries**: The professional summary is a document-level concept, not repeated per section.

### Zod Validation Schema

A Zod schema should mirror the TypeScript interfaces for runtime validation of API inputs:

```typescript
// lib/resume/schema.ts
import { z } from 'zod';

const resumeBulletSchema = z.object({
  id: z.string(),
  text: z.string().min(1).max(500),
  bankBulletId: z.string().optional(),
  visible: z.boolean().default(true),
});

const resumeEntrySchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(200),
  organization: z.string().max(200).optional(),
  location: z.string().max(100).optional(),
  startDate: z.string().regex(/^\d{4}(-\d{2})?(-\d{2})?$/).optional(),
  endDate: z.string().regex(/^\d{4}(-\d{2})?(-\d{2})?$/).optional(),
  url: z.string().url().optional(),
  bullets: z.array(resumeBulletSchema),
  skills: z.array(z.string()),
  bankEntryId: z.string().optional(),
  visible: z.boolean().default(true),
});

// ... full schema continues for sections and document
```

### What This Model Does NOT Cover (Intentionally Deferred)

- **Formatting / styling properties** (font size, color, spacing): These belong to the template, not the model.
- **Page break hints**: Handled by LaTeX, not the model.
- **Multiple resume versions**: Deferred to Phase 5 (EDIT-05, v2 requirement). Each version is simply a separate `ResumeDocument`.
- **Collaborative editing / conflict resolution**: Not needed for single-user v1.

---

## 2. Template-Slot LaTeX Architecture

### The Core Problem

The critical pitfall identified in PITFALLS.md (Pitfall 2) is: **LLM-generated LaTeX breaks compilation**. The solution is a template-slot architecture where LaTeX templates define the structure, and the application only inserts **escaped plain-text content** into predefined slots. The LLM never generates raw LaTeX.

### Architecture Overview

```
ResumeDocument (TypeScript model)
        |
        v
[LaTeX Generator]  -- reads template + model
        |
        |  1. Selects template by templateId
        |  2. Iterates over sections/entries/bullets
        |  3. Escapes all text content
        |  4. Fills template slots with escaped content
        |
        v
Complete .tex source (safe to compile)
        |
        v
[LaTeX Compiler]  -- Docker pdflatex
        |
        v
PDF binary
```

### Template Structure

Each template is a TypeScript module that exports a function converting a `ResumeDocument` to a complete `.tex` string. Templates are NOT `.tex` files with placeholders -- they are TypeScript functions that construct LaTeX programmatically. This gives full control over escaping, conditional rendering, and section ordering.

```typescript
// lib/latex/templates/classic.ts

import { escapeLatex } from '../escape';
import type { ResumeDocument, ResumeSection, ResumeEntry } from '@/types/resume';

export function renderClassicTemplate(doc: ResumeDocument): string {
  const preamble = renderPreamble();
  const header = renderHeader(doc.metadata);
  const body = doc.sections
    .filter(s => s.visible)
    .sort((a, b) => a.order - b.order)
    .map(s => renderSection(s))
    .join('\n\n');

  return `${preamble}
\\begin{document}
${header}
${body}
\\end{document}`;
}

function renderPreamble(): string {
  return `\\documentclass[11pt,a4paper]{article}
\\usepackage[margin=0.75in]{geometry}
\\usepackage{hyperref}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{xcolor}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}

% Section formatting
\\titleformat{\\section}{\\large\\bfseries\\uppercase}{}{0em}{}[\\titlerule]
\\titlespacing*{\\section}{0pt}{6pt}{4pt}`;
}

function renderHeader(meta: ResumeMetadata): string {
  const e = escapeLatex;  // shorthand
  const name = `{\\LARGE\\bfseries ${e(meta.firstName)} ${e(meta.lastName)}}`;
  const contactParts: string[] = [];
  if (meta.email) contactParts.push(`\\href{mailto:${e(meta.email)}}{${e(meta.email)}}`);
  if (meta.phone) contactParts.push(e(meta.phone));
  if (meta.location) contactParts.push(e(meta.location));
  if (meta.linkedin) contactParts.push(`\\href{${e(meta.linkedin)}}{LinkedIn}`);
  if (meta.github) contactParts.push(`\\href{${e(meta.github)}}{GitHub}`);

  return `\\begin{center}
${name}\\\\[2pt]
${contactParts.join(' \\textbar\\ ')}
\\end{center}`;
}

function renderSection(section: ResumeSection): string {
  const e = escapeLatex;
  const sectionHeader = `\\section{${e(section.title)}}`;

  if (section.type === 'skills') {
    return `${sectionHeader}\n${renderSkillsSection(section)}`;
  }

  const entries = section.entries
    .filter(entry => entry.visible)
    .map(entry => renderEntry(entry, section.type))
    .join('\n\n');

  return `${sectionHeader}\n${entries}`;
}

// ... additional render functions for entries, bullets, dates, etc.
```

### LaTeX Escaping Strategy

The `escape-latex` npm package (v1.2.0) handles the core escaping, but we need a custom wrapper for resume-specific concerns:

```typescript
// lib/latex/escape.ts
import lescape from 'escape-latex';

/**
 * Escape a plain-text string for safe insertion into a LaTeX document.
 * Handles the 10 special characters: # $ % & ~ _ ^ \ { }
 * Also handles resume-specific edge cases.
 */
export function escapeLatex(text: string): string {
  if (!text) return '';

  // escape-latex handles: # $ % & \ ^ _ { }
  let escaped = lescape(text, { preserveFormatting: true });

  // Additional resume-specific handling:
  // - Tilde (~) in URLs: escape-latex handles this
  // - Em-dash and en-dash: preserveFormatting keeps these
  // - Smart quotes: normalize to LaTeX quotes
  escaped = escaped.replace(/\u201C/g, '``');   // left double quote
  escaped = escaped.replace(/\u201D/g, "''");   // right double quote
  escaped = escaped.replace(/\u2018/g, '`');    // left single quote
  escaped = escaped.replace(/\u2019/g, "'");    // right single quote

  return escaped;
}

/**
 * Escape text for use inside a \href{URL}{...} first argument.
 * URLs need different escaping -- # and % are valid in URLs.
 */
export function escapeLatexUrl(url: string): string {
  if (!url) return '';
  // In hyperref \href, the URL argument is mostly literal
  // but % and # still need escaping, and \ needs \\
  return url
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/#/g, '\\#');
}
```

### Template Registry

Templates are registered in a central registry that maps `templateId` to render functions:

```typescript
// lib/latex/templates/index.ts

import { renderClassicTemplate } from './classic';
import { renderModernTemplate } from './modern';
import { renderMinimalTemplate } from './minimal';
import type { ResumeDocument } from '@/types/resume';

export interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  previewImage: string;       // Path to a preview thumbnail
  render: (doc: ResumeDocument) => string;
}

export const templates: Record<string, TemplateInfo> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    description: 'Traditional single-column layout with horizontal rules.',
    previewImage: '/templates/classic-preview.png',
    render: renderClassicTemplate,
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    description: 'Clean layout with accent colors and modern typography.',
    previewImage: '/templates/modern-preview.png',
    render: renderModernTemplate,
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    description: 'Ultra-clean design with maximum whitespace.',
    previewImage: '/templates/minimal-preview.png',
    render: renderMinimalTemplate,
  },
};
```

### Why TypeScript Functions, Not `.tex` Template Files

| Approach | Pros | Cons |
|----------|------|------|
| **TypeScript render functions (recommended)** | Full control over escaping; conditional logic is natural; type-safe access to model fields; easy to test; no template language to learn | Templates are code, not visual `.tex` files; harder for a LaTeX-savvy designer to contribute |
| **`.tex` files with `{{placeholders}}`** (e.g., Handlebars, Mustache) | Templates look like real LaTeX; designers can edit them | Escaping must be handled by the template engine (error-prone); conditional logic is awkward; loops over variable-length arrays are painful in template languages |
| **Pandoc + YAML (cv-boilerplate approach)** | Proven approach, clean separation | Adds Pandoc as a dependency; XeTeX requirement; less control over escaping edge cases |

The TypeScript approach is recommended because **safe escaping is the highest priority** and TypeScript gives the most control. Templates are still modular and testable -- they are just functions, not strings with holes.

### Section-Type Rendering Variants

Different section types require different LaTeX structures:

| Section Type | Rendering Pattern |
|--------------|-------------------|
| `experience` | Entry with title/org/location/dates header + bullet list |
| `education` | Entry with degree/school/dates header + optional coursework/GPA |
| `skills` | Grouped keyword lists (e.g., "Languages: Python, TypeScript, Go") |
| `projects` | Entry with project name/URL + description bullets |
| `certifications` | Single-line entries: cert name, issuer, date |
| `awards` | Single-line entries: award name, awarder, date |
| `custom` | Generic entry format (same as experience) |

---

## 3. LaTeX Compilation in Docker

### Minimal TeX Live Installation for Resumes

A full TeX Live installation is 4-5 GB. For resume compilation with `pdflatex`, we need a curated subset. Based on the packages used by ATS-friendly templates (rover-resume, ats-cv, moderncv), here is the minimal package list:

#### Core Packages Required

```
# Base LaTeX engine and format
latex
latex-bin
pdflatex (via pdftex)

# Document structure
geometry          # Page margins and layout
hyperref          # Clickable links (email, LinkedIn, GitHub)
titlesec          # Section heading customization
enumitem          # Bullet list customization
fancyhdr          # Header/footer control (for some templates)

# Typography
fontenc           # Font encoding (T1)
lmodern           # Latin Modern fonts (standard pdflatex fonts)
xcolor            # Colors for accents
parskip           # Paragraph spacing control

# Utilities
etoolbox          # Programming utilities used by many packages
xifthen           # Conditional logic in templates
tabularx          # Flexible-width tables (for some layouts)
multirow          # Multi-row table cells
fontawesome5      # Icons (optional, for modern templates)
accsupp           # Accessible text for icons (ATS compatibility)

# Required dependencies (pulled in by the above)
url               # URL formatting
kvoptions         # Key-value options
infwarerr         # Error handling for packages
pdftexcmds        # pdfTeX utility commands
```

#### Estimated Docker Image Size

| Configuration | Approximate Size |
|---------------|-----------------|
| `node:22-bookworm` base | ~350 MB |
| + TeX Live minimal (scheme-basic) | ~200 MB |
| + Resume-specific packages via `tlmgr` | ~150-300 MB |
| **Total estimated** | **~700 MB - 850 MB** |
| Comparison: `texlive-full` | ~5 GB |

#### Dockerfile Sketch

```dockerfile
FROM node:22-bookworm-slim AS base

# Install TeX Live minimal + resume packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    wget \
    perl \
    && rm -rf /var/lib/apt/lists/*

# Install TeX Live via install-tl with minimal scheme
RUN mkdir /tmp/install-tl && \
    cd /tmp/install-tl && \
    wget -q https://mirror.ctan.org/systems/texlive/tlnet/install-tl-unx.tar.gz && \
    tar xzf install-tl-unx.tar.gz --strip-components=1 && \
    echo "selected_scheme scheme-basic" > texlive.profile && \
    echo "TEXDIR /usr/local/texlive/2025" >> texlive.profile && \
    echo "TEXMFLOCAL /usr/local/texlive/texmf-local" >> texlive.profile && \
    echo "option_doc 0" >> texlive.profile && \
    echo "option_src 0" >> texlive.profile && \
    ./install-tl --profile=texlive.profile && \
    rm -rf /tmp/install-tl

ENV PATH="/usr/local/texlive/2025/bin/x86_64-linux:${PATH}"

# Install resume-specific packages
RUN tlmgr install \
    geometry hyperref titlesec enumitem fancyhdr xcolor \
    parskip etoolbox xifthen tabularx multirow \
    lmodern fontenc fontawesome5 accsupp \
    url kvoptions infwarerr pdftexcmds \
    latexmk

# Pre-warm font cache
RUN mktexlsr && updmap-sys

# Create non-root user for compilation
RUN useradd -m -s /bin/bash texuser
USER texuser
WORKDIR /data
```

### Compilation Speed Optimization

**Target: < 5 seconds** for a standard 1-page resume (success criteria #4).

| Optimization | Impact | Complexity |
|--------------|--------|------------|
| **Single `pdflatex` pass** | Resumes rarely need cross-references, so one pass is sufficient. Saves 2-4 seconds vs. the standard two-pass cycle. | Low |
| **`-interaction=nonstopmode`** | Prevents pdflatex from stopping on errors and waiting for user input. Essential for automated compilation. | Low |
| **Precompiled preamble (.fmt file)** | The `mylatexformat` package can precompile the preamble into a binary format file. Subsequent compilations skip preamble processing. Can save 0.5-1.5 seconds per compile. | Medium |
| **Persistent daemon container** | Keep the Docker container running instead of cold-starting per compilation. Avoids container startup overhead (0.5-2 seconds). | Low |
| **tmpfs for compilation directory** | Mount the compilation directory as a RAM filesystem (`--tmpfs /data`). Eliminates disk I/O. | Low |
| **`-draftmode` for validation** | If we only need to check whether LaTeX compiles (no PDF output), use `-draftmode` for a 47% speedup. Useful for the validation step. | Low |

**Recommended approach for Phase 1**: Use a persistent daemon container with single-pass `pdflatex -interaction=nonstopmode`. Add preamble precompilation if compilation exceeds 3 seconds in testing. Reserve `-draftmode` for the validation pipeline.

### Security Sandboxing

LaTeX is Turing-complete and can read files (`\input{/etc/passwd}`), write files (`\openout`), and execute shell commands (`\write18`). Security must be enforced at multiple layers:

| Layer | Implementation |
|-------|----------------|
| **No shell escape** | Compile with `--no-shell-escape` (the default for pdflatex). Prevents `\write18` command execution. |
| **Paranoid file I/O** | Set `openin_any=p` and `openout_any=p` in `texmf.cnf`. Restricts file reads/writes to the current directory only. |
| **Read-only root filesystem** | Run the container with `--read-only`. Mount `/data` as the only writable directory via `--tmpfs /data:noexec,nosuid,size=50m`. |
| **No network access** | Run with `--network=none`. Prevents data exfiltration even if shell escape is somehow enabled. |
| **Drop all capabilities** | Run with `--cap-drop=ALL`. Minimal Linux capabilities. |
| **Non-root user** | Compile as `texuser`, not root. Limits impact of any container escape. |
| **Compilation timeout** | Kill the process after 15 seconds. Prevents infinite-loop DoS (e.g., `\def\x{\x}\x`). |
| **Ephemeral work directory** | Each compilation gets a fresh temporary directory. Clean up after each compile. |

### Development vs. Production

| Environment | LaTeX Setup |
|-------------|-------------|
| **Local development** | Install TeX Live locally: `brew install --cask mactex` (macOS) or `sudo apt install texlive-latex-extra` (Linux). Run `pdflatex` directly via `child_process`. No Docker needed for development. |
| **Production** | Docker container with curated TeX Live. Persistent daemon container. Full security sandboxing. |
| **CI/CD** | Same Docker image as production. Compile all template test cases as part of the test suite. |

---

## 4. ATS-Friendly LaTeX Resume Templates

### Template Selection Criteria

For Phase 1, we need 3 templates (minimum success criteria: "at least 3 distinct ATS-friendly templates"). Each must meet:

1. **Single-column layout** -- Multi-column layouts break most ATS systems.
2. **Standard `article` class or simple custom class** -- No complex custom `.cls` files that require obscure packages.
3. **Pre-installed pdflatex fonts** -- No XeTeX/LuaLaTeX dependency (which would require `fontspec` and system fonts in Docker).
4. **No graphics or icons in critical content** -- Icons are acceptable for contact info only, with `accsupp` text fallback.
5. **Standard section headings** -- ATS parsers look for "Experience", "Education", "Skills" etc.
6. **Selectable text** -- The PDF must contain real text, not images of text.
7. **Permissive license** -- MIT, CC BY, or LaTeX Project Public License (LPPL).

### Recommended Templates to Adapt

Based on research, these three open-source templates are recommended as starting points. We will not use them directly -- we will build TypeScript render functions inspired by their designs, using the template-slot architecture.

#### Template 1: "Classic" (inspired by rover-resume BASE)

- **Source**: [subidit/rover-resume](https://github.com/subidit/rover-resume) (MIT License)
- **Design**: Traditional single-column with horizontal rules between sections. Uses `article` class and standard fonts only. Approximately 10 lines of setup code.
- **Packages**: `geometry`, `hyperref`, `titlesec`, `enumitem`
- **ATS-friendly features**: Single column, standard fonts, plain `\section` headings, no graphics.
- **Character**: Conservative and professional. Suitable for traditional industries (finance, law, consulting).

#### Template 2: "Modern" (inspired by moderncv banking style)

- **Source**: [moderncv](https://ctan.org/pkg/moderncv) (LPPL) -- specifically the `banking` style with `black` color scheme, adapted to single-column. Also draws from the [Modern Simple ATS Friendly LaTeX CV](https://www.overleaf.com/latex/templates/modern-simple-ats-friendly-latex-cv/fqxnznxhvdgp).
- **Design**: Clean layout with subtle accent color (configurable), modern sans-serif feel via `lmodern`.
- **Packages**: `geometry`, `hyperref`, `titlesec`, `enumitem`, `xcolor`, `fancyhdr`
- **ATS-friendly features**: Single column, text-based contact line, standard headings.
- **Character**: Contemporary and clean. Suitable for tech, startups, and creative industries.

#### Template 3: "Minimal" (inspired by ats-cv / FAANGPath Simple)

- **Source**: [donrami/ats-cv](https://github.com/donrami/ats-cv) (open source) and [FAANGPath Simple Template](https://www.overleaf.com/latex/templates/faangpath-simple-template/npsfpdqnxmbc)
- **Design**: Ultra-minimal with maximum whitespace. No rules, no color accents, just content. Dense but readable.
- **Packages**: `geometry`, `hyperref`, `enumitem` (minimal package footprint)
- **ATS-friendly features**: Absolute simplicity. Nothing to confuse a parser.
- **Character**: Content-first, information-dense. Suitable for experienced professionals with substantial content.

### Template Design Constraints (Applied to All Templates)

These constraints ensure that the template-slot architecture works reliably:

1. **All user-facing text passes through `escapeLatex()`** before insertion.
2. **No template relies on `\input` or `\include`** -- the entire document is a single `.tex` string.
3. **No template uses `\write18` or any shell-escape commands**.
4. **Sections render in the order specified by the model** (`section.order`), not hardcoded.
5. **Templates gracefully handle missing optional fields** -- if `phone` is empty, it is omitted, not rendered as a blank.
6. **Templates handle variable-length content** -- a section with 1 entry renders correctly, as does one with 10.
7. **Each template is a pure function**: `(doc: ResumeDocument) => string`. No side effects, no file I/O.

### Font Strategy

For Phase 1 with `pdflatex`:

| Font | Package | Why |
|------|---------|-----|
| **Latin Modern** | `lmodern` + `\usepackage[T1]{fontenc}` | Default pdflatex font family. Clean, professional, available everywhere. No extra installation needed. |

Latin Modern is the safe default. Custom fonts (via `fontspec` + XeTeX/LuaLaTeX) can be added as a Phase 5 enhancement. The key constraint is that pdflatex compilation is simpler and faster than XeTeX, and avoids the `fontspec` Docker complexity.

---

## 5. Next.js API Route for PDF Generation

### API Design

```
POST /api/compile
Content-Type: application/json

Request body: {
  document: ResumeDocument    // Full document model
  // templateId is inside the document
}

Response (success): application/pdf binary with headers:
  Content-Type: application/pdf
  Content-Disposition: attachment; filename="resume.pdf"
  Content-Length: <size>

Response (error): application/json
  { error: string, details?: string }
```

### Implementation Flow

```typescript
// app/api/compile/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import { generateLatex } from '@/lib/latex/generator';
import { compileLatex } from '@/lib/latex/compiler';

export async function POST(request: NextRequest) {
  // 1. Parse and validate the request body
  const body = await request.json();
  const parseResult = resumeDocumentSchema.safeParse(body.document);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid document', details: parseResult.error.message },
      { status: 400 }
    );
  }

  const document = parseResult.data;

  // 2. Generate LaTeX source from the model
  const texSource = generateLatex(document);

  // 3. Compile LaTeX to PDF
  try {
    const pdfBuffer = await compileLatex(texSource);

    // 4. Return PDF binary
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${document.metadata.firstName}_${document.metadata.lastName}_Resume.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Compilation failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
```

### LaTeX Compiler Service

```typescript
// lib/latex/compiler.ts
import { execFile } from 'child_process';
import { writeFile, readFile, mkdir, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { randomBytes } from 'crypto';

const COMPILATION_TIMEOUT_MS = 15_000;  // 15 second hard limit

export async function compileLatex(texSource: string): Promise<Buffer> {
  // Create isolated temp directory
  const workDir = join(tmpdir(), `resume-${randomBytes(8).toString('hex')}`);
  await mkdir(workDir, { recursive: true });

  const texPath = join(workDir, 'resume.tex');
  const pdfPath = join(workDir, 'resume.pdf');

  try {
    // Write the .tex source
    await writeFile(texPath, texSource, 'utf-8');

    // Compile with pdflatex
    await runPdfLatex(workDir, texPath);

    // Read and return the PDF
    const pdfBuffer = await readFile(pdfPath);
    return pdfBuffer;
  } finally {
    // Clean up temp directory
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

function runPdfLatex(workDir: string, texPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      'pdflatex',
      [
        '-interaction=nonstopmode',
        '-halt-on-error',
        `-output-directory=${workDir}`,
        texPath,
      ],
      {
        timeout: COMPILATION_TIMEOUT_MS,
        cwd: workDir,
        env: {
          ...process.env,
          // Paranoid mode: restrict file I/O to current directory
          openin_any: 'p',
          openout_any: 'p',
        },
      },
      (error, stdout, stderr) => {
        if (error) {
          // Extract useful error message from LaTeX log
          const logMessage = extractLatexError(stdout);
          reject(new Error(`LaTeX compilation failed: ${logMessage || error.message}`));
        } else {
          resolve();
        }
      }
    );
  });
}

function extractLatexError(log: string): string {
  // Look for the first ! error line in the LaTeX log
  const errorMatch = log.match(/^! (.+)$/m);
  if (errorMatch) return errorMatch[1];

  // Look for "Emergency stop" or "Fatal error"
  if (log.includes('Emergency stop')) return 'Emergency stop -- likely a syntax error in the LaTeX source';
  if (log.includes('Fatal error')) return 'Fatal error during compilation';

  return 'Unknown compilation error (check LaTeX log)';
}
```

### Development vs. Production Compilation

For **local development**, the compiler calls `pdflatex` directly (installed via `brew install --cask mactex` or system package). For **production**, the compiler calls `pdflatex` inside a Docker container. The interface is the same -- only the `execFile` command changes:

```typescript
// Production variant would use:
execFile('docker', [
  'exec', 'texlive-daemon',   // Persistent daemon container
  'pdflatex',
  '-interaction=nonstopmode',
  '-halt-on-error',
  '-output-directory=/data',
  '/data/resume.tex',
], { ... });
```

For Phase 1, direct `pdflatex` via local installation is sufficient. Docker containerization is a deployment concern that does not need to block initial development.

### Error Handling Strategy

| Error Type | Detection | User-Facing Response |
|------------|-----------|----------------------|
| Invalid document model | Zod validation fails | 400 with field-level error details |
| Template not found | `templateId` not in registry | 400 with "Unknown template" message |
| LaTeX compilation error | `pdflatex` exit code non-zero | 500 with extracted error message (sanitized -- no file paths) |
| Compilation timeout | 15-second timeout exceeded | 500 with "Compilation timed out" message |
| Missing package | "File `foo.sty` not found" in log | 500 with "Template requires missing package" (internal alert) |
| PDF file not generated | PDF file does not exist after successful compile | 500 with "PDF generation failed" (rare edge case) |

---

## 6. ATS Parseability Validation

### What Makes a PDF ATS-Parseable

ATS systems (Greenhouse, Lever, Workday, Taleo) parse PDF resumes by extracting text and matching it against job description keywords. For a PDF to be ATS-parseable:

1. **Text is selectable** -- Not an image of text. LaTeX-generated PDFs inherently satisfy this since `pdflatex` embeds real text glyphs.
2. **Text order matches visual order** -- When you "select all" and copy-paste, the text comes out in reading order (top-to-bottom, left-to-right). Single-column LaTeX layouts guarantee this.
3. **Standard section headings** -- ATS parsers look for keywords like "Experience", "Education", "Skills". Using `\section{Experience}` in LaTeX produces these correctly.
4. **No tables for layout** -- Some ATS systems struggle with `\begin{tabular}` used for layout (vs. data). Our templates use spacing commands, not tables.
5. **Embedded fonts with Unicode mappings** -- `pdflatex` with `\usepackage[T1]{fontenc}` and `lmodern` produces PDFs with proper font encoding. The `accsupp` package can add text fallback for icons.
6. **No watermarks, background images, or overlapping text layers**.

### Validation Approaches

#### Approach 1: Text Extraction Round-Trip Test (Recommended for Automated Testing)

Extract text from the generated PDF using `pdf-parse` and verify that all content from the `ResumeDocument` model is present and in the correct order.

```typescript
// lib/validation/ats-check.ts
import pdfParse from 'pdf-parse';

interface ATSValidationResult {
  isValid: boolean;
  textExtracted: boolean;
  textLength: number;
  missingFields: string[];
  sectionOrderCorrect: boolean;
  warnings: string[];
}

export async function validateATSParseability(
  pdfBuffer: Buffer,
  document: ResumeDocument
): Promise<ATSValidationResult> {
  const result: ATSValidationResult = {
    isValid: true,
    textExtracted: false,
    textLength: 0,
    missingFields: [],
    sectionOrderCorrect: true,
    warnings: [],
  };

  // Step 1: Extract text
  const parsed = await pdfParse(pdfBuffer);
  result.textLength = parsed.text.length;
  result.textExtracted = parsed.text.length > 50;  // Sanity check

  if (!result.textExtracted) {
    result.isValid = false;
    result.warnings.push('PDF appears to contain no extractable text');
    return result;
  }

  const text = parsed.text;

  // Step 2: Check that key fields are present
  const fieldsToCheck = [
    { label: 'Name', value: `${document.metadata.firstName} ${document.metadata.lastName}` },
    { label: 'Email', value: document.metadata.email },
  ];
  if (document.metadata.phone) {
    fieldsToCheck.push({ label: 'Phone', value: document.metadata.phone });
  }

  for (const field of fieldsToCheck) {
    if (!text.includes(field.value)) {
      result.missingFields.push(field.label);
      result.isValid = false;
    }
  }

  // Step 3: Check section titles appear in order
  const visibleSections = document.sections
    .filter(s => s.visible)
    .sort((a, b) => a.order - b.order);

  let lastIndex = -1;
  for (const section of visibleSections) {
    const idx = text.indexOf(section.title);
    if (idx === -1) {
      result.missingFields.push(`Section: ${section.title}`);
    } else if (idx < lastIndex) {
      result.sectionOrderCorrect = false;
      result.warnings.push(`Section "${section.title}" appears out of order in extracted text`);
    }
    lastIndex = idx;
  }

  // Step 4: Spot-check bullet content
  const allBullets = document.sections
    .flatMap(s => s.entries)
    .flatMap(e => e.bullets)
    .filter(b => b.visible);

  const sampleBullets = allBullets.slice(0, 5);  // Check first 5 bullets
  for (const bullet of sampleBullets) {
    // Check first 50 chars of each bullet (text may be reflowed)
    const snippet = bullet.text.substring(0, 50);
    if (!text.includes(snippet)) {
      result.warnings.push(`Bullet text may not be extractable: "${snippet}..."`);
    }
  }

  return result;
}
```

#### Approach 2: `pdftotext` Validation (For CI/CD)

Use the Poppler `pdftotext` command-line tool to extract text and compare against expected content. This is the same engine many ATS systems use internally.

```bash
# In CI pipeline
pdftotext resume.pdf - | diff - expected-text.txt
```

#### Approach 3: OpenResume Parser (Manual Spot Check)

Use the open-source [OpenResume parser](https://www.open-resume.com/resume-parser) to validate that our generated PDFs parse correctly. This is a manual validation step useful during template development, not for automated testing.

#### Approach 4: Copy-Paste Test

The simplest manual validation: open the generated PDF, Ctrl+A to select all text, Ctrl+C to copy, and paste into a plain text editor. If the text is readable and in the correct order, the PDF is ATS-parseable.

### Automated Validation in CI

The recommended CI validation pipeline:

```
For each template:
  1. Create a sample ResumeDocument with known content
  2. Generate LaTeX via the template's render function
  3. Compile to PDF via pdflatex
  4. Run ATSValidationResult check:
     - Text is extractable (length > 50 chars)
     - Name, email, phone are present
     - All section titles are present and in order
     - Sample bullet text is extractable
  5. Assert: compilation completes in < 5 seconds
  6. Assert: PDF file size < 500 KB (reasonable for a 1-2 page resume)
```

---

## 7. Validation Architecture

This section describes how to verify that Phase 1 deliverables work correctly, mapped to the four success criteria.

### Success Criterion 1: "User can fill in resume content via a basic form and download a professional PDF"

**Validation:**
- **Integration test**: Create a `ResumeDocument` programmatically, call `POST /api/compile`, verify response is a valid PDF (check magic bytes `%PDF-1.`).
- **E2E test (manual for Phase 1)**: Fill in the form in the browser, click "Download PDF", verify the downloaded file opens in a PDF viewer and contains the entered content.
- **Unit tests**: Test each template render function with a sample document. Assert the output contains expected LaTeX commands and escaped content.

### Success Criterion 2: "User can select between at least 3 distinct ATS-friendly templates and see different PDF output for each"

**Validation:**
- **Snapshot test**: Render the same `ResumeDocument` through all 3 templates. Assert the LaTeX output differs for each template (different `\documentclass`, different section formatting, different header layout).
- **Visual regression test (manual for Phase 1)**: Generate PDFs from all 3 templates with the same content. Visually confirm they look distinct.
- **Template registry test**: Assert `templates` object contains at least 3 entries. Assert each entry has a valid `render` function that returns a non-empty string.

### Success Criterion 3: "Generated PDFs contain selectable text (not images) and pass ATS parseability validation"

**Validation:**
- **Automated ATS validation**: Run `validateATSParseability()` against PDFs generated from all 3 templates. Assert `isValid === true`, `missingFields.length === 0`, `sectionOrderCorrect === true`.
- **Text extraction test**: Use `pdf-parse` to extract text from each generated PDF. Assert extracted text contains all visible section titles, the user's name, email, and a sample of bullet text.
- **Font embedding test**: Use `pdffonts` (Poppler tool) to verify all fonts in the PDF are embedded (not referenced). Non-embedded fonts can cause ATS failures.

### Success Criterion 4: "LaTeX compilation completes within 5 seconds for a standard 1-page resume"

**Validation:**
- **Performance test**: Compile a standard 1-page resume document through each template. Assert wall-clock time < 5 seconds. Run on both local development and CI environments.
- **Stress test**: Compile 10 documents sequentially. Assert average compilation time < 5 seconds.
- **Timeout test**: Feed a malformed document that causes an infinite loop. Assert the compilation is killed within 15 seconds and returns an error.

### Test Matrix

| Test Type | What | Automated? | Frequency |
|-----------|------|------------|-----------|
| Unit: Template render functions | Correct LaTeX output for each section type | Yes (Vitest) | Every commit |
| Unit: LaTeX escaping | All 10 special characters escaped correctly | Yes (Vitest) | Every commit |
| Unit: Zod schema validation | Rejects invalid documents, accepts valid ones | Yes (Vitest) | Every commit |
| Integration: API route | POST /api/compile returns valid PDF | Yes (Vitest) | Every commit |
| Integration: ATS validation | Text extraction round-trip passes | Yes (Vitest) | Every commit |
| Integration: Compilation speed | < 5 seconds per document | Yes (Vitest) | Every commit |
| E2E: Form to PDF | User fills form, downloads PDF | Manual | Per template change |
| E2E: Template switching | Different templates produce visually distinct PDFs | Manual | Per template change |
| Security: No shell escape | `\write18` does not execute | Yes (Vitest) | Every commit |
| Security: No file read | `\input{/etc/passwd}` fails gracefully | Yes (Vitest) | Every commit |

### Validation Dependencies

For the validation pipeline, Phase 1 needs:
- `pdf-parse` npm package (already in the stack for Phase 3, but pulled forward for validation)
- `pdflatex` available in the development environment
- Sample `ResumeDocument` fixtures with known content (created as test data)

---

## 8. Key Decisions for Planning

These are the decisions that must be made during Phase 1 planning, with recommended answers based on this research.

| Decision | Recommendation | Rationale |
|----------|----------------|-----------|
| **TypeScript functions vs. `.tex` template files** | TypeScript functions | Maximum control over escaping; type-safe; testable. See Section 2. |
| **pdflatex vs. XeTeX/LuaLaTeX** | pdflatex | Simpler Docker image (no system fonts needed). Faster compilation. Standard fonts (Latin Modern) are sufficient for v1. |
| **Direct child_process vs. Docker for dev** | Direct child_process (local pdflatex) | Faster iteration in development. Docker for production only. |
| **Number of templates for Phase 1** | 3 (Classic, Modern, Minimal) | Minimum to satisfy EDIT-03 ("3-5 ATS-friendly templates"). 3 is achievable. |
| **Where to store the ResumeDocument** | Zustand store (client-side) + localStorage persistence | No database needed for Phase 1. SQLite/Drizzle comes in Phase 3 with the experience bank. |
| **Model-to-LaTeX only, or LaTeX-to-model too?** | Model-to-LaTeX only for Phase 1 | LaTeX-to-model parsing is needed for Phase 2 (raw LaTeX editor). Keep Phase 1 scope tight. |
| **Form library for basic form** | shadcn/ui form components + Zustand | No heavy form library needed. Resume forms are straightforward CRUD. |
| **How to handle the "Present" end date** | `endDate: undefined` means "Present" | Templates render "Present" when endDate is missing. Simple and clear. |
| **PDF preview in browser** | Deferred to Phase 2 | Phase 1 delivers download-only. In-browser preview via `react-pdf` comes with the editor. |

---

## 9. Risk Mitigations

### Risk 1: LaTeX Compilation Latency Exceeds 5 Seconds

**Likelihood:** MEDIUM -- depends on system performance and template complexity.

**Mitigation:**
1. Start with the simplest templates (minimal package dependencies).
2. Measure compilation time early in development -- before building the form UI.
3. If > 3 seconds: add preamble precompilation via `mylatexformat`.
4. If > 5 seconds: investigate whether a specific package is the bottleneck (remove/replace it).
5. Ultimate fallback: switch to `latexmk` with precompiled format for aggressive caching.

### Risk 2: Docker Image Size Too Large for Deployment

**Likelihood:** LOW -- the curated package list targets ~800 MB.

**Mitigation:**
1. Build the Docker image early and measure its size.
2. Use `install-tl` with a custom profile instead of `apt-get install texlive-*`.
3. Skip documentation and source files in the installation (`option_doc 0`, `option_src 0`).
4. If a specific template requires an unexpected package, evaluate whether to add it or redesign the template.

### Risk 3: Template Design Complexity

**Likelihood:** MEDIUM -- LaTeX formatting can be finicky.

**Mitigation:**
1. Start from proven open-source templates (rover-resume, ats-cv, moderncv banking).
2. Build one template first (Classic) and validate the full pipeline end-to-end before building the other two.
3. Keep template designs simple -- single column, standard fonts, minimal customization.
4. Time-box template design: if a template takes more than 1 day, simplify it.

### Risk 4: Escaping Edge Cases Break Compilation

**Likelihood:** MEDIUM -- the `escape-latex` library handles the common cases, but edge cases exist.

**Mitigation:**
1. Build a comprehensive escaping test suite covering all 10 special characters plus Unicode, smart quotes, URLs with special characters, company names with ampersands (e.g., "AT&T"), and mathematical symbols.
2. Test escaping with real resume content, not just synthetic test data.
3. If `escape-latex` has gaps, extend it with the custom `escapeMapFn` option.

---

## 10. Sources

### Standards and Schemas
- [JSON Resume Schema](https://jsonresume.org/schema) -- open standard for structured resume data
- [JSON Resume Documentation](https://docs.jsonresume.org/schema) -- field specifications
- [JSON Resume GitHub Repository](https://github.com/jsonresume/resume-schema) -- schema.json source

### LaTeX Templates
- [subidit/rover-resume](https://github.com/subidit/rover-resume) -- ATS-friendly LaTeX resume template using article class
- [donrami/ats-cv](https://github.com/donrami/ats-cv) -- ATS-friendly single-column LaTeX resume
- [sebastian-steindl/ats-cv](https://github.com/sebastian-steindl/ats-cv) -- ATS-friendly LaTeX resume with article class and preinstalled fonts
- [posquit0/Awesome-CV](https://github.com/posquit0/Awesome-CV) -- popular LaTeX CV template
- [liantze/AltaCV](https://github.com/liantze/AltaCV) -- alternative CV class (v1.7.4)
- [bradley-rose/Modified-AltaCV](https://github.com/bradley-rose/Modified-AltaCV-LaTeX-Resume-Template) -- ATS-modified AltaCV fork
- [Modern Simple ATS Friendly LaTeX CV (Overleaf)](https://www.overleaf.com/latex/templates/modern-simple-ats-friendly-latex-cv/fqxnznxhvdgp)
- [mrzool/cv-boilerplate](https://github.com/mrzool/cv-boilerplate) -- programmatic CV generation via YAML + Pandoc
- [Rezi.ai LaTeX Resume Templates](https://www.rezi.ai/posts/latex-resume-templates) -- 20 template roundup

### LaTeX Escaping
- [escape-latex (npm)](https://www.npmjs.com/package/escape-latex) -- JavaScript LaTeX character escaping
- [dangmai/escape-latex (GitHub)](https://github.com/dangmai/escape-latex) -- source code and API documentation
- [@types/escape-latex (npm)](https://www.npmjs.com/package/@types/escape-latex) -- TypeScript type definitions
- [LaTeX Special Characters (Wikibooks)](https://en.wikibooks.org/wiki/LaTeX/Special_Characters) -- reference for all 10 special characters

### Docker and TeX Live
- [texlive/texlive (Docker Hub)](https://hub.docker.com/r/texlive/texlive) -- official TeX Live Docker images
- [weichuntsai0217/texlive-small](https://github.com/weichuntsai0217/texlive-small) -- lightweight TeX Live Docker image
- [reitzig/texlive-docker](https://github.com/reitzig/texlive-docker) -- on-demand package installation via Texlivefile
- [kjarosh/latex-docker](https://github.com/kjarosh/latex-docker) -- lightweight LaTeX Docker images
- [maxkratz/docker_texlive](https://github.com/maxkratz/docker_texlive) -- TeX Live 2025 Docker images
- [tlmgr documentation](https://www.tug.org/texlive/tlmgr.html) -- TeX Live package manager

### Compilation Optimization
- [Speeding up LaTeX compilation (Tony Zorman)](https://tony-zorman.com/posts/speeding-up-latex.html) -- preamble precompilation guide
- [mylatexformat (CTAN)](https://www.ctan.org/tex-archive/macros/latex/contrib/mylatexformat) -- precompile preamble into .fmt files
- [kpym/latex-fast-compile](https://github.com/kpym/latex-fast-compile) -- automated preamble precompilation tool

### LaTeX Security
- [Hacking with LaTeX (0day.work)](https://0day.work/hacking-with-latex/) -- attack vectors in LaTeX compilation
- [Hacking with LaTeX (LaTeX.org forum)](https://latex.org/forum/viewtopic.php?t=27683) -- discussion of LaTeX security in web services
- [Docker Security Documentation](https://docs.docker.com/engine/security/) -- container hardening

### ATS Validation
- [OpenResume Parser](https://www.open-resume.com/resume-parser) -- open-source ATS readability checker
- [xitanggg/open-resume (GitHub)](https://github.com/xitanggg/open-resume) -- source code for OpenResume parser
- [WisGrowth ATS PDF Checker](https://www.wisgrowth.com/ats-pdf-checker) -- PDF text selectability checker
- [Resumly ATS Best Practices](https://www.resumly.ai/blog/best-practices-for-formatting-pdf-resumes-to-avoid-ats-parsing-errors)

### Next.js PDF Generation
- [node-latex (npm)](https://www.npmjs.com/package/node-latex) -- Node.js LaTeX subprocess utility
- [saadq/node-latex (GitHub)](https://github.com/saadq/node-latex) -- source code
- [Next.js API Route PDF Generation (Medium)](https://medium.com/@stanleyfok/pdf-generation-with-react-componenets-using-next-js-at-server-side-ee9c2dea06a7) -- pattern guide

### CV Builder Reference Implementations
- [Building a Modern CV Builder with React 19, TypeScript, and Firebase (DEV Community)](https://dev.to/ahmadfarazcrypto/building-a-modern-cv-builder-with-react-19-typescript-and-firebase-a-complete-guide-ldk) -- data model reference
- [Resumake (latexresu.me)](https://latexresu.me/) -- web-based LaTeX resume generator from form input
- [schema-resume.org](https://schema-resume.org/) -- JSON-LD schema for CV/Resume parsing

---
*Phase 1 research completed: 2026-03-09*
*Ready for planning: yes*
