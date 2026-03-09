# Phase 2 Research: Visual Editor

**Phase:** 02-visual-editor
**Requirement:** EDIT-01 (User can edit resume content through a visual editor, LaTeX hidden behind the scenes)
**Researched:** 2026-03-09
**Confidence:** HIGH

## Executive Summary

Phase 2 transforms the Phase 1 basic form + download flow into a polished split-pane editor with live PDF preview, drag-and-drop reordering, section-type-specific form components, undo/redo, and debounced compilation. The core challenge is orchestrating the editor-to-PDF feedback loop within a 2-second latency budget while maintaining a responsive editing experience.

**Key architectural decisions for planning:**
1. Use an **iframe with blob URL** for PDF preview (simpler, lighter than react-pdf for this use case)
2. Use **@dnd-kit/sortable** for drag-and-drop reordering of sections and bullets
3. Use **react-resizable-panels** (via shadcn Resizable) for the split-pane layout
4. Use **zundo** temporal middleware for undo/redo on the Zustand store
5. Use **debounced compilation** (800ms delay) with AbortController for in-flight request cancellation
6. Use **shadcn/ui** components to replace raw HTML form elements from Phase 1

---

## 1. Live PDF Preview

### The Problem

Phase 1 only offers a "Download PDF" button that compiles LaTeX server-side and triggers a browser download. Phase 2 needs an inline preview pane that updates within 2 seconds of an edit, without the user clicking a button.

### Option A: Iframe with Blob URL (RECOMMENDED)

Display the compiled PDF in an `<iframe>` element, with the `src` set to a blob URL created from the PDF response.

**How it works:**
1. User edits a field in the form
2. A debounced callback fires after 800ms of inactivity
3. The callback sends a POST to `/api/compile` with the current ResumeDocument
4. The response PDF blob is turned into a URL via `URL.createObjectURL(blob)`
5. The iframe `src` is updated; the browser's native PDF renderer displays it

**Advantages:**
- Zero additional dependencies (no react-pdf, no pdfjs-dist)
- The browser's built-in PDF viewer handles rendering, zoom, scrolling, text selection
- Minimal bundle size impact
- No SSR/worker configuration complexity
- Revoke the old blob URL on each update to prevent memory leaks

**Disadvantages:**
- Cross-browser rendering differences (Safari, Firefox, Chrome each have different PDF viewers)
- Limited programmatic control over zoom level, page scroll position
- Mobile browsers may not render PDFs inline in iframes (fallback: show a download button on mobile)
- No custom UI overlay on the PDF (e.g., annotations, highlights)

**Implementation pattern:**
```typescript
// In the preview component
const [pdfUrl, setPdfUrl] = useState<string | null>(null);

// On successful compilation:
const blob = await response.blob();
const newUrl = URL.createObjectURL(blob);

// Revoke previous URL to prevent memory leak
if (pdfUrl) URL.revokeObjectURL(pdfUrl);
setPdfUrl(newUrl);

// In the JSX:
<iframe src={pdfUrl} className="w-full h-full" title="Resume Preview" />
```

### Option B: react-pdf (wojtekmaj/react-pdf)

Use `react-pdf` to render the PDF via PDF.js on a canvas element within React components.

**How it works:** The `<Document file={pdfUrl}>` and `<Page pageNumber={1} />` components render the PDF using the PDF.js library's canvas renderer.

**Advantages:**
- Full React integration with state management
- Custom UI controls (zoom, page navigation, text layer, annotation layer)
- Consistent rendering across all browsers
- Programmatic access to text content

**Disadvantages:**
- Adds ~500KB+ to bundle (pdfjs-dist)
- Requires PDF.js worker configuration with `pdfjs.GlobalWorkerOptions.workerSrc`
- Must use `next/dynamic` with `ssr: false` to avoid server-side rendering errors (`DOMMatrix is not defined`)
- Worker version must exactly match pdfjs-dist version
- For a resume (single page), the extra complexity is not justified

### Option C: @react-pdf/renderer

Not applicable -- this library *generates* PDFs from React components. We already have a LaTeX-based PDF pipeline. Using this would mean maintaining two parallel PDF generation paths.

### Decision: Use iframe with blob URL

For a single-page resume preview where we only need to display an already-compiled PDF, the iframe approach is simpler, lighter, and sufficient. The browser's native PDF viewer provides zoom, text selection, and print. If cross-browser issues arise on mobile, fall back to a download button.

