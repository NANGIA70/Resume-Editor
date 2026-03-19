# Phase 8: Resume Management - Research

**Researched:** 2026-03-18
**Domain:** Multi-resume CRUD, DOCX parsing, DB-persisted editor with auto-save, editor tabs
**Confidence:** HIGH

## Summary

Phase 8 migrates ResumeForge from a single-resume Zustand/localStorage model to a full multi-resume DB-persisted system. This involves five major workstreams: (1) a `resumes` DB table and repository following the established Drizzle/better-sqlite3 pattern, (2) REST API endpoints mirroring the existing bank/jd pattern, (3) a `/resumes` card grid page replacing the current placeholder, (4) editor migration from `/editor` to `/editor/[id]` with debounced auto-save, and (5) DOCX upload support via mammoth.js text extraction.

The project has extremely well-established patterns from Phase 6 (auth, userId-scoped repositories, requireAuth) and Phase 7 (sidebar, theme system, semantic tokens). Every new component should follow these patterns exactly. The Zustand store remains the in-memory working copy but loses its localStorage persist for resume data -- persistence moves entirely to the DB via API calls.

**Primary recommendation:** Follow the existing repository pattern (bank-repository.ts, jd-repository.ts) exactly for resume-repository.ts. Store the full ResumeDocument as a JSON text column in SQLite. Use mammoth.js `extractRawText` for DOCX parsing. Implement auto-save via `lodash.debounce` (already installed) with a `useAutoSave` hook that watches the Zustand store and PUTs to `/api/resumes/[id]`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Card shows: resume name, last modified date, ATS score badge
- Click card to open in editor (/editor/[id])
- Three-dot menu (top-right of card) with: Rename, Duplicate, Delete
- Delete shows confirmation dialog: "Delete [name]? This cannot be undone." with Cancel/Delete
- "New Resume" button at top of page, click opens modal/sheet with options: Upload file (PDF/LaTeX/zip/DOCX), Start from template, Start blank
- Reuses existing upload pipeline and template selector
- Route changes from /editor to /editor/[id] (dynamic segment)
- Editor loads resume from DB via API call on mount (not localStorage)
- Debounced auto-save: every change saves to DB after 2 seconds of inactivity
- Small "Saving..." / "Saved" indicator in the editor header (like Google Docs)
- Browser beforeunload warning if navigating away before auto-save completes
- Zustand store becomes an in-memory working copy (no more localStorage persist for resume data)
- On first visit to /resumes after update, check localStorage for existing resume data; if found, auto-create a DB resume from it and clear localStorage
- Browser-style horizontal tab bar above the editor panels
- Each tab shows resume name + close (X) button; active tab highlighted
- Unlimited tabs with horizontal scroll overflow
- Closing a tab triggers immediate save then closes (no confirmation needed)
- Opening a second resume: from /resumes page, Cmd+Click or right-click "Open in new tab"; regular click opens in current/only tab
- Add .docx to the existing upload dropzone alongside PDF/LaTeX/zip
- Same flow: upload -> parse with Claude -> review structured result -> accept/edit
- Server-side: extract text from DOCX (mammoth or similar library), send to Claude for parsing

### Claude's Discretion
- Resumes DB table schema (columns, indexes)
- API endpoints design (GET/POST/PUT/DELETE for resumes)
- DOCX text extraction library choice
- Auto-save debounce implementation details
- Tab state management approach
- Card grid responsive breakpoints
- Empty state design for /resumes when no resumes exist

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| RESM-01 | User can view all resumes as a card grid (Resume Bank) | DB schema `resumes` table, `GET /api/resumes` endpoint, card grid component with responsive breakpoints |
| RESM-02 | User can create a new resume (upload or template) | `POST /api/resumes` endpoint, "New Resume" modal reusing GettingStarted/ResumeDropzone/TemplateSelector components, DOCX upload via mammoth.js |
| RESM-03 | User can duplicate, edit, or delete a resume from the card grid | `POST /api/resumes/[id]/duplicate`, `PUT /api/resumes/[id]`, `DELETE /api/resumes/[id]` endpoints, three-dot menu with confirmation dialog |
| RESM-04 | User can switch between open resumes via tabs in the editor | Tab bar Zustand store, `/editor/[id]` dynamic route, tab state management with Cmd+Click support |
| INPT-04 | User can upload a Word document (.docx) and have it parsed into structured data | mammoth.js `extractRawText`, extended parse API route, updated dropzone accept map |
</phase_requirements>

