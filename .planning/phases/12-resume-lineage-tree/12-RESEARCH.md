# Phase 12: Resume Lineage Tree - Research

**Researched:** 2026-03-25
**Domain:** Tree data modeling, graph visualization, diff engine, schema migration
**Confidence:** HIGH

## Summary

Phase 12 transforms the resume system from a flat list into a parent/child lineage graph. This requires schema migrations (adding `parentResumeId`, `sourceJdId`, `archivedAt` to resumes; a new `cover_letters` table), a tree visualization page, grouped card layout on `/resumes`, modifications to the tailoring flow to clone-on-tailor, a side-by-side diff view with cherry-pick, and cover letter relocation to post-tailoring.

The codebase already has every building block needed: `resumeRepository.duplicate()` for cloning, the `diff` package (jsdiff) with `computeBulletDiff` for word-level diffing, `@dnd-kit` for drag interactions, Drizzle ORM with Drizzle Kit for migrations, and Zustand stores for all client state. The primary new dependency is a tree visualization library -- React Flow with dagre layout is the recommended choice given the git-graph aesthetic requirement.

**Primary recommendation:** Use `@xyflow/react` + `@dagrejs/dagre` for the lineage tree page. Keep all other changes within the existing stack. Model the parent/child relationship as a self-referential FK on the resumes table. Extend the existing diff engine for the comparison view.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Both views: card grid on /resumes (grouped children under parent) AND a dedicated /lineage full tree page
- Horizontal left-to-right tree layout (like git branch graph)
- Minimal dot + label nodes. Hover shows tooltip with details (ATS score, company/role, date) + quick actions
- Click node opens resume in editor directly. Hover for info
- Tree page is a new sidebar nav entry
- Grouped under parent: base resume card has expandable section showing child cards (indented/smaller)
- Collapsed by default. Tree icon with child count badge on base card
- Click to expand and see all tailored versions inline
- Clone immediately on tailor start. If user cancels mid-tailor, delete the empty child
- Auto-naming: `{root ancestor name} -- {company} {role}` (extracted from JD analysis). Root ancestor means the original base, even for child-of-child
- Auto-switch to child tab in editor. Parent tab stays open
- Child links to JD content + application tracker entry (if exists)
- Trigger diff from tree hover action ("Compare with...") OR from resume card three-dot menu
- Side-by-side panels: two resume previews with scroll sync
- Bullet-level diff with word-level highlighting within modified bullets (green=added, red=removed, amber=modified)
- Cherry-pick individual bullets between any two resumes (bidirectional)
- Post-tailoring prompt: "Your resume is tailored! Generate a matching cover letter?" PLUS persistent "Generate Cover Letter" action in child's card menu and editor toolbar
- Cover letters are a separate entity with FK to resume (one resume can have multiple cover letter versions)
- Smart gap disclosure: cover letter AI compares the TAILORED resume (child) against JD. Only discloses gaps that REMAIN after tailoring
- Cannot delete a parent with children. Show warning: "This resume has N tailored versions. Delete or archive them first."
- Children (leaf nodes) can be deleted freely (existing hard-delete behavior)
- Auto-archive stale children: children linked to applications in "Rejected" or "Withdrawn" status get auto-archived after 30 days. Dimmed in tree view. Manual archive also available. Unarchive anytime
- Small "Tailored from: [Parent Name]" link below the tab bar. Click to open parent in a new tab. Minimal footprint
- Resume badge on kanban card (hover shows resume name + ATS score, click opens resume)
- Full "Resume used" field in application detail drawer with click-to-open
- When creating application from post-tailor prompt, auto-link the child resume

### Claude's Discretion
- Tree visualization library choice (React Flow, D3, custom SVG)
- Diff algorithm implementation
- Archive UI treatment (how dimmed nodes look)
- Exact card grid expand/collapse animation