### Compilation Trigger Architecture

The preview must update within 2 seconds of an edit. The compilation pipeline timing:
- Debounce delay: **800ms** after last keystroke
- Network + server compilation: **~200-500ms** (pdflatex is fast for single-page resumes)
- Total: **~1.0-1.3 seconds** -- within the 2-second budget

```
User types --> [800ms debounce] --> POST /api/compile --> [200-500ms] --> iframe update
                                     ^                      |
                                     |                      v
                              AbortController           blob URL
                              (cancel in-flight)
```

If the user edits again during compilation, the in-flight request is aborted via `AbortController` and a new debounced cycle starts.

---

## 2. Drag-and-Drop for Reordering

### The Problem

Users need to reorder resume sections (e.g., move Education above Experience) and reorder bullet points within entries. The current Phase 1 form has no reordering capability.

### Library Comparison

| Library | Size | Maintenance | Nested Support | Accessibility |
|---------|------|-------------|----------------|---------------|
| **@dnd-kit** | ~10KB core | Active (framework-agnostic rewrite in 2025) | Nested SortableContext | Full keyboard + screen reader |
| **@hello-pangea/dnd** | ~40KB | Active fork of react-beautiful-dnd | Limited nesting | Good |
| **pragmatic-drag-and-drop** | ~15KB | Atlassian-maintained | Headless, manual nesting | Manual |

### Decision: @dnd-kit/sortable (RECOMMENDED)

**Why:**
- Modular: only install `@dnd-kit/core` + `@dnd-kit/sortable` (~10KB total)
- Built-in `SortableContext` + `useSortable` hook for list reordering
- `arrayMove()` utility simplifies state updates
- Supports nested `SortableContext` for sections containing bullet lists
- Full accessibility (keyboard, screen reader, ARIA)
- Active development with framework-agnostic rewrite

### Two-Level Reordering Architecture

**Level 1 -- Sections:** Wrap all sections in a `<SortableContext>` with `verticalListSortingStrategy`. Each section card is a draggable/droppable item. On `onDragEnd`, call `arrayMove` on the sections array and update `order` fields.

**Level 2 -- Bullets within an entry:** Each entry's bullet list is wrapped in its own nested `<SortableContext>`. Bullets can be reordered within their parent entry.

**Cross-level dragging is NOT needed** for this use case. Sections reorder among sections; bullets reorder within their entry. This means the simpler nested `SortableContext` approach works without flattening.

```
<DndContext>
  <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
    {sections.map(section => (
      <SortableSection key={section.id}>
        {section.entries.map(entry => (
          <SortableContext items={bulletIds} strategy={verticalListSortingStrategy}>
            {entry.bullets.map(bullet => (
              <SortableBullet key={bullet.id} />
            ))}
          </SortableContext>
        ))}
      </SortableSection>
    ))}
  </SortableContext>
</DndContext>
```

### Zustand Store Updates Needed

Add to `ResumeStore`:
- `reorderSections(activeId: string, overId: string)` -- uses `arrayMove` on sections array
- `reorderBullets(sectionId: string, entryId: string, activeId: string, overId: string)` -- uses `arrayMove` on bullets array
- `reorderEntries(sectionId: string, activeId: string, overId: string)` -- uses `arrayMove` on entries array

### Installation

```bash
pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/modifiers
```

---

## 3. Split-Pane Editor/Preview Layout

### The Problem

Phase 1 renders the form in a single column. Phase 2 needs a side-by-side layout: editor on the left, PDF preview on the right, with a resizable divider.

### Library: react-resizable-panels (via shadcn Resizable)

**react-resizable-panels** (by Brian Vaughn, former React core team) is the standard choice. shadcn/ui wraps it as the "Resizable" component, which means we get it styled with Tailwind CSS and integrated into the component system we will adopt in this phase.

**Key features:**
- `<PanelGroup direction="horizontal">` wraps two `<Panel>` components separated by a `<PanelResizeHandle>`
- Min/max size constraints (e.g., editor min 30%, preview min 25%)
- Collapsible panels (user can collapse preview to maximize editor, or vice versa)
- Layout persistence via `autoSaveId` prop (saves to localStorage)
- Keyboard accessible (arrow keys to resize)
- SSR-compatible (works with Next.js Server Components)

**Version:** v4.x (latest 4.7.2). Supports React 19 via peer dependency.

### Layout Design