## Standard Stack

### Core (Already Installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| drizzle-orm | ^0.45.1 | Database ORM for resumes table | Already used for all DB tables |
| better-sqlite3 | ^12.6.2 | SQLite driver | Already the project DB |
| zustand | ^5.0.11 | In-memory resume state + tab state | Already the client state library |
| zod | ^4.3.6 | API input validation schemas | Already used for bank/jd validation |
| nanoid | ^5.1.6 | ID generation | Already used in all repositories |
| lodash.debounce | ^4.0.8 | Auto-save debounce | Already installed, used alongside lodash.throttle |
| react-dropzone | ^15.0.0 | File upload | Already used in ResumeDropzone |
| shadcn/ui | ^4.0.2 | Card, Dialog, DropdownMenu, Tabs components | Already the component library |

### New (1 package)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| mammoth | ^1.8.0 | DOCX text extraction | Server-side in parse API route |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| mammoth | docx-parser, officeparser | mammoth is the most mature, best-maintained DOCX-to-text library for Node.js; extractRawText is purpose-built for this use case |
| Separate resume_sections table | Single JSON column | JSON column is simpler, matches existing ResumeDocument type, avoids complex joins; resume data is always loaded/saved as a whole |
| zustand-debounce | lodash.debounce | lodash.debounce is already installed and the team knows it; zustand-debounce adds a dependency for no benefit |

**Installation:**
```bash
npm install mammoth
npm install --save-dev @types/mammoth  # if types exist, otherwise mammoth ships its own
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── lib/db/
│   ├── schema.ts              # Add resumes table
│   ├── resume-repository.ts   # NEW: CRUD for resumes (follows bank/jd pattern)
│   └── resume-schema.ts       # NEW: Zod validation schemas
├── lib/store/
│   ├── resume-store.ts        # MODIFY: Remove localStorage persist for document, keep as in-memory working copy
│   └── editor-tabs-store.ts   # NEW: Tab state management (openTabs, activeTabId)
├── lib/docx/
│   └── extractor.ts           # NEW: mammoth.js extractRawText wrapper
├── lib/hooks/
│   └── use-auto-save.ts       # NEW: Debounced auto-save hook
├── app/api/resumes/
│   ├── route.ts               # GET (list), POST (create)
│   └── [id]/
│       ├── route.ts           # GET, PUT, DELETE
│       └── duplicate/
│           └── route.ts       # POST (duplicate)
├── app/(app)/resumes/
│   └── page.tsx               # REPLACE: Card grid with resume management
├── app/(app)/editor/
│   ├── page.tsx               # MODIFY: Redirect to /resumes or last opened resume
│   └── [id]/
│       └── page.tsx           # NEW: Dynamic resume editor page
└── components/
    ├── resumes/
    │   ├── resume-card.tsx          # Individual resume card
    │   ├── resume-card-grid.tsx     # Card grid layout
    │   ├── new-resume-dialog.tsx    # Modal for creating new resume
    │   └── delete-resume-dialog.tsx # Confirmation dialog
    └── editor/
        ├── editor-tabs.tsx          # Tab bar component
        └── save-indicator.tsx       # "Saving..." / "Saved" indicator
```

