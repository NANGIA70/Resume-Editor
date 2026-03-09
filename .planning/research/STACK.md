# Stack Research

**Domain:** AI-powered resume tailoring web app (PDF parsing, LaTeX editing, LaTeX-to-PDF compilation, Claude API integration)
**Researched:** 2026-03-09
**Confidence:** HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **Next.js** | 16.1.x (latest 16.1.6) | Full-stack React framework | User-chosen. App Router with React Server Components reduces client JS by 50-70%. Turbopack is now the default bundler and is stable for both dev and build. Route Handlers provide the API layer for Claude and LaTeX compilation endpoints. Proxy replaces middleware in v16. | HIGH |
| **React** | 19.2.x (latest 19.2.4) | UI library | Ships with Next.js 16. React Compiler (stable in Next.js 16) auto-memoizes components. Server Components are the default — critical for keeping the LaTeX editor responsive while offloading PDF parsing and AI calls to the server. | HIGH |
| **TypeScript** | 5.9.x | Type safety | Current stable. TypeScript 6.0 is in beta (bridge release to native TS 7), but 5.9 is the safe production choice today. Full type inference across the Anthropic SDK, Drizzle ORM, and Next.js API routes eliminates an entire class of bugs. | HIGH |
| **@anthropic-ai/sdk** | ^0.78.0 | Claude API client (direct) | User-chosen (Claude/Anthropic). The direct SDK gives full control over streaming, system prompts, structured output, and token counting — all critical for resume analysis where you need precise prompt engineering and structured JSON responses for inline annotations. | HIGH |
| **Vercel AI SDK** | ^6.0.x (latest 6.0.116) | Streaming UI abstraction | Use as a **complement** to the direct SDK — specifically for the streaming chat/suggestion UI via `useChat` and `streamText()`. Reduces streaming boilerplate from 100+ lines to ~20. The `@ai-sdk/anthropic` provider wraps Claude natively. Use the direct SDK for backend-heavy analysis; use AI SDK for frontend streaming. | HIGH |
| **Tailwind CSS** | 4.x (latest 4.1.x) | Utility-first CSS | CSS-first configuration (no `tailwind.config.js`), 5x faster full builds, OKLCH colors, built-in container queries. The entire React/Next.js ecosystem has standardized on Tailwind. | HIGH |

### PDF Parsing

| Library | Version | Purpose | Why Recommended | Confidence |
|---------|---------|---------|-----------------|------------|
| **pdf-parse** | ^2.4.5 | Extract text from uploaded resume PDFs | The v2 rewrite is pure TypeScript, class-based API, and explicitly supports Next.js + Vercel deployment. 1M+ weekly downloads. Handles the core use case: extracting resume text for Claude to analyze. Supports Node.js 20+. | HIGH |
| **unpdf** | ^1.4.0 | Fallback / serverless PDF extraction | Modern alternative built on PDF.js v5.4. Better for edge/serverless if you later deploy to Vercel Edge Functions. Use as a fallback if pdf-parse v2 has issues with specific resume PDFs. | MEDIUM |

**Decision: Start with `pdf-parse` v2.** It has the largest ecosystem, explicit Next.js support, and the TypeScript rewrite is mature. Add `unpdf` only if you encounter PDFs that pdf-parse cannot handle.

### LaTeX Editing (Browser)

