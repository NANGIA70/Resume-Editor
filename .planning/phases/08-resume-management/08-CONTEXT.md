# Phase 8: Resume Management - Context

**Gathered:** 2026-03-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Migrate from single-resume Zustand/localStorage to multi-resume DB-persisted storage. Build the resume card grid at /resumes, add DOCX upload to the existing parse pipeline, implement editor tabs for switching between open resumes, and wire the editor to load/save from the database with debounced auto-save. Does NOT include the application tracker, dashboard stats, or settings page.

</domain>

<decisions>
## Implementation Decisions

### Resume card grid (/resumes page)
- Card shows: resume name, last modified date, ATS score badge
- Click card to open in editor (/editor/[id])
- Three-dot menu (top-right of card) with: Rename, Duplicate, Delete
- Delete shows confirmation dialog: "Delete [name]? This cannot be undone." with Cancel/Delete
- "New Resume" button at top of page, click opens modal/sheet with options:
  - Upload file (PDF/LaTeX/zip/DOCX)
  - Start from template (pick template)
  - Start blank
- Reuses existing upload pipeline and template selector

### Editor migration
- Route changes from /editor to /editor/[id] (dynamic segment)
- Editor loads resume from DB via API call on mount (not localStorage)
- Debounced auto-save: every change saves to DB after 2 seconds of inactivity
- Small "Saving..." / "Saved" indicator in the editor header (like Google Docs)
- Browser beforeunload warning if navigating away before auto-save completes
- Zustand store becomes an in-memory working copy (no more localStorage persist for resume data)

### localStorage migration
- On first visit to /resumes after update, check localStorage for existing resume data
- If found, auto-create a DB resume from it and clear localStorage
- Seamless migration — user sees their existing resume appear as a card

### Resume tabs
- Browser-style horizontal tab bar above the editor panels
- Each tab shows resume name + close (X) button
- Active tab highlighted
- Unlimited tabs with horizontal scroll overflow
- Closing a tab triggers immediate save then closes (no confirmation needed — data is in DB)
- Opening a second resume: from /resumes page, Cmd+Click or right-click "Open in new tab"
- Regular click on a resume card opens in the current/only tab

### DOCX upload
- Add .docx to the existing upload dropzone alongside PDF/LaTeX/zip
- Same flow: upload → parse with Claude → review structured result → accept/edit
- Consistent experience across all file formats
- Server-side: extract text from DOCX (mammoth or similar library), send to Claude for parsing

### Claude's Discretion
- Resumes DB table schema (columns, indexes)
- API endpoints design (GET/POST/PUT/DELETE for resumes)
- DOCX text extraction library choice
- Auto-save debounce implementation details
- Tab state management approach
- Card grid responsive breakpoints
- Empty state design for /resumes when no resumes exist

</decisions>

<specifics>
## Specific Ideas

- The /resumes page should use the same premium design language as the landing page (Instrument Serif headings, cards with the brand tokens)
- Auto-save indicator should be subtle — small text in the header, not a modal or toast
- Tab bar should feel like VS Code or Chrome tabs — familiar, unobtrusive
- "New Resume" modal should reuse the existing GettingStarted/ResumeDropzone components where possible

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/upload/resume-dropzone.tsx`: File upload dropzone for PDF/LaTeX/zip — extend to accept .docx
- `src/components/onboarding/getting-started.tsx`: Choice-based onboarding with upload options — reuse pattern for "New Resume" modal
- `src/components/template-selector.tsx`: Template picker — reuse in "Start from template" option
- `src/lib/store/resume-store.ts`: Zustand store with all CRUD operations — becomes the in-memory working copy
- `src/app/api/parse/route.ts`: Parse endpoint handling PDF/LaTeX/zip — extend for DOCX
- `src/lib/db/schema.ts`: Has auth tables, experience_bank, job_descriptions with userId — needs resumes table

### Established Patterns
- Drizzle ORM with better-sqlite3 for all DB operations
- Repository pattern (bank-repository.ts, jd-repository.ts) — create resume-repository.ts
- userId-scoped queries (Phase 6 pattern: every repo function takes userId as first param)
- requireAuth() on all API routes (Phase 6)
- shadcn/ui Card component for consistent styling

### Integration Points
- `src/app/(app)/resumes/page.tsx`: Currently a "Coming soon" placeholder — replace with card grid
- `src/app/(app)/editor/page.tsx`: Currently loads from Zustand localStorage — migrate to DB
- `src/proxy.ts`: /editor/[id] needs to be protected (already is via /editor prefix)
- `src/app/(app)/layout.tsx`: Sidebar already has "Resumes" nav item linking to /resumes

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 08-resume-management*
*Context gathered: 2026-03-18*