### Pattern 1: Resume Repository (follows established bank/jd pattern)
**What:** userId-scoped CRUD operations with Drizzle ORM
**When to use:** All resume data access
**Example:**
```typescript
// src/lib/db/resume-repository.ts
// Follows exact pattern from bank-repository.ts and jd-repository.ts
import { eq, and, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { getDb } from './index';
import { resumes } from './schema';

export const resumeRepository = {
  async findAll(userId: string): Promise<ResumeRow[]> {
    const db = getDb();
    return db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(desc(resumes.updatedAt));
  },

  async findById(userId: string, id: string): Promise<ResumeRow | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, userId)));
    return rows[0] ?? null;
  },

  async create(userId: string, input: CreateResumeInput): Promise<ResumeRow> {
    const db = getDb();
    const now = new Date().toISOString();
    const id = nanoid();
    const row = { id, userId, ...input, createdAt: now, updatedAt: now };
    await db.insert(resumes).values(row);
    return row;
  },

  async update(userId: string, id: string, updates: UpdateResumeInput): Promise<ResumeRow | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;
    const now = new Date().toISOString();
    await db.update(resumes).set({ ...updates, updatedAt: now }).where(eq(resumes.id, id));
    return this.findById(userId, id);
  },

  async remove(userId: string, id: string): Promise<boolean> {
    // Hard delete (not soft-delete/archive like bank entries)
    const existing = await this.findById(userId, id);
    if (!existing) return false;
    const db = getDb();
    await db.delete(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, userId)));
    return true;
  },

  async duplicate(userId: string, id: string): Promise<ResumeRow | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;
    return this.create(userId, {
      name: `${existing.name} (Copy)`,
      documentJson: existing.documentJson,
      atsScore: existing.atsScore,
    });
  },
};
```

### Pattern 2: Resumes DB Table Schema
**What:** SQLite table storing resume metadata + full document as JSON
**When to use:** Single table for resume management
**Example:**
```typescript
// Addition to src/lib/db/schema.ts
export const resumes = sqliteTable('resumes', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id),
  name: text('name').notNull(),                          // Display name
  documentJson: text('document_json').notNull(),         // Full ResumeDocument as JSON string
  atsScore: integer('ats_score'),                        // Cached ATS score (0-100) for card display
  templateId: text('template_id'),                       // For quick filtering/display
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
```

**Why JSON column for document:** The ResumeDocument is always loaded and saved as a complete unit. It is never queried by individual fields (sections, bullets, etc.). Storing as JSON avoids a complex normalized schema with resume_sections, resume_entries, resume_bullets tables and complex joins. This matches how the Zustand store already works -- full document in, full document out.

**Index recommendation:** Add a composite index on `(userId, updatedAt)` for the card grid query (ordered by last modified).

### Pattern 3: Debounced Auto-Save Hook
**What:** Custom hook that watches Zustand state and PUTs to API after 2s of inactivity
**When to use:** In the editor page component
**Example:**
```typescript
// src/lib/hooks/use-auto-save.ts
import { useEffect, useRef, useCallback, useState } from 'react';
import debounce from 'lodash.debounce';
import { useResumeStore } from '@/lib/store/resume-store';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useAutoSave(resumeId: string) {
  const document = useResumeStore((s) => s.document);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const pendingSave = useRef(false);

  const save = useCallback(
    debounce(async (doc: ResumeDocument) => {
      pendingSave.current = true;
      setStatus('saving');
      try {
        await fetch(`/api/resumes/${resumeId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentJson: JSON.stringify(doc) }),
        });
        setStatus('saved');
        pendingSave.current = false;
      } catch {
        setStatus('error');
        pendingSave.current = false;
      }
    }, 2000),
    [resumeId]
  );

  useEffect(() => {
    save(document);
    return () => save.cancel();
  }, [document, save]);

  // beforeunload warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (pendingSave.current) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  return { status };
}
```

### Pattern 4: Tab State Management
**What:** Separate Zustand store for editor tab state (not persisted to DB)
**When to use:** Managing multiple open resumes in the editor
**Example:**
```typescript
// src/lib/store/editor-tabs-store.ts
import { create } from 'zustand';