| Library | Version | Purpose | Why Recommended | Confidence |
|---------|---------|---------|-----------------|------------|
| **CodeMirror 6** | ^6.0.2 (`codemirror` meta-package) | Code editor framework | Overleaf uses CodeMirror 6. It is the de facto standard for web-based code editors. Modular architecture lets you include only what you need. Extensible via Lezer parser system. | HIGH |
| **codemirror-lang-latex** | latest | LaTeX language support for CM6 | Lezer-based LaTeX grammar (derived from Overleaf's grammar). Provides syntax highlighting, auto-indentation, code folding, bracket matching, autocompletion, snippets, auto-closing environments, hover tooltips, and linting — all out of the box. This is the exact same foundation Overleaf uses. | HIGH |

**Architecture note:** The "visual editor" path for non-technical users will be a custom React UI that generates LaTeX behind the scenes. The "raw LaTeX editor" path uses CodeMirror directly. Both paths share the same LaTeX document model.

### LaTeX Compilation (Server-Side)

| Approach | Purpose | Why Recommended | Confidence |
|----------|---------|-----------------|------------|
| **TeX Live 2025 via Docker** | LaTeX-to-PDF compilation | Maximum compatibility with all LaTeX packages, fonts, and templates. Use `pdflatex` or `lualatex` inside a Docker container. This is the battle-tested approach — Overleaf, ShareLaTeX, and every serious LaTeX service uses TeX Live. Resume templates often use obscure packages; TeX Live Full handles them all. | HIGH |
| **`child_process.exec`** (Node.js built-in) | Invoke pdflatex from Next.js API routes | Write the .tex file to a temp directory, run `pdflatex -interaction=nonstopmode -output-directory=/tmp/output resume.tex`, read back the PDF. Simple, reliable, no npm wrapper needed. The wrappers (`node-latex`, `node-pdflatex`) add minimal value over a direct exec call. | HIGH |

**Implementation strategy:**
1. **Development:** Install TeX Live locally (`brew install --cask mactex` on macOS). Run `pdflatex` directly via `child_process`.
2. **Production:** Docker container with `texlive-full` (or a curated subset). Next.js API route writes `.tex` to tmpdir, execs `pdflatex`, returns the PDF binary.
3. **Docker image:** Base on `node:22-bookworm` + `apt-get install texlive-full` (or `texlive-latex-extra texlive-fonts-extra` for a smaller ~2GB image vs ~5GB full).

### State Management

| Library | Version | Purpose | Why Recommended | Confidence |
|---------|---------|---------|-----------------|------------|
| **Zustand** | ^5.0.x (latest 5.0.11) | Client-side state management | 3KB bundle, zero boilerplate, hook-based API. Perfect for managing: current resume document state, experience bank entries, editor mode (visual/raw), intensity level selection, and AI suggestion state. Selectors prevent unnecessary re-renders in the editor. Middleware supports persistence (localStorage) and devtools. | HIGH |

**Why not Jotai:** Jotai's atomic model excels for complex interdependent state, but Zustand's centralized store is simpler for this app's state shape (one resume, one JD, one experience bank). The team-of-one factor matters — Zustand is more intuitive to maintain.

### UI Components

| Library | Version | Purpose | Why Recommended | Confidence |
|---------|---------|---------|-----------------|------------|
| **shadcn/ui** | CLI v4 (March 2026) | Accessible component primitives | Not a dependency — components are copied into your project and fully owned. Built on Radix UI primitives (now unified `radix-ui` package) + Tailwind CSS. Provides dialogs, dropdowns, tabs, sliders (for intensity levels), file upload areas, and diff views. Five style presets available; "Vega" (New York) is the clean default. | HIGH |

### Database (Experience Bank)

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **SQLite** | via `better-sqlite3` | Local-first database for experience bank | No auth for v1, single user, no need for a database server. SQLite is a file — zero ops, zero config, instant. Stores: experience entries, resume versions, job descriptions, generated outputs. Ships with the app. | HIGH |
| **Drizzle ORM** | ^1.0.x | Type-safe database access | Code-first TypeScript schemas (no code generation step, no `prisma generate`). 7KB bundle, zero dependencies. SQL-like query builder gives full control. First-class SQLite support via `better-sqlite3` driver. When you later migrate to Postgres for multi-user, Drizzle schema changes are minimal. | HIGH |

**Why not Prisma:** Prisma's `generate` step adds friction in a fast-moving solo project. Drizzle's code-first approach means schema changes are immediately reflected in types. For a v1 with SQLite, Drizzle is the lighter, faster choice.

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **zod** | ^3.24.x | Schema validation | Validate all API inputs: uploaded PDF files, job description text, intensity level selection, experience bank entries. Use with AI SDK's `generateObject()` for structured Claude responses. |
| **react-diff-viewer-continued** | ^4.x | Side-by-side diff display | Show inline annotations and suggested changes between original and AI-modified resume. |
| **react-pdf** | ^9.x | PDF preview in browser | Render the compiled PDF output inline so users can preview without downloading. Built on PDF.js. |
| **nanoid** | ^5.x | ID generation | Generate unique IDs for experience bank entries, resume versions, and compilation jobs. Smaller and faster than uuid. |
| **date-fns** | ^4.x | Date formatting | Format timestamps for resume versions, "last edited" displays. Tree-shakeable unlike moment.js. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| **Turbopack** | Bundler (dev + build) | Default in Next.js 16. No config needed. Rust-based, caches at function level. |
| **Biome** | Linter + formatter | Single tool replaces ESLint + Prettier. 25x faster than ESLint. Opinionated defaults reduce config bikeshedding. Install: `npm i -D @biomejs/biome`. |
| **Vitest** | Unit + integration tests | Vite-native, ESM-first, compatible with Jest API. Use for testing Claude prompt construction, LaTeX template generation, PDF parsing logic. |
| **Docker** | LaTeX compilation environment | Required for production LaTeX compilation. Also useful for local development parity. |
| **pnpm** | Package manager | Faster installs, strict dependency resolution (no phantom deps), disk-efficient via content-addressable store. |

## Installation

```bash
# Create Next.js 16 project
pnpm create next-app@latest resume-forge --typescript --tailwind --app --turbopack

# Core dependencies
pnpm add @anthropic-ai/sdk ai @ai-sdk/anthropic zustand drizzle-orm better-sqlite3 zod

# PDF parsing
pnpm add pdf-parse

# UI components (shadcn copies files, not a runtime dep)
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add button dialog tabs slider input textarea card badge separator tooltip dropdown-menu

# CodeMirror (LaTeX editor)
pnpm add codemirror @codemirror/lang-javascript @codemirror/state @codemirror/view codemirror-lang-latex

# PDF preview
pnpm add react-pdf

# Diff viewer
pnpm add react-diff-viewer-continued

# Utilities
pnpm add nanoid date-fns

# Dev dependencies
pnpm add -D @biomejs/biome vitest @types/better-sqlite3 drizzle-kit @types/pdf-parse
```

```bash
# LaTeX (local development - macOS)
brew install --cask mactex
# or minimal: brew install basictex && sudo tlmgr install collection-latexextra collection-fontsextra

# LaTeX (Docker - production)
# See Dockerfile in project root
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| **pdf-parse v2** | **unpdf** | If deploying to edge/serverless runtimes where pdf-parse has issues. unpdf's serverless PDF.js build is optimized for Cloudflare Workers and Vercel Edge. |
| **pdf-parse v2** | **pdf-text-extract (Poppler)** | If you encounter resume PDFs with complex layouts, rotated text, or unusual encodings that JavaScript parsers mishandle. Poppler's C++ engine handles edge cases better but requires system binary. |
| **TeX Live + Docker** | **Tectonic (via node-latex-compiler)** | If you want zero-config LaTeX with auto-package downloads and smaller Docker images (~50s build vs 5min). Trade-off: Tectonic is XeTeX-based, and XeTeX is no longer actively maintained by the LaTeX team. Some pdflatex packages won't work. |
| **TeX Live + Docker** | **SwiftLaTeX (WASM)** | If you want client-side compilation (no server round-trip). Trade-off: AGPL license (viral), limited package support, and WASM bundle is ~20MB. Better for a v2 "live preview" feature. |
| **Zustand** | **Jotai** | If the app grows to have deeply interconnected, fine-grained reactive state (e.g., collaborative editing with CRDT). Jotai's atomic model handles complex dependency graphs with fewer re-renders. |
| **Drizzle ORM** | **Prisma** | If the team grows and you want a more opinionated, well-documented ORM with a GUI (Prisma Studio). Prisma 7 removed the Rust engine, so deployment is simpler now. Better for teams less comfortable with SQL. |
| **Biome** | **ESLint + Prettier** | If you need specific ESLint plugins (e.g., eslint-plugin-react-compiler) that Biome doesn't yet support. The ESLint ecosystem is larger but slower and requires more config. |
| **CodeMirror 6** | **Monaco Editor** | If you want VS Code-like features (IntelliSense, multi-cursor). Trade-off: Monaco is 5-10x larger bundle, harder to customize, and has no LaTeX language support as mature as codemirror-lang-latex. |
| **Direct @anthropic-ai/sdk** | **Vercel AI SDK only** | If you want maximum abstraction and plan to switch between AI providers frequently. Trade-off: less control over prompt engineering, token counting, and Claude-specific features like extended thinking. |
| **shadcn/ui** | **Radix UI (direct)** | If you want headless primitives without any styling opinions. shadcn/ui is Radix + Tailwind pre-styled — saves time for a solo developer. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **Next.js Pages Router** | Legacy routing system. App Router is the future, and Next.js 16 heavily optimizes for it. Pages Router gets no new features. | **App Router** (default in Next.js 16) |
| **Redux / Redux Toolkit** | Massive overkill for a single-user app. Boilerplate-heavy (actions, reducers, slices). 15KB+ bundle. | **Zustand** (3KB, zero boilerplate) |
| **moment.js** | 300KB bundle, mutable API, effectively unmaintained. The moment team recommends alternatives. | **date-fns** (tree-shakeable, immutable) |
| **Mongoose / MongoDB** | Wrong tool. No relational data modeling for experience bank relationships. Requires a running server. MongoDB Atlas adds latency and cost for zero benefit here. | **SQLite + Drizzle** (zero-ops, relational) |
| **pdf-lib** | Cannot read/parse PDFs — only creates and modifies them. Useless for extracting resume text. | **pdf-parse v2** (extraction) |
| **Overleaf integration / API** | No public API suitable for programmatic compilation. Self-hosted Overleaf requires Redis + MongoDB + Docker Compose — massive operational overhead for a single compilation endpoint. | **TeX Live + Docker** (direct pdflatex) |
| **LaTeX.js (browser rendering)** | Renders LaTeX to HTML/CSS, NOT to PDF. Output doesn't match real pdflatex. Incomplete package support. | **TeX Live pdflatex** (real PDF output) |
| **Monaco Editor** | 5-10x larger bundle than CodeMirror 6. No mature LaTeX language support. Designed for VS Code, not lightweight embeds. | **CodeMirror 6 + codemirror-lang-latex** |
| **Webpack** | Turbopack is the default in Next.js 16 and is stable. Webpack is slower and no longer the recommended path. | **Turbopack** (default, no config) |
| **node-latex / node-pdflatex** | Thin wrappers around `child_process.exec('pdflatex ...')` that add a dependency without meaningful abstraction. Last updated years ago. | **Direct `child_process.exec`** call in your API route |
| **Tectonic (for production)** | Built on XeTeX, which the LaTeX team is recommending against. Some pdflatex-only packages (common in resume templates) won't compile. The engine hasn't been actively updated. | **TeX Live with pdflatex** (broadest compatibility) |

## Stack Patterns by Variant

**If you deploy to Vercel (serverless):**
- LaTeX compilation CANNOT run in Vercel Serverless Functions (TeX Live is too large, execution timeout too short)
- Deploy a separate LaTeX compilation microservice on Railway, Fly.io, or a VPS with Docker
- Use Vercel for the Next.js frontend + API routes (Claude calls, PDF parsing)
- Use `unpdf` instead of `pdf-parse` if running on Edge Runtime

**If you deploy to a single VPS / Docker host (recommended for v1):**
- Everything runs in one Docker container: Next.js + TeX Live
- Simplest architecture, no service communication overhead
- Use `pdf-parse` v2 (no edge constraints)
- Production Dockerfile: `node:22-bookworm` base + `texlive-latex-extra texlive-fonts-extra`

**If you want live LaTeX preview (v2 feature):**
- Add SwiftLaTeX WASM for client-side compilation during editing (instant preview)
- Keep server-side TeX Live for final PDF generation (guaranteed correctness)
- Note: SwiftLaTeX is AGPL-licensed — evaluate license implications

**If you later need multi-user / auth:**
- Swap SQLite for PostgreSQL (Drizzle schema migration is minimal)
- Add NextAuth.js / Auth.js for authentication
- Add row-level security or tenant isolation in Drizzle queries

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| Next.js 16.1.x | React 19.2.x | Bundled together. Next.js 16 requires React 19. |
| Next.js 16.1.x | TypeScript 5.9.x | Fully supported. Do NOT use TS 6.0 beta yet — it's a bridge release. |
| Tailwind CSS 4.x | Next.js 16.x | First-party support via `@tailwindcss/postcss` or Vite plugin. |
| shadcn/ui CLI v4 | Tailwind 4.x + React 19 | Uses unified `radix-ui` package (Feb 2026 update). |
| Vercel AI SDK 6.x | @anthropic-ai/sdk ^0.78.0 | AI SDK's `@ai-sdk/anthropic` provider wraps the official SDK. Both can coexist. |
| Drizzle ORM 1.x | better-sqlite3 ^11.x | Use `drizzle-orm/better-sqlite3` driver. |
| CodeMirror 6.0.2 | codemirror-lang-latex (latest) | Both use Lezer parser system. Fully compatible. |
| pdf-parse 2.4.x | Node.js 20+, 22+ | v2 dropped support for Node 18 and 19. Ensure your Docker image uses Node 22. |
| React 19.2.x | Zustand 5.x | Zustand 5 has full React 19 support including concurrent features. |

## Sources

- [Next.js Blog — Next.js 16.1](https://nextjs.org/blog/next-16-1) — version, Turbopack stability, features
- [Next.js Blog — Next.js 16](https://nextjs.org/blog/next-16) — proxy.ts, React Compiler, cache components
- [npm — @anthropic-ai/sdk](https://www.npmjs.com/package/@anthropic-ai/sdk) — version 0.78.0 verified
- [npm — ai (Vercel AI SDK)](https://www.npmjs.com/package/ai) — version 6.0.116 verified
- [Vercel Blog — AI SDK 6](https://vercel.com/blog/ai-sdk-6) — Agent abstraction, unified API
- [npm — pdf-parse](https://www.npmjs.com/package/pdf-parse) — v2.4.5, TypeScript rewrite, Next.js support
- [npm — unpdf](https://www.npmjs.com/package/unpdf) — v1.4.0, serverless PDF.js build
- [GitHub — TeXlyre/codemirror-lang-latex](https://github.com/texlyre/codemirror-lang-latex) — Lezer-based LaTeX for CM6
- [npm — codemirror](https://www.npmjs.com/package/codemirror) — v6.0.2 verified
- [Tailwind CSS Blog — v4.0](https://tailwindcss.com/blog/tailwindcss-v4) — CSS-first config, performance
- [shadcn/ui Changelog](https://ui.shadcn.com/docs/changelog) — CLI v4, unified radix-ui, Base UI support
- [npm — zustand](https://www.npmjs.com/package/zustand) — v5.0.11 verified
- [Bytebase — Drizzle vs Prisma](https://www.bytebase.com/blog/drizzle-vs-prisma/) — ORM comparison, version info
- [React Blog — React 19.2](https://react.dev/blog/2025/10/01/react-19-2) — Activity component, version history
- [TypeScript Blog — Progress on TS 7](https://devblogs.microsoft.com/typescript/progress-on-typescript-7-december-2025/) — TS 5.9 stable, 6.0 beta, 7.0 native port
- [GitHub — tectonic-typesetting/tectonic](https://github.com/tectonic-typesetting/tectonic) — XeTeX base, compatibility concerns
- [GitHub — maxkratz/docker_texlive](https://github.com/maxkratz/docker_texlive) — TeX Live 2025 Docker images
- [Strapi — OpenAI SDK vs Vercel AI SDK](https://strapi.io/blog/openai-sdk-vs-vercel-ai-sdk-comparison) — streaming comparison, hybrid approach
- [npm — node-latex-compiler](https://libraries.io/npm/node-latex-compiler) — v1.0.3, Tectonic wrapper evaluation

---
*Stack research for: AI-powered resume tailoring web app (ResumeForge)*
*Researched: 2026-03-09*