```
+------------------------------------------+
|              Header / Toolbar             |
+--------------------+---------------------+
|                    |                      |
|   Editor Panel     | R |  Preview Panel  |
|   (scrollable)     | e |  (iframe PDF)   |
|                    | s |                  |
|   - Template sel.  | i |                  |
|   - Personal info  | z |                  |
|   - Sections       | e |                  |
|   - Drag handles   |   |                  |
|                    |   |                  |
+--------------------+---------------------+
```

- **Default split:** 55% editor / 45% preview
- **Min sizes:** Editor 30%, Preview 25%
- **Collapsible:** Preview can collapse to 0% (editor-only mode); editor can collapse to 0% (preview-only mode)
- **Responsive:** On screens < 768px, stack vertically (editor on top, preview below) or hide preview with a toggle button

### Installation

```bash
pnpm dlx shadcn@latest add resizable
```

This installs `react-resizable-panels` as a dependency and copies the shadcn wrapper components.

---

## 4. Debouncing / Throttling Compilation

### The Problem

Every edit to the form triggers a Zustand store update. Without debouncing, each keystroke would trigger a LaTeX compilation API call, overwhelming the server and degrading performance.

### Strategy: Debounced Compilation with AbortController

**Pattern:**
1. Subscribe to Zustand store changes via `useEffect` + `store.subscribe`
2. On each change, clear the existing debounce timer and set a new one (800ms)
3. When the timer fires, POST to `/api/compile`
4. If a new edit arrives while a request is in-flight, abort the previous request via `AbortController` and restart the debounce
5. On successful response, create a blob URL and update the preview iframe

**Implementation approach:**

```typescript
// In the PreviewPane component
const document = useResumeStore((s) => s.document);
const abortRef = useRef<AbortController | null>(null);

const compile = useMemo(
  () =>
    debounce(async (doc: ResumeDocument) => {
      // Abort any in-flight request
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      try {
        setCompiling(true);
        const res = await fetch('/api/compile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ document: doc }),
          signal: abortRef.current.signal,
        });

        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
          prevUrlRef.current = url;
          setPdfUrl(url);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Compilation failed');
      } finally {
        setCompiling(false);
      }
    }, 800),
  []
);

useEffect(() => {
  compile(document);
  return () => compile.cancel();
}, [document, compile]);
```

### Why 800ms?

- **Too short (200-400ms):** Rapid typists trigger multiple compilations per word. Server load increases; responses stack up.
- **800ms:** Catches natural typing pauses. Most users pause briefly between field edits. Keeps total latency under 2 seconds.
- **Too long (1500ms+):** Preview feels sluggish and disconnected from editing.

### Debounce Library

Use `lodash.debounce` (or the `use-debounce` npm package) rather than a hand-rolled implementation. Both provide `.cancel()` for cleanup on unmount.

```bash
pnpm add lodash.debounce
pnpm add -D @types/lodash.debounce
```

Or the lighter alternative:
```bash
pnpm add use-debounce
```

### Compilation Indicator

While compilation is in-flight, show a subtle loading indicator on the preview pane (e.g., a thin progress bar at the top, or a semi-transparent overlay with a spinner). This gives the user feedback that their changes are being processed.

---

## 5. Section-Type-Specific Form Components

### The Problem

Phase 1 uses a single generic form for all section types. But experience entries need title/org/dates/bullets, education needs degree/institution/GPA, skills need category/items, certifications need name/issuer/date, etc.

### Component Architecture

Create dedicated form components per section type, all reading from/writing to the same Zustand store:

| Section Type | Component | Fields | Notes |
|---|---|---|---|
| `experience` | `ExperienceEntryForm` | Title, Organization, Location, Start/End Date, Bullets | Most complex; bullets with drag-and-drop |
| `education` | `EducationEntryForm` | Degree, Institution, Location, Start/End Date, GPA, Bullets | Similar to experience but with GPA field |
| `skills` | `SkillsEntryForm` | Category name, comma-separated skill items | Already has basic support in Phase 1 |
| `projects` | `ProjectEntryForm` | Project name, URL, Technologies, Bullets | URL field, tech tags |
| `certifications` | `CertificationEntryForm` | Name, Issuer, Date, URL | Simpler -- no bullets needed |
| `awards` | `AwardEntryForm` | Name, Issuer, Date, Description | Single description, not bullets |
| `volunteer` | `VolunteerEntryForm` | Same as ExperienceEntryForm | Reuse experience layout |
| `publications` | `PublicationEntryForm` | Title, Publisher, Date, URL | Similar to certifications |
| `custom` | `CustomEntryForm` | Title, Organization, Date range, Bullets | Flexible fallback |