interface EditorTab {
  id: string;       // resume ID
  name: string;     // resume name (for tab display)
  isDirty: boolean; // unsaved changes indicator
}

interface EditorTabsStore {
  tabs: EditorTab[];
  activeTabId: string | null;
  openTab: (id: string, name: string) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTabName: (id: string, name: string) => void;
  setTabDirty: (id: string, dirty: boolean) => void;
}

export const useEditorTabsStore = create<EditorTabsStore>()((set, get) => ({
  tabs: [],
  activeTabId: null,
  openTab: (id, name) => {
    const existing = get().tabs.find(t => t.id === id);
    if (existing) {
      set({ activeTabId: id });
    } else {
      set(state => ({
        tabs: [...state.tabs, { id, name, isDirty: false }],
        activeTabId: id,
      }));
    }
  },
  closeTab: (id) => {
    set(state => {
      const newTabs = state.tabs.filter(t => t.id !== id);
      const newActive = state.activeTabId === id
        ? newTabs[newTabs.length - 1]?.id ?? null
        : state.activeTabId;
      return { tabs: newTabs, activeTabId: newActive };
    });
  },
  setActiveTab: (id) => set({ activeTabId: id }),
  updateTabName: (id, name) => set(state => ({
    tabs: state.tabs.map(t => t.id === id ? { ...t, name } : t),
  })),
  setTabDirty: (id, dirty) => set(state => ({
    tabs: state.tabs.map(t => t.id === id ? { ...t, isDirty: dirty } : t),
  })),
}));
```

### Pattern 5: DOCX Text Extraction
**What:** Server-side text extraction from .docx files using mammoth.js
**When to use:** In the parse API route when file extension is .docx
**Example:**
```typescript
// src/lib/docx/extractor.ts
import mammoth from 'mammoth';

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  if (result.messages.length > 0) {
    console.warn('[docx] Extraction warnings:', result.messages);
  }
  return result.value;
}
```

### Pattern 6: Dynamic Editor Route with Async Params (Next.js 16)
**What:** `/editor/[id]` page that loads resume by ID from DB
**When to use:** The new editor page
**Example:**
```typescript
// src/app/(app)/editor/[id]/page.tsx
'use client';

import { use, useEffect, useState } from 'react';
import { useResumeStore } from '@/lib/store/resume-store';
import { EditorLayout } from '@/components/editor/editor-layout';
import { useAutoSave } from '@/lib/hooks/use-auto-save';

