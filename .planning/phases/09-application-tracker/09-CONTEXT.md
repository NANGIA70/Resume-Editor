# Phase 9: Application Tracker - Context

**Gathered:** 2026-03-19
**Status:** Ready for planning

<domain>
## Phase Boundary

6-column kanban board for tracking job applications through the pipeline (Saved → Applied → Phone Screen → Onsite → Offer → Rejected). Includes application CRUD, drag-and-drop between columns, detail drawer, status timeline, and a post-tailoring "Track this application?" prompt. Does NOT include dashboard integration (Phase 10), analytics, or notification systems.

</domain>

<decisions>
## Implementation Decisions

### Kanban board layout
- Horizontal scroll with 6 equal-width columns (Trello/Linear pattern)
- Scrollable on smaller screens, all columns visible on desktop
- Column headers: name + count badge + distinct colored accent per column (green for Offer, red for Rejected, etc.)
- Cards sorted by most recently updated within each column

### Application cards
- Compact cards: company name, role title, match score badge, relative time since last update ("2d ago")
- Three-dot quick-action menu on cards: Edit, Delete, Open Resume, Open JD
- Active drag state: card lifts with shadow, target column gets subtle border highlight and background tint

### Drag-and-drop
- @dnd-kit with single DndContext wrapping all columns (NOT nested like editor)
- useDroppable for columns, SortableContext for within-column ordering
- Drop zone highlight: target column border + background tint when card hovers
- Status change persists immediately on drop (optimistic update + API call)
- Each status change creates a timeline entry with timestamp

### Application creation
- TWO entry points:
  1. "New Application" button on kanban → form dialog with company, role, optional resume dropdown, optional JD (paste or select saved)
  2. Post-tailoring prompt → after PDF download, toast/banner: "Track this application?" with company/role pre-filled from JD analysis, resume auto-linked
- Initial status is context-dependent: from kanban "New Application" → Saved; from post-tailoring → Applied
- Resume and JD links are OPTIONAL — user may have applied with an external resume

### Card click → side drawer
- Clicking a card opens a right-side sliding drawer (Linear-style)
- Kanban stays visible behind (dimmed slightly)
- Drawer content:
  - Company name (editable)
  - Role title (editable)
  - Status dropdown (can change status from drawer, updates kanban + timeline)
  - Linked resume (clickable → opens in /editor/[id])
  - Linked JD (clickable → shows JD content)
  - Match score (if resume + JD are linked)
  - Free-text notes field
  - Created/updated dates
  - Status timeline: chronological list of all status changes with timestamps
- Timeline dates are editable with "Are you sure?" confirmation (user may backdate: "I applied yesterday but forgot to track")

### Empty states
- Empty kanban: show 6 columns (dimmed) with centered overlay: "Start tracking your applications" + "New Application" button
- Empty column: subtle dashed border with "No applications" text

### Mobile layout
- Tab bar at top to select column (Saved, Applied, Phone Screen, etc.)
- Swipe between columns, one column visible at a time
- Cards stack vertically within each column
- Drag-and-drop still works within visible column; use status dropdown in drawer for cross-column moves on mobile

### Delete
- Confirm dialog: "Delete [Company] - [Role]? This cannot be undone." — same pattern as resume delete

### Claude's Discretion
- Exact column accent colors
- Drawer animation/transition
- Card hover effects
- Notes field auto-save vs manual save
- Exact mobile tab bar design
- Timeline entry formatting
- API route structure (/api/applications, /api/applications/[id])

</decisions>

<specifics>
## Specific Ideas

- Post-tailoring "Track this application?" prompt is key UX differentiator — reduces friction between tailoring and tracking
- Drawer should feel like Linear's issue drawer — slides from right, kanban visible behind
- Editable timeline dates with confirmation prevents accidental overwrites ("Are you sure you want to change this date?")
- Context-dependent initial status (Saved vs Applied) matches user intent at the moment of creation

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/modifiers` — already installed, used in editor for bullet/section drag
- `src/lib/db/jd-repository.ts` — JD CRUD with userId scoping, can link JDs to applications
- `src/lib/db/resume-repository.ts` — Resume CRUD with userId scoping, can link resumes to applications
- `src/components/ui/dialog.tsx` — for creation form and delete confirmation
- `src/components/ui/sheet.tsx` — could be used for the side drawer (shadcn Sheet slides from side)
- `src/components/resumes/resume-card.tsx` — three-dot menu pattern to reuse for application cards

### Established Patterns
- Optimistic CRUD with revert on failure (resume cards in Phase 8)
- userId-scoped repositories with requireAuth() in API routes
- Zustand stores for client state (editor tabs, resume store)
- Semantic tokens for light/dark mode (brand-*, success-*, destructive)

### Integration Points
- `src/app/(app)/applications/page.tsx` — currently an empty state placeholder, becomes the kanban page
- `src/lib/db/schema.ts` — needs applications table + application_events table for status timeline
- `src/app/api/` — needs application API routes
- Editor page / tailoring flow — needs post-download "Track this application?" prompt integration

</code_context>

<deferred>
## Deferred Ideas

- rawLatex sync overhaul (resume formatting, add/remove bullets/sections) — noted separately, not this phase
- Dashboard pipeline summary aggregating application data — Phase 10

</deferred>

---

*Phase: 09-application-tracker*
*Context gathered: 2026-03-19*