### Component Dispatch Pattern

```typescript
function SectionEntryForm({ section, entry }: Props) {
  switch (section.type) {
    case 'experience':
    case 'volunteer':
      return <ExperienceEntryForm section={section} entry={entry} />;
    case 'education':
      return <EducationEntryForm section={section} entry={entry} />;
    case 'skills':
      return <SkillsEntryForm section={section} entry={entry} />;
    case 'projects':
      return <ProjectEntryForm section={section} entry={entry} />;
    case 'certifications':
      return <CertificationEntryForm section={section} entry={entry} />;
    case 'awards':
      return <AwardEntryForm section={section} entry={entry} />;
    case 'publications':
      return <PublicationEntryForm section={section} entry={entry} />;
    default:
      return <CustomEntryForm section={section} entry={entry} />;
  }
}
```

### UI Components from shadcn/ui

Replace Phase 1's raw HTML inputs with shadcn/ui components:

| Phase 1 (raw HTML) | Phase 2 (shadcn/ui) | Benefit |
|---|---|---|
| `<input>` | `<Input />` | Consistent styling, focus ring, label integration |
| `<textarea>` | `<Textarea />` | Auto-resize, consistent styling |
| `<select>` | `<Select />` | Custom dropdown, keyboard nav, accessible |
| `<button>` | `<Button variant="...">` | Variants: default, secondary, destructive, ghost, outline |
| `<fieldset>` | `<Card>` + `<Collapsible>` | Collapsible sections with smooth animation |
| Section headers | `<Accordion>` items | Collapse/expand sections to reduce visual noise |

### shadcn/ui Components to Install

```bash
pnpm dlx shadcn@latest init  # If not already done
pnpm dlx shadcn@latest add button input textarea select card accordion collapsible separator badge tooltip label
```

### Section Collapsibility with Accordion

Each resume section becomes an `<AccordionItem>` within an `<Accordion type="multiple">`. This allows:
- Multiple sections open simultaneously
- Collapse all to see the section order at a glance
- Drag handles visible on the collapsed section header
- Expand to edit individual entries

---

## 6. Editor State Management Patterns

### Undo/Redo with Zundo

**Library:** `zundo` -- temporal middleware for Zustand (<700 bytes)

**How it works:** Wrap the Zustand store with `temporal` middleware. Every state change is automatically tracked. The temporal store provides `undo()`, `redo()`, `clear()`, `pause()`, and `resume()` methods.

```typescript
import { temporal } from 'zundo';

export const useResumeStore = create<ResumeStore>()(
  persist(
    temporal(
      (set) => ({
        // ... existing store definition
      }),
      {
        limit: 50,                    // Max 50 history entries
        partialize: (state) => ({     // Only track document changes
          document: state.document,
        }),
        handleSet: (handleSet) =>
          throttle<typeof handleSet>(handleSet, 500),  // Throttle history captures
      }
    ),
    { name: 'resume-forge-storage' }
  )
);

// Usage in component:
const { undo, redo, pastStates, futureStates } = useResumeStore.temporal.getState();
```

**Key configuration:**
- `limit: 50` -- prevent unbounded memory growth
- `partialize` -- only track `document` changes, not UI state (loading flags, errors)
- `handleSet` with throttle -- prevent every keystroke from creating a history entry; group rapid edits into single undo steps

### Dirty State Tracking

Track whether the document has unsaved changes (relative to last compilation or last save):

```typescript
interface ResumeStore {
  // ... existing fields
  lastCompiledAt: string | null;  // ISO timestamp of last successful compilation
  isDirty: boolean;               // True if document changed since last compile
}
```

- Set `isDirty = true` on every document mutation
- Set `isDirty = false` after successful compilation
- Show a visual indicator (dot on the preview tab, or "Unsaved changes" text) when dirty

### Middleware Order

The Zustand middleware composition order matters. The correct nesting is:

```
persist(temporal(storeDefinition))
```

This ensures:
- `temporal` wraps the base store to track history
- `persist` wraps temporal to save the current state to localStorage
- History (past/future states) is NOT persisted to localStorage (too large, not useful across sessions)

### Installation

```bash
pnpm add zundo
```