// Note: In Next.js 16, params is a Promise in page components
// But for 'use client' pages, we use the `use()` hook
export default function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const setDocument = useResumeStore((s) => s.setDocument);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/resumes/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('Resume not found');
        return res.json();
      })
      .then(resume => {
        setDocument(JSON.parse(resume.documentJson));
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id, setDocument]);

  const { status } = useAutoSave(id);

  if (loading) return <LoadingSkeleton />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <EditorHeader resumeId={id} saveStatus={status} />
      <EditorLayout />
    </div>
  );
}
```

### Anti-Patterns to Avoid
- **Normalizing ResumeDocument into multiple tables:** The document is always loaded/saved whole. Normalizing would create 4+ tables with complex joins for no query benefit.
- **Using localStorage persist middleware for resume data after migration:** The whole point is to move to DB. Only tab state (ephemeral) and non-resume UI prefs should stay in localStorage.
- **Saving on every keystroke:** Must debounce. Without debounce, rapid typing creates hundreds of API calls.
- **Blocking navigation on tab close:** CONTEXT.md says "no confirmation needed" because data is in DB. Closing a tab saves immediately then closes.
- **Putting tab state in the URL:** Tabs are ephemeral session state. URL only needs `/editor/[id]` for the active tab.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| DOCX text extraction | Custom XML parser for .docx (which is a zip of XML files) | mammoth.js `extractRawText` | DOCX format has dozens of XML namespaces, style inheritance, tracked changes, embedded objects; mammoth handles all edge cases |
| Debounce logic | Custom setTimeout/clearTimeout wrapper | lodash.debounce (already installed) | Handles edge cases: leading/trailing, cancel, flush, maxWait |
| Confirmation dialogs | Custom modal with state management | shadcn AlertDialog | Accessible, keyboard-navigable, follows WAI-ARIA dialog pattern |
| Dropdown menus | Custom popover + click-outside detection | shadcn DropdownMenu | Three-dot menu needs focus management, escape handling, positioning |
| Tab overflow scrolling | Custom scroll container with arrows | CSS `overflow-x: auto` + `scrollbar-width: none` with optional scroll buttons | Browser handles scroll physics; custom scroll is buggy |

**Key insight:** The project already has shadcn/ui installed with all necessary components (Card, Dialog, DropdownMenu, AlertDialog, Tabs). The "New Resume" modal and card grid are composition of existing primitives, not new component systems.

## Common Pitfalls

### Pitfall 1: Stale Zustand State During Auto-Save
**What goes wrong:** The debounced save captures a stale `document` reference from closure, saving an outdated version.
**Why it happens:** React closures capture state at render time. If debounce fires after 2s, the document may have changed.
**How to avoid:** Use `useResumeStore.getState().document` inside the debounce callback instead of the reactive `document` value, OR use `useEffect` with `document` as dependency to reset the debounce timer.
**Warning signs:** Saved data appears to "jump back" to an older state.

### Pitfall 2: Race Condition on Tab Switch
**What goes wrong:** User switches tabs while auto-save is in-flight. The save completes for tab A, but Zustand store now has tab B's document. Next auto-save writes tab B's data to tab A's API endpoint.
**Why it happens:** `resumeId` in the auto-save hook changes when tabs switch, but the in-flight save still has the old `resumeId`.
**How to avoid:** Cancel pending debounce on tab switch. Save immediately (flush) before loading new tab's data. Use an abort controller for in-flight fetches.
**Warning signs:** Resume data appears in the wrong resume after tab switching.

### Pitfall 3: localStorage Migration Timing
**What goes wrong:** Migration runs before auth check, creating a resume for the wrong user or with no user.
**Why it happens:** The localStorage check runs on client mount, but the user session may not be resolved yet.
**How to avoid:** Run migration only after auth session is confirmed. Use a `useEffect` that depends on the session state.
**Warning signs:** Orphaned resume records with wrong/null userId.

### Pitfall 4: Large JSON Column Performance
**What goes wrong:** PUT requests become slow because the entire resume document (potentially 50KB+ with rawLatex) is serialized/deserialized on every auto-save.
**Why it happens:** SQLite rewrites the entire row on UPDATE, and JSON.stringify/parse have CPU cost.
**How to avoid:** This is acceptable for single-user SQLite (sub-millisecond for 50KB). Only becomes a problem at 1MB+ documents. Monitor but don't prematurely optimize.
**Warning signs:** Auto-save taking >100ms consistently.

### Pitfall 5: Next.js 16 Async Params in Client Components
**What goes wrong:** Using `await params` in a `'use client'` component causes a compile error because client components cannot be `async`.
**Why it happens:** Next.js 16 changed `params` to be a `Promise`. Server components use `await`, but client components need `React.use()`.
**How to avoid:** Use the `use()` hook from React to unwrap the params promise in client components.
**Warning signs:** TypeScript error about `Promise<{ id: string }>` not being assignable.

### Pitfall 6: Editor Route Redirect Loop
**What goes wrong:** Old `/editor` route (without ID) causes a 404 or infinite redirect.
**Why it happens:** The old route is removed but bookmarks/links still point to it.
**How to avoid:** Keep `/editor/page.tsx` as a redirect to `/resumes` (or to the most recently edited resume).
**Warning signs:** Users hitting 404 on editor bookmarks.

## Code Examples

### Drizzle Migration for Resumes Table
```sql
-- Generated by `npx drizzle-kit generate`
CREATE TABLE `resumes` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL REFERENCES `user`(`id`),
  `name` text NOT NULL,
  `document_json` text NOT NULL,
  `ats_score` integer,
  `template_id` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);