### Deferred Ideas (OUT OF SCOPE)
- Resume template inheritance (child inherits parent's template, option to override)
- AI-powered "merge best of two children"
- Lineage analytics (which base resume produces highest ATS scores)
</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@xyflow/react` | ^12.10 | Tree visualization on /lineage page | MIT-licensed, React-native nodes, built-in pan/zoom/select, 460+ npm dependents |
| `@dagrejs/dagre` | ^1.1 | Automatic horizontal tree layout for React Flow | Recommended by React Flow docs for tree layouts, fast, minimal config |
| `diff` | ^8.0.3 | Word-level and line-level diffing | Already installed, already used in `src/lib/ai/diff-engine.ts` |

### Supporting (already installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `drizzle-orm` | ^0.45.1 | Schema changes, tree queries | Migration for new columns + cover_letters table |
| `zustand` | ^5.0.11 | Lineage store, comparison store | New stores for tree state and diff state |
| `lucide-react` | ^0.577 | Icons (GitBranch, GitCompare, Archive, etc.) | Tree badge, nav icon, action buttons |
| `react-resizable-panels` | ^4.7.2 | Side-by-side diff panels | Already used in editor; reuse for comparison view |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| React Flow + dagre | `react-d3-tree` | Simpler API but less interactive (no custom React node components, limited hover/click control). React Flow's custom nodes match the tooltip/quick-action requirement perfectly |
| React Flow + dagre | Custom SVG with d3-hierarchy | Full control but massive implementation effort. No built-in pan/zoom/minimap. Not justified for this use case |
| React Flow + dagre | elkjs | Over-engineered for a simple tree. Dagre is faster and simpler for left-to-right trees |

**Recommendation (Claude's Discretion -- Tree Library):** Use `@xyflow/react` + `@dagrejs/dagre`. React Flow nodes are React components, which means tooltips, hover actions, click handlers, and ATS score badges are trivially implemented as custom node components. Dagre handles the left-to-right layout with `rankdir: 'LR'`. The git-graph aesthetic maps directly to React Flow's edge styling (smoothstep/bezier edges with custom colors).

**Installation:**
```bash
npm install @xyflow/react @dagrejs/dagre
```

## Architecture Patterns

### Recommended Project Structure
```
src/
  app/(app)/lineage/
    page.tsx                    # Full tree visualization page
  app/(app)/compare/
    page.tsx                    # Side-by-side diff view (query params: ?left=id1&right=id2)
  app/api/resumes/
    [id]/
      children/route.ts         # GET children of a resume
      clone/route.ts            # POST clone for tailoring (sets parentResumeId)
    tree/route.ts               # GET full tree for user (all resumes with parent links)
  app/api/cover-letters/
    route.ts                    # POST create, GET list
    [id]/route.ts               # GET, PUT, DELETE individual
  components/
    lineage/
      lineage-tree.tsx          # React Flow wrapper with dagre layout
      tree-node.tsx             # Custom React Flow node (dot + label)
      tree-tooltip.tsx          # Hover tooltip (ATS, company, date, actions)
    resumes/
      resume-card-group.tsx     # Parent card with expandable children
      child-card.tsx            # Smaller child card variant
    compare/
      diff-panel.tsx            # Side-by-side resume comparison
      bullet-diff.tsx           # Word-level highlighted diff for a single bullet
      cherry-pick-button.tsx    # Bidirectional cherry-pick action
    editor/
      parent-breadcrumb.tsx     # "Tailored from: [Parent Name]" link
      post-tailor-prompt.tsx    # Cover letter generation prompt after tailoring
  lib/
    db/
      schema.ts                 # Add parentResumeId, sourceJdId, archivedAt to resumes; cover_letters table
      resume-repository.ts      # Add tree queries: findChildren, findTree, findAncestorChain, cloneForTailoring
      cover-letter-repository.ts # CRUD for cover letters
    store/
      lineage-store.ts          # Tree data, expanded nodes, selected comparison pair
      comparison-store.ts       # Left/right resume docs, diff results, cherry-pick state
    ai/
      diff-engine.ts            # Extend with resumeDocDiff (section-by-section, bullet-level)
```

### Pattern 1: Self-Referential FK for Parent/Child
**What:** Add `parentResumeId` column to resumes table referencing itself. Root resumes have NULL parent.
**When to use:** Any tree/hierarchy stored in a relational table.
**Example:**
```typescript
// Schema migration
export const resumes = sqliteTable('resumes', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  documentJson: text('document_json').notNull(),
  atsScore: integer('ats_score'),
  templateId: text('template_id'),
  parentResumeId: text('parent_resume_id'),  // NEW: self-ref FK
  sourceJdId: text('source_jd_id'),          // NEW: which JD triggered this child
  archivedAt: text('archived_at'),           // NEW: null = active, ISO string = archived
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
```

### Pattern 2: Tree Query via Single SELECT + Client Assembly
**What:** Fetch all user resumes in one query, assemble tree in JavaScript.
**When to use:** Small datasets (users have 5-50 resumes). Avoids recursive CTEs.
**Example:**
```typescript
// In resume-repository.ts
async findTree(userId: string): Promise<ResumeRow[]> {
  // Fetch ALL resumes, client assembles parent/child relationships
  return this.findAll(userId);
}

// Client-side tree assembly (in lineage-store.ts)
function buildTree(resumes: ResumeRow[]): TreeNode[] {
  const byId = new Map(resumes.map(r => [r.id, r]));
  const roots: TreeNode[] = [];
  const childMap = new Map<string, TreeNode[]>();

  for (const r of resumes) {
    const node: TreeNode = { ...r, children: [] };
    if (!r.parentResumeId) {
      roots.push(node);
    } else {
      const siblings = childMap.get(r.parentResumeId) || [];
      siblings.push(node);
      childMap.set(r.parentResumeId, siblings);
    }
  }

  // Attach children recursively
  function attach(node: TreeNode) {
    node.children = childMap.get(node.id) || [];
    node.children.forEach(attach);
  }
  roots.forEach(attach);
  return roots;
}
```

### Pattern 3: Clone-on-Tailor with Cleanup
**What:** When tailoring starts, immediately clone the resume as a child. If cancelled, delete the empty child.
**When to use:** Non-destructive editing pattern.
**Example:**
```typescript
// In the tailoring flow (modified tailor API or client-side)
async cloneForTailoring(
  userId: string,
  parentId: string,
  jdId: string,
  childName: string
): Promise<ResumeRow> {
  const parent = await this.findById(userId, parentId);
  if (!parent) throw new Error('Parent not found');

  return this.create(userId, {
    name: childName,
    documentJson: parent.documentJson,
    atsScore: parent.atsScore ?? undefined,
    templateId: parent.templateId ?? undefined,
    parentResumeId: parentId,
    sourceJdId: jdId,
  });
}
```

### Pattern 4: React Flow with Dagre Layout
**What:** Convert tree data to React Flow nodes/edges, auto-layout with dagre.
**When to use:** The /lineage page.
**Example:**
```typescript
import dagre from '@dagrejs/dagre';
import { Position, type Node, type Edge } from '@xyflow/react';

function layoutTree(nodes: Node[], edges: Edge[], direction = 'LR') {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 50, ranksep: 120 });

  nodes.forEach(node => {
    g.setNode(node.id, { width: 180, height: 60 });
  });
  edges.forEach(edge => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  return nodes.map(node => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: { x: pos.x - 90, y: pos.y - 30 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    };
  });
}
```

### Pattern 5: Resume Document Diff
**What:** Compare two ResumeDocument objects at bullet granularity.
**When to use:** The /compare diff view.
**Example:**
```typescript
// Extend existing diff-engine.ts
import { diffWords } from 'diff';

