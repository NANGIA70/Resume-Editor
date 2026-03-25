# Phase 12: Resume Lineage Tree - Context

**Gathered:** 2026-03-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Non-destructive tailoring via parent/child resume graph. When tailoring runs, a child resume is created instead of modifying the original. Full interactive tree visualization shows lineage. Side-by-side diff between any two resumes with cherry-pick. Cover letter generation moves to post-tailoring so it uses the improved child resume. Application tracker links to the specific tailored resume used.

</domain>

<decisions>
## Implementation Decisions

### Tree Visualization
- Both views: card grid on /resumes (grouped children under parent) AND a dedicated /lineage full tree page
- Horizontal left-to-right tree layout (like git branch graph)
- Minimal dot + label nodes. Hover shows tooltip with details (ATS score, company/role, date) + quick actions
- Click node opens resume in editor directly. Hover for info
- Tree page is a new sidebar nav entry

### Card Grid Changes
- Grouped under parent: base resume card has expandable section showing child cards (indented/smaller)
- Collapsed by default. Tree icon with child count badge on base card
- Click to expand and see all tailored versions inline

### Tailoring → Child Flow
- Clone immediately on tailor start. If user cancels mid-tailor, delete the empty child
- Auto-naming: `{root ancestor name} — {company} {role}` (extracted from JD analysis). Root ancestor means the original base, even for child-of-child
- Auto-switch to child tab in editor. Parent tab stays open
- Child links to JD content + application tracker entry (if exists)

### Diff & Comparison
- Trigger from tree hover action ("Compare with...") OR from resume card three-dot menu
- Side-by-side panels: two resume previews with scroll sync
- Bullet-level diff with word-level highlighting within modified bullets (green=added, red=removed, amber=modified)
- Cherry-pick individual bullets between any two resumes (bidirectional)

### Cover Letter Timing
- Post-tailoring prompt: "Your resume is tailored! Generate a matching cover letter?" PLUS persistent "Generate Cover Letter" action in child's card menu and editor toolbar
- Cover letters are a separate entity with FK to resume (one resume can have multiple cover letter versions — table format, prose format, iterations)
- Smart gap disclosure: cover letter AI compares the TAILORED resume (child) against JD. Only discloses gaps that REMAIN after tailoring. If tailoring addressed a gap, it's not mentioned

### Delete/Archive Behavior
- Cannot delete a parent with children. Show warning: "This resume has N tailored versions. Delete or archive them first."
- Children (leaf nodes) can be deleted freely (existing hard-delete behavior)
- Auto-archive stale children: children linked to applications in "Rejected" or "Withdrawn" status get auto-archived after 30 days. Dimmed in tree view. Manual archive also available. Unarchive anytime

### Editor Lineage Context
- Small "Tailored from: [Parent Name]" link below the tab bar. Click to open parent in a new tab. Minimal footprint

### Application Tracker Link
- Resume badge on kanban card (hover shows resume name + ATS score, click opens resume)
- Full "Resume used" field in application detail drawer with click-to-open
- When creating application from post-tailor prompt, auto-link the child resume and JD

### Standalone JD Entity
- JDs are persisted as standalone entities in the database (not ephemeral)
- When tailoring starts, the JD is saved to the `jobDescriptions` table
- Applications link to both the tailored resume AND the JD
- Application detail drawer shows the linked JD with expandable full text
- Enables re-tailoring against the same JD later

### Claude's Discretion
- Tree visualization library choice (React Flow, D3, custom SVG)
- Diff algorithm implementation
- Archive UI treatment (how dimmed nodes look)
- Exact card grid expand/collapse animation

</decisions>

<specifics>
## Specific Ideas

- Tree should feel like a git branch graph — natural left-to-right flow showing evolution
- Card grid grouping should feel clean, not cluttered — collapsed by default, only expand when exploring
- Cherry-pick in diff view is powerful — like cherry-picking git commits between branches
- Cover letter smart gap disclosure is the key improvement — the whole point of moving CL to post-tailoring

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `resumeRepository.duplicate()`: Already clones a resume — extend to set parentResumeId
- `resumeRepository` CRUD: findAll, findById, create, update, delete — add tree queries
- Card component (`src/components/ui/card.tsx`): Base for tree nodes and grid cards
- Editor tabs store (`src/lib/store/editor-tabs-store.ts`): Tab management, extend for breadcrumb/parent link
- Application store (`src/lib/store/application-store.ts`): Kanban state, extend for resume link
- Dialog, Sheet, Tooltip components: Available for diff view, detail panels, hover info

### Established Patterns
- Zustand stores for all client state (resume, tailoring, editor tabs, application, dedup)
- SQLite + Drizzle ORM for persistence, Drizzle Kit for migrations
- Semantic tokens for dark/light mode on all UI
- Render prop pattern (NOT asChild) for base-ui components
- CSS Grid for layout-heavy components (kanban columns)
- Optimistic CRUD with revert on failure

### Integration Points
- Resumes table: add `parentResumeId`, `sourceJdId`, `archivedAt` columns (migration)
- Cover letters table: new table with FK to resume
- Applications table: add `resumeId` column
- Sidebar nav: add "Lineage" entry
- Editor page: add parent link breadcrumb, modify tailor flow to clone
- Resume list page: grouped card layout with expand/collapse
- Kanban card: add resume badge
- Application detail drawer: add "Resume used" field

</code_context>

<deferred>
## Deferred Ideas

- Resume template inheritance (child inherits parent's template, option to override) — future enhancement
- AI-powered "merge best of two children" — combine strengths of two tailored versions automatically
- Lineage analytics (which base resume produces highest ATS scores across tailored versions)

</deferred>

---

*Phase: 12-resume-lineage-tree*
*Context gathered: 2026-03-25*