---

## 7. Project File Structure Changes

### New Files to Create

```
src/
├── components/
│   ├── editor/
│   │   ├── editor-layout.tsx           # Split-pane layout (PanelGroup)
│   │   ├── editor-panel.tsx            # Left panel: form + toolbar
│   │   ├── preview-panel.tsx           # Right panel: iframe PDF preview
│   │   ├── preview-toolbar.tsx         # Zoom, download, compile status
│   │   ├── section-list.tsx            # DnD-enabled section list
│   │   ├── sortable-section.tsx        # Single draggable section wrapper
│   │   ├── sortable-bullet.tsx         # Single draggable bullet wrapper
│   │   ├── section-entry-form.tsx      # Dispatcher component
│   │   ├── experience-entry-form.tsx   # Experience/volunteer entry form
│   │   ├── education-entry-form.tsx    # Education entry form
│   │   ├── skills-entry-form.tsx       # Skills entry form
│   │   ├── project-entry-form.tsx      # Project entry form
│   │   ├── certification-entry-form.tsx # Certification entry form
│   │   ├── custom-entry-form.tsx       # Fallback entry form
│   │   ├── metadata-form.tsx           # Personal info form (extracted from resume-form.tsx)
│   │   └── summary-form.tsx            # Summary textarea (extracted)
│   └── ui/                             # shadcn/ui components (auto-generated)
│       ├── accordion.tsx
│       ├── button.tsx
│       ├── card.tsx
│       ├── collapsible.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── resizable.tsx               # Wraps react-resizable-panels
│       ├── select.tsx
│       ├── separator.tsx
│       ├── textarea.tsx
│       └── tooltip.tsx
├── hooks/
│   └── use-debounced-compile.ts        # Custom hook for debounced compilation
├── lib/
│   └── store/
│       └── resume-store.ts             # MODIFIED: add temporal, reorder actions
└── app/
    └── page.tsx                        # MODIFIED: use editor-layout instead of raw form
```

### Files to Modify