interface BulletComparison {
  sectionTitle: string;
  entryTitle: string;
  leftBullet: string | null;   // null if only in right
  rightBullet: string | null;  // null if only in left
  changes: WordChange[];       // word-level diff
  status: 'added' | 'removed' | 'modified' | 'unchanged';
}

function diffResumeDocuments(
  left: ResumeDocument,
  right: ResumeDocument
): BulletComparison[] {
  // Match sections by type+title, entries by title+org, bullets by ID or fuzzy match
  // Use existing computeBulletDiff for word-level changes
}
```

### Anti-Patterns to Avoid
- **Recursive SQL queries for tree:** With SQLite and small datasets, fetching all rows and assembling in JS is faster and simpler than recursive CTEs. Don't use WITH RECURSIVE.
- **Mutating parent on tailor:** The entire point is non-destructive. Never modify the parent resume's documentJson during tailoring.
- **Storing diff results:** Diffs are computed on-demand from the two documents. Don't persist diff data.
- **Deeply nested child hierarchies:** While the data model supports child-of-child, the UI should clearly show depth. Dagre handles this naturally, but auto-naming uses root ancestor (not immediate parent).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Tree layout algorithm | Custom x/y positioning | `@dagrejs/dagre` with `rankdir: 'LR'` | Edge crossing minimization, consistent spacing, handles variable tree depths |
| Graph pan/zoom/select | Custom mouse event handling | `@xyflow/react` built-in controls | Pinch zoom, keyboard nav, minimap, selection box all built-in |
| Word-level text diff | Custom string comparison | `diff` package (already installed) `diffWords()` | Handles whitespace, punctuation, unicode correctly. Already proven in codebase |
| Resizable side-by-side panels | Custom drag divider | `react-resizable-panels` (already installed) | Keyboard accessible, persists sizes, handles edge cases |
| Auto-archive scheduling | Custom setTimeout/cron | Check on fetch (lazy evaluation) | No need for background jobs. Check `archivedAt` threshold when fetching tree data |

**Key insight:** The auto-archive for stale children should be implemented as a lazy check on data fetch (check application status age when loading resumes), not as a background job. This keeps the architecture simple and stateless.

## Common Pitfalls

### Pitfall 1: Orphaned Children on Cancelled Tailoring
**What goes wrong:** User starts tailoring (child cloned), then navigates away or closes browser without completing/cancelling. Empty child persists.
**Why it happens:** No cleanup mechanism for abandoned clones.
**How to avoid:** Mark newly cloned children with a `tailoringInProgress` flag (or check if child has identical documentJson to parent and was created < 1 hour ago). Clean up on next tree fetch. Or simpler: only clone AFTER tailoring completes successfully, not at start.
**Warning signs:** Empty/identical children appearing in the tree.
**Recommendation:** Clone immediately as per user decision, but track the child ID in the tailoring store. On clearTailoring (cancel), call DELETE on the child if no changes were made.

### Pitfall 2: Delete Cascade Prevention
**What goes wrong:** User tries to delete a parent resume that has children, expecting children to be deleted too.
**Why it happens:** No FK cascade in SQLite by default; also the design deliberately prevents this.
**How to avoid:** Check for children before allowing delete. Show explicit warning with child count. Only leaf nodes (no children) can be hard-deleted.
**Warning signs:** Orphaned children with dangling parentResumeId after parent deletion.

### Pitfall 3: Root Ancestor Name Resolution
**What goes wrong:** Auto-naming uses `{root ancestor name} -- {company} {role}` but finding the root ancestor requires walking up the tree.
**Why it happens:** Self-referential FK requires traversal.
**How to avoid:** When cloning, resolve root ancestor at clone time (walk parent chain up to parentResumeId=null). For deep hierarchies (child-of-child), this is a few SQL lookups. Cache the root ancestor name in the child's metadata if needed.
**Warning signs:** Child-of-child showing intermediate parent name instead of root.

### Pitfall 4: React Flow Styling in Dark Mode
**What goes wrong:** React Flow ships with its own CSS that conflicts with dark mode semantic tokens.
**Why it happens:** React Flow uses hardcoded colors in its default theme.
**How to avoid:** Import React Flow's base CSS, then override with semantic tokens via CSS custom properties. React Flow supports theming via CSS variables.
**Warning signs:** White backgrounds or invisible edges in dark mode.

### Pitfall 5: Scroll Sync in Diff View
**What goes wrong:** Side-by-side panels scroll independently, making comparison difficult.
**Why it happens:** Two separate scroll containers have no coordination.
**How to avoid:** Use a shared scroll handler that syncs scroll position proportionally (not pixel-for-pixel, since documents may have different heights).
**Warning signs:** Comparing section 3 on left with section 1 on right.

### Pitfall 6: Schema Migration Column Ordering
**What goes wrong:** SQLite ALTER TABLE only supports ADD COLUMN. Cannot add NOT NULL columns without defaults.
**Why it happens:** SQLite limitation.
**How to avoid:** All new columns (`parentResumeId`, `sourceJdId`, `archivedAt`) are nullable, which is correct for this use case (root resumes have null parent, active resumes have null archivedAt). The cover_letters table is new, so no migration constraints.
**Warning signs:** Migration fails on "cannot add NOT NULL column".

## Code Examples

### Cover Letters Table Schema
```typescript
// New table in schema.ts
export const coverLetters = sqliteTable('cover_letters', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  resumeId: text('resume_id').notNull(),  // FK to resume that generated it
  jdId: text('jd_id'),                    // FK to JD used
  format: text('format').notNull(),        // 'table' | 'prose'
  content: text('content').notNull(),      // Structured JSON (intro, rows, gap disclosure)
  latexContent: text('latex_content'),     // Compiled LaTeX if available
  name: text('name').notNull(),            // "Cover Letter - {company} {role}"
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
```

### Extended Resume Repository Methods
```typescript
// New methods for resume-repository.ts
async findChildren(userId: string, parentId: string): Promise<ResumeRow[]> {
  const db = getDb();
  return db
    .select()
    .from(resumes)
    .where(and(eq(resumes.userId, userId), eq(resumes.parentResumeId, parentId)))
    .orderBy(desc(resumes.updatedAt)) as Promise<ResumeRow[]>;
},

async hasChildren(userId: string, id: string): Promise<boolean> {
  const children = await this.findChildren(userId, id);
  return children.length > 0;
},

async findRootAncestor(userId: string, id: string): Promise<ResumeRow | null> {
  let current = await this.findById(userId, id);
  while (current?.parentResumeId) {
    current = await this.findById(userId, current.parentResumeId);
  }
  return current;
},
```

### Custom React Flow Tree Node
```typescript
// components/lineage/tree-node.tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';

interface TreeNodeData {
  name: string;
  atsScore: number | null;
  isArchived: boolean;
  childCount: number;
}

export function TreeNode({ data }: NodeProps<TreeNodeData>) {
  return (
    <div className={cn(
      "flex items-center gap-2 rounded-lg border px-3 py-2 bg-card text-card-foreground shadow-sm",
      data.isArchived && "opacity-50"
    )}>
      <Handle type="target" position={Position.Left} className="!bg-primary" />
      <div className="h-2.5 w-2.5 rounded-full bg-primary" />
      <span className="text-sm font-medium truncate max-w-[140px]">{data.name}</span>
      {data.atsScore !== null && (
        <span className="text-xs text-muted-foreground">
          {data.atsScore}
        </span>
      )}
      <Handle type="source" position={Position.Right} className="!bg-primary" />
    </div>
  );
}
```

### Diff View with Amber for Modified
```typescript
// Extend diff-engine.ts WordChange type
// The existing type already has 'added' | 'removed' | 'unchanged'
// For the amber=modified requirement, a bullet is "modified" when it has BOTH
// added and removed segments. The bullet-level status determines the background:
// - green background: entire bullet is new (only in right doc)
// - red background: entire bullet was removed (only in left doc)
// - amber background: bullet exists in both but has word-level changes

function classifyBulletChange(changes: WordChange[]): 'added' | 'removed' | 'modified' | 'unchanged' {
  const hasAdded = changes.some(c => c.type === 'added');
  const hasRemoved = changes.some(c => c.type === 'removed');
  if (hasAdded && hasRemoved) return 'modified';
  if (hasAdded) return 'added';
  if (hasRemoved) return 'removed';
  return 'unchanged';
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `reactflow` (v11) | `@xyflow/react` (v12) | 2024 | New package name, better TypeScript, smaller bundle. Must use `@xyflow/react` not old `reactflow` |
| Dagre deprecated npm | `@dagrejs/dagre` | 2023 | Use scoped package `@dagrejs/dagre`, not old `dagre` |
| Flat resume list | Parent/child tree | Phase 12 | Resumes now have hierarchy; all queries must account for parentResumeId |

**Deprecated/outdated:**
- `reactflow` npm package: Renamed to `@xyflow/react` in v12. Do NOT install `reactflow`.
- `dagre` npm package: Unmaintained. Use `@dagrejs/dagre` (community fork, actively maintained).

## Open Questions

1. **Cherry-pick persistence model**
   - What we know: User can cherry-pick individual bullets between two resumes in diff view
   - What's unclear: Does cherry-pick modify the target resume immediately (like applying a suggestion), or does it queue changes for review?
   - Recommendation: Immediate application with undo support (consistent with existing optimistic CRUD pattern). The cherry-pick copies the bullet text to the target document and saves via auto-save.

2. **Cover letter multiple versions**
   - What we know: "One resume can have multiple cover letter versions -- table format, prose format, iterations"
   - What's unclear: How are versions presented? List under the resume? Separate page?
   - Recommendation: Show as expandable list in the resume's detail area (similar to children in card grid). Cover letter generation dialog already exists; add a "Previous Cover Letters" section.

3. **Auto-archive timing mechanism**
   - What we know: Children linked to "Rejected" or "Withdrawn" applications auto-archive after 30 days
   - What's unclear: Check timing -- on every page load? Daily? On application status change?
   - Recommendation: Lazy check on tree data fetch. When loading resumes, join with applications to check status + date. If conditions met, set archivedAt in the same request. Zero background infrastructure needed.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 |
| Config file | `vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| LIN-01 | Schema migration adds parentResumeId, sourceJdId, archivedAt columns | unit | `npx vitest run src/__tests__/lineage-schema.test.ts -t "migration" -x` | -- Wave 0 |
| LIN-02 | cloneForTailoring creates child with correct parentResumeId | unit | `npx vitest run src/__tests__/resume-repository.test.ts -t "clone" -x` | -- Wave 0 (extend existing) |
| LIN-03 | findChildren returns only direct children | unit | `npx vitest run src/__tests__/resume-repository.test.ts -t "children" -x` | -- Wave 0 (extend existing) |
| LIN-04 | findRootAncestor walks chain to root | unit | `npx vitest run src/__tests__/resume-repository.test.ts -t "ancestor" -x` | -- Wave 0 (extend existing) |
| LIN-05 | Delete parent with children is blocked | unit | `npx vitest run src/__tests__/resume-repository.test.ts -t "delete blocked" -x` | -- Wave 0 (extend existing) |
| LIN-06 | Tree assembly builds correct hierarchy from flat rows | unit | `npx vitest run src/__tests__/lineage-store.test.ts -t "buildTree" -x` | -- Wave 0 |
| LIN-07 | Diff engine produces bullet-level comparison | unit | `npx vitest run src/__tests__/diff-engine.test.ts -t "resume diff" -x` | -- Wave 0 (extend existing) |
| LIN-08 | Cover letters CRUD repository | unit | `npx vitest run src/__tests__/cover-letter-repository.test.ts -x` | -- Wave 0 |
| LIN-09 | Auto-archive marks stale children | unit | `npx vitest run src/__tests__/resume-repository.test.ts -t "archive" -x` | -- Wave 0 (extend existing) |
| LIN-10 | Tree visualization renders nodes and edges | smoke | `npx vitest run src/__tests__/lineage-tree.test.tsx -x` | -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/lineage-schema.test.ts` -- covers LIN-01 (migration validation)
- [ ] `src/__tests__/lineage-store.test.ts` -- covers LIN-06 (tree assembly)
- [ ] `src/__tests__/cover-letter-repository.test.ts` -- covers LIN-08
- [ ] `src/__tests__/lineage-tree.test.tsx` -- covers LIN-10 (smoke test for React Flow rendering)
- [ ] Extend `src/__tests__/resume-repository.test.ts` -- covers LIN-02 through LIN-05, LIN-09
- [ ] Extend `src/__tests__/diff-engine.test.ts` -- covers LIN-07

## Sources

### Primary (HIGH confidence)
- Existing codebase: `src/lib/db/schema.ts`, `src/lib/db/resume-repository.ts`, `src/lib/ai/diff-engine.ts` -- current schema and patterns
- React Flow official docs: https://reactflow.dev/examples/layout/dagre -- dagre tree layout example
- React Flow horizontal layout: https://reactflow.dev/examples/layout/horizontal
- React Flow layouting overview: https://reactflow.dev/learn/layouting/layouting

### Secondary (MEDIUM confidence)
- `@xyflow/react` npm: https://www.npmjs.com/package/@xyflow/react -- v12.10.1, latest
- `@dagrejs/dagre` -- community-maintained fork of dagre
- Drizzle ORM migration docs: https://orm.drizzle.team/docs/migrations -- ALTER TABLE ADD COLUMN for SQLite

### Tertiary (LOW confidence)
- None -- all findings verified against official sources or existing codebase

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- React Flow + dagre is officially documented pattern; all other libs already in project
- Architecture: HIGH -- self-referential FK is textbook tree modeling; all integration points are visible in existing code
- Pitfalls: HIGH -- identified from SQLite constraints, React Flow theming docs, and existing codebase patterns

**Research date:** 2026-03-25
**Valid until:** 2026-04-25 (stable domain, no fast-moving dependencies)