CREATE INDEX `resumes_user_updated_idx` ON `resumes` (`user_id`, `updated_at` DESC);
```

### Resume API Routes (follows bank/jd pattern exactly)
```typescript
// src/app/api/resumes/route.ts
// GET /api/resumes - List all resumes for user
// POST /api/resumes - Create new resume
// Pattern: requireAuth() -> userId -> repository -> response

// src/app/api/resumes/[id]/route.ts
// GET /api/resumes/[id] - Get single resume (with documentJson)
// PUT /api/resumes/[id] - Update resume (auto-save target)
// DELETE /api/resumes/[id] - Hard delete resume

// src/app/api/resumes/[id]/duplicate/route.ts
// POST /api/resumes/[id]/duplicate - Duplicate resume
```

### Extended Parse Route for DOCX
```typescript
// Addition to src/app/api/parse/route.ts
// Add to SUPPORTED_EXTENSIONS:
const SUPPORTED_EXTENSIONS = ['.pdf', '.tex', '.zip', '.docx'];

// Add DOCX MIME types:
const DOCX_MIME_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

// Add DOCX handling branch in the route:
if (extension === '.docx') {
  const { extractTextFromDocx } = await import('@/lib/docx/extractor');
  textForClaude = await extractTextFromDocx(buffer);
  console.log(`[parse] DOCX extracted: ${textForClaude.length} chars`);
  // No rawLatex for DOCX uploads (same as PDF)
}
```

### Resume Card Component
```typescript
// src/components/resumes/resume-card.tsx
// Uses: Card (shadcn), DropdownMenu (shadcn), lucide icons
// Shows: name, last modified (relative via date arithmetic), ATS score badge
// Actions via three-dot DropdownMenu: Rename, Duplicate, Delete
// Click navigates to /editor/[id]
```

### Updated ResumeDropzone Accept Map
```typescript
// Extended accept map for all file types including DOCX
const ALL_ACCEPT: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'application/x-tex': ['.tex'],
  'text/x-tex': ['.tex'],
  'text/plain': ['.tex'],
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single resume in localStorage | Multi-resume in SQLite via API | This phase | Enables resume management, collaboration-ready |
| Static /editor route | Dynamic /editor/[id] route | This phase | URL-addressable resumes, tab support |
| Zustand persist for resume data | Zustand as in-memory + DB auto-save | This phase | Data durability, cross-device sync readiness |
| PDF/LaTeX/zip only upload | PDF/LaTeX/zip/DOCX upload | This phase | Covers the most common resume format |

**Deprecated/outdated:**
- `resume-forge-storage` localStorage key: Will be migrated to DB on first visit, then cleared
- `onboardingComplete` in resume store: Needs careful handling -- may need to remain in localStorage or move to user settings

## Open Questions

1. **What happens to `onboardingComplete` state?**
   - What we know: Currently persisted via Zustand localStorage. After migration, new users won't need onboarding because they go through /resumes page.
   - What's unclear: Should existing users who have completed onboarding see /resumes instead of editor?
   - Recommendation: `onboardingComplete` becomes irrelevant for new flow. The /resumes page IS the new entry point. Keep `onboardingComplete` in localStorage for backward compatibility but the editor no longer checks it -- it always shows the editor for a given resume ID.

2. **ATS score caching strategy**
   - What we know: The card grid shows ATS score badge. ATS score is computed in real-time as user edits (ANLZ-04).
   - What's unclear: When to update the cached `atsScore` column in the resumes table.
   - Recommendation: Update `atsScore` in the resumes table during auto-save (include it in the PUT payload). The analysis store already has the score; the auto-save hook can read it.

3. **Tab state persistence across page refreshes**
   - What we know: Tabs are ephemeral (CONTEXT.md says closing saves then closes).
   - What's unclear: Should open tabs survive a page refresh?
   - Recommendation: Do NOT persist tabs. On refresh, the URL `/editor/[id]` loads that single resume in a single tab. Users can re-open additional tabs from /resumes. This is simpler and avoids stale tab state.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^4.0.18 + @testing-library/react ^16.3.2 |