| File | Changes |
|---|---|
| `src/lib/store/resume-store.ts` | Add `zundo` temporal middleware, `reorderSections`, `reorderEntries`, `reorderBullets` actions, dirty state tracking |
| `src/app/page.tsx` | Replace single-column layout with `EditorLayout` split-pane component |
| `src/components/resume-form.tsx` | Refactor: extract into smaller editor/* components; this file may be deleted or become a thin wrapper |
| `src/components/template-selector.tsx` | Move into editor panel toolbar area; may use shadcn Select instead of card grid |
| `package.json` | Add new dependencies |

### Files NOT Modified

| File | Reason |
|---|---|
| `src/types/resume.ts` | Data model unchanged; Phase 2 is purely UI |
| `src/lib/latex/*` | Templates and compiler unchanged |
| `src/app/api/compile/route.ts` | API endpoint unchanged; already returns PDF binary |
| `src/lib/resume/schema.ts` | Zod schema unchanged |

---

## 8. Dependency Summary

### New Dependencies

| Package | Version | Size | Purpose |
|---|---|---|---|
| `@dnd-kit/core` | latest | ~10KB | Drag-and-drop engine |
| `@dnd-kit/sortable` | latest | ~5KB | Sortable list preset |
| `@dnd-kit/modifiers` | latest | ~2KB | Axis restriction modifiers |
| `zundo` | latest | <700B | Undo/redo temporal middleware for Zustand |
| `react-resizable-panels` | ^4.x | ~15KB | Split-pane layout (installed via shadcn) |
| `lodash.debounce` | ^4.x | ~1KB | Debounce utility |
| `@types/lodash.debounce` | latest | -- | TypeScript types (dev) |

### shadcn/ui Components (copied, not dependencies)

These are source files copied into `src/components/ui/`, not npm dependencies:
- accordion, button, card, collapsible, input, label, resizable, select, separator, textarea, tooltip

### Total Bundle Impact

Estimated additional client-side JS: ~35KB gzipped (dnd-kit + react-resizable-panels + zundo + shadcn components). This is well within acceptable limits for a web application.

---

## 9. Risks and Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Compilation latency exceeds 2s budget | Users perceive preview as broken | LOW (single-page resumes compile in ~200ms) | Show loading indicator; increase debounce to 1000ms if needed |
| iframe PDF rendering differs across browsers | Inconsistent preview | MEDIUM | Test on Chrome, Firefox, Safari; fall back to react-pdf if critical |
| Mobile browsers do not render PDF in iframe | No preview on mobile | HIGH | Detect mobile viewport; show "Download Preview" button instead of iframe |
| @dnd-kit nested SortableContext edge cases | Drag artifacts, wrong drop targets | LOW | Use `restrictToVerticalAxis` modifier; test thoroughly |
| zundo + persist middleware ordering bug | History lost or corrupted | LOW | Unit test middleware composition; follow documented order |
| shadcn/ui init modifies global CSS | Breaks existing Tailwind styles | LOW | Review generated `globals.css`; merge carefully |
| react-resizable-panels v4 + React 19 peer dep | Install failure | LOW | Verify with `npm info react-resizable-panels peerDependencies` before installing |

---

## 10. Validation Architecture

This section describes how to verify that Phase 2 deliverables meet the success criteria.

### Success Criteria Verification Matrix

| Success Criterion | Verification Method | Automated? |
|---|---|---|
| SC1: User can edit all resume sections through form-based UI without seeing LaTeX | Manual walkthrough: edit every field type across all section types | Manual (E2E test possible) |
| SC2: Changes update PDF preview within 2 seconds | Performance test: timestamp edit event, measure to iframe `load` event | Semi-automated (Playwright timing assertion) |
| SC3: User can add, remove, and reorder sections and bullet points | Manual drag-and-drop test + unit tests for reorder store actions | Both |
| SC4: Editor preserves all content through save/reload cycles | Unit test: set state, reload page, assert state equality | Automated (Vitest + localStorage mock) |

### Unit Tests

**Store tests (Vitest):**
- `reorderSections` correctly updates section order and `order` fields
- `reorderEntries` correctly reorders entries within a section
- `reorderBullets` correctly reorders bullets within an entry
- `arrayMove` applied correctly for first-to-last, last-to-first, adjacent swaps
- Undo/redo: after an edit, calling `undo()` restores previous state
- Undo/redo: after undo, calling `redo()` restores the undone change
- Undo/redo: history limit (50) is respected; oldest entries are dropped
- Persist + temporal: state persists to localStorage; history does not
- Dirty state: `isDirty` becomes true after edit, false after compile

**Debounce tests (Vitest with fake timers):**
- Compilation is not triggered before debounce period expires
- Rapid edits reset the debounce timer (only one compilation per burst)
- In-flight requests are aborted when new edit arrives
- Blob URL is created on success and previous URL is revoked

### Integration Tests

**Component tests (Vitest + Testing Library):**
- `EditorLayout` renders editor panel and preview panel in a split layout
- `SectionList` renders all sections with drag handles
- Section-type dispatcher renders correct form component for each type
- `PreviewPanel` renders iframe with initial compilation on mount
- Accordion sections can be expanded/collapsed
- Template selector updates store and triggers recompilation

### E2E Tests (Playwright -- optional but recommended)

- Full editing flow: edit personal info, add a bullet, reorder a section, verify PDF preview updates
- Drag-and-drop: drag a section to a new position, verify the order changed in the preview
- Persistence: fill in data, reload page, verify data is preserved
- Responsive: resize window to mobile width, verify preview shows download button instead of iframe
- Performance: edit a field, measure time until PDF preview updates, assert < 2000ms

### Manual Testing Checklist

- [ ] Edit every metadata field (firstName, lastName, email, phone, location, linkedin, github, website, summary) and verify changes appear in PDF preview
- [ ] Add a new Experience entry with title, organization, location, dates, and bullets; verify in preview
- [ ] Add a new Education entry; verify in preview
- [ ] Add a Skills section with categories; verify in preview
- [ ] Add a Certifications entry; verify in preview
- [ ] Drag a section to reorder; verify new order in preview
- [ ] Drag a bullet to reorder within an entry; verify in preview
- [ ] Remove a section; verify it disappears from preview
- [ ] Remove an entry; verify removal in preview
- [ ] Remove a bullet; verify removal in preview
- [ ] Undo an edit (Ctrl+Z or undo button); verify state reverts
- [ ] Redo an undone edit; verify state restores
- [ ] Switch template; verify preview updates with new template
- [ ] Resize the editor/preview split pane; verify both panels resize smoothly
- [ ] Collapse the preview panel; verify editor expands to full width
- [ ] Reload the page; verify all content is preserved from localStorage
- [ ] Clear localStorage; verify app initializes with sample resume
- [ ] Test on Chrome, Firefox, Safari; verify PDF renders in iframe on each
- [ ] Test on mobile viewport; verify fallback behavior (download button or stacked layout)

---

## 11. Suggested Plan Breakdown

Based on the research above, Phase 2 naturally decomposes into the following plans:

| Plan | Name | Key Deliverables | Dependencies |
|---|---|---|---|
| 02-01 | shadcn/ui Setup + Split-Pane Layout | Initialize shadcn, install core components, create `EditorLayout` with `PanelGroup`, stub editor and preview panels | None |
| 02-02 | Live PDF Preview | `PreviewPanel` with iframe, debounced compilation hook, AbortController, loading indicator, blob URL management | 02-01 |
| 02-03 | Section-Type-Specific Forms | Extract `resume-form.tsx` into section-type components, metadata form, summary form, shadcn Input/Textarea/Select/Card | 02-01 |
| 02-04 | Drag-and-Drop Reordering | Install @dnd-kit, `SortableSection`, `SortableBullet`, reorder store actions, DndContext integration | 02-03 |
| 02-05 | Undo/Redo + Polish | Add zundo temporal middleware, dirty state, undo/redo keyboard shortcuts (Ctrl+Z/Y), responsive mobile fallback, final testing | 02-02, 02-04 |

---

## Sources

### PDF Preview
- [react-pdf (wojtekmaj) -- npm](https://www.npmjs.com/package/react-pdf)
- [react-pdf GitHub -- Display PDFs in React](https://github.com/wojtekmaj/react-pdf)
- [Building a Document Viewer with react-pdf (DEV Community)](https://dev.to/mfts/building-a-beautiful-document-viewer-with-react-pdf-666)
- [Solving PDF Preview Nightmare (Medium)](https://medium.com/swlh/solving-pdf-preview-nightmare-3f2a47f2b733)
- [Optimizing In-Browser PDF Rendering (Joyfill)](https://joyfill.io/blog/optimizing-in-browser-pdf-rendering-viewing)

### Drag-and-Drop
- [@dnd-kit Official Documentation](https://docs.dndkit.com/)
- [@dnd-kit Sortable Preset](https://docs.dndkit.com/presets/sortable)
- [Top 5 Drag-and-Drop Libraries for React in 2026 (Puck)](https://puckeditor.com/blog/top-5-drag-and-drop-libraries-for-react)
- [React + dnd-kit Tree-List Sortable (DEV Community)](https://dev.to/fupeng_wang/react-dnd-kit-implement-tree-list-drag-and-drop-sortable-225l)
- [The Ultimate DnD Toolkit for React (BrightCoding)](https://www.blog.brightcoding.dev/2025/08/21/the-ultimate-drag-and-drop-toolkit-for-react-a-deep-dive-into-dnd-kit/)

### Split-Pane Layout
- [react-resizable-panels -- npm](https://www.npmjs.com/package/react-resizable-panels)
- [react-resizable-panels GitHub](https://github.com/bvaughn/react-resizable-panels)
- [react-resizable-panels Documentation](https://react-resizable-panels.vercel.app/)
- [shadcn/ui Resizable Component](https://www.shadcn.io/ui/resizable)

### Debouncing
- [How to debounce and throttle in React (developerway.com)](https://www.developerway.com/posts/debouncing-in-react)
- [Optimizing API Calls in React: Debounce Strategies (OpenReplay)](https://blog.openreplay.com/optimizing-api-calls-react-debounce-strategies/)
- [How to Debounce and Throttle Callbacks in React (Dmitri Pavlutin)](https://dmitripavlutin.com/react-throttle-debounce/)

### Undo/Redo
- [zundo -- undo/redo middleware for Zustand (GitHub)](https://github.com/charkour/zundo)
- [zundo -- npm](https://www.npmjs.com/package/zundo)
- [zustand-travel -- High-Performance Undo/Redo (GitHub)](https://github.com/mutativejs/zustand-travel)

### shadcn/ui Components
- [shadcn/ui Components Documentation](https://ui.shadcn.com/docs/components)
- [shadcn/ui Accordion](https://ui.shadcn.com/docs/components/radix/accordion)
- [shadcn/ui Collapsible](https://ui.shadcn.com/docs/components/radix/collapsible)

---
*Phase 2 research for: ResumeForge -- Visual Editor*
*Researched: 2026-03-09*