| Config file | vitest.config.ts |
| Quick run command | `npm test -- --reporter=verbose` |
| Full suite command | `npm test` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| RESM-01 | Resume list API returns user's resumes | unit | `npx vitest run src/__tests__/resume-api.test.ts -t "list" --reporter=verbose` | Wave 0 |
| RESM-01 | Card grid renders resume data | unit | `npx vitest run src/__tests__/resume-card.test.tsx --reporter=verbose` | Wave 0 |
| RESM-02 | Create resume via API | unit | `npx vitest run src/__tests__/resume-api.test.ts -t "create" --reporter=verbose` | Wave 0 |
| RESM-03 | Duplicate, rename, delete via API | unit | `npx vitest run src/__tests__/resume-api.test.ts -t "duplicate\|rename\|delete" --reporter=verbose` | Wave 0 |
| RESM-04 | Tab store manages open tabs | unit | `npx vitest run src/__tests__/editor-tabs.test.ts --reporter=verbose` | Wave 0 |
| INPT-04 | DOCX text extraction | unit | `npx vitest run src/__tests__/docx-extractor.test.ts --reporter=verbose` | Wave 0 |
| RESM-02/INPT-04 | Parse route handles .docx | unit | `npx vitest run src/__tests__/parse-api.test.ts -t "docx" --reporter=verbose` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test -- --reporter=verbose`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/resume-api.test.ts` -- covers RESM-01, RESM-02, RESM-03 (repository + API tests)
- [ ] `src/__tests__/resume-card.test.tsx` -- covers RESM-01 (card rendering)
- [ ] `src/__tests__/editor-tabs.test.ts` -- covers RESM-04 (tab store logic)
- [ ] `src/__tests__/docx-extractor.test.ts` -- covers INPT-04 (mammoth extraction)
- [ ] `src/__tests__/auto-save.test.ts` -- covers auto-save debounce logic
- [ ] Drizzle migration for `resumes` table -- `npx drizzle-kit generate` then `npx drizzle-kit migrate`

## Sources

### Primary (HIGH confidence)
- Project codebase: `src/lib/db/bank-repository.ts`, `src/lib/db/jd-repository.ts` -- established repository pattern
- Project codebase: `src/lib/db/schema.ts` -- existing Drizzle schema with userId columns and JSON columns
- Project codebase: `src/app/api/bank/[id]/route.ts` -- established API route pattern with RouteContext, async params
- Project codebase: `src/app/(app)/editor/page.tsx` -- current editor page to be migrated
- Project codebase: `src/components/upload/resume-dropzone.tsx` -- existing dropzone to extend
- Project codebase: `src/lib/store/resume-store.ts` -- Zustand store to modify
- [mammoth.js GitHub](https://github.com/mwilliamson/mammoth.js/) -- DOCX extraction API documentation
- [Next.js Dynamic Routes docs](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes) -- Async params in Next.js 16

### Secondary (MEDIUM confidence)
- [Zustand debounce discussion](https://github.com/pmndrs/zustand/discussions/1179) -- Auto-save patterns with Zustand subscribe
- [Drizzle ORM SQLite JSON patterns](https://orm.drizzle.team/docs/get-started-sqlite) -- JSON column storage in SQLite

### Tertiary (LOW confidence)
- None -- all patterns are well-established in the existing codebase

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- Only 1 new package (mammoth); everything else already installed
- Architecture: HIGH -- All patterns directly follow established project conventions (bank/jd repos, API routes, Zustand stores)
- Pitfalls: HIGH -- Identified from real codebase analysis (closure stale state, race conditions on tab switch, Next.js 16 async params)

**Research date:** 2026-03-18
**Valid until:** 2026-04-18 (stable -- patterns are project-internal, not dependent on fast-moving external APIs)
