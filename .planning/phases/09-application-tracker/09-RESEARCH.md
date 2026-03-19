# Phase 9: Application Tracker - Research

**Researched:** 2026-03-19
**Domain:** Kanban board UI, drag-and-drop, CRUD with timeline, optimistic updates
**Confidence:** HIGH

## Summary

Phase 9 implements a 6-column kanban board for tracking job applications through the pipeline (Saved, Applied, Phone Screen, Onsite, Offer, Rejected). The core technical challenges are: (1) cross-container drag-and-drop with @dnd-kit, (2) a new `applications` + `application_events` database schema with Drizzle migrations, (3) a side drawer for application detail editing, and (4) a post-tailoring "Track this application?" prompt that integrates into the editor download flow.

The project already has @dnd-kit/core@6.3.1, @dnd-kit/sortable@10.0.0, and @dnd-kit/modifiers@9.0.0 installed (used in the editor for section/entry/bullet reordering). The kanban board requires a DIFFERENT usage pattern -- multiple SortableContext containers within a single DndContext, with `onDragOver` for cross-container movement and `onDragEnd` for final positioning. This is the official "MultipleContainers" pattern from @dnd-kit documentation.

The existing codebase provides strong patterns to follow: userId-scoped repositories (resume-repository, jd-repository), requireAuth() API routes, Zod validation schemas, Dialog/Sheet/DropdownMenu/Select components from shadcn (base-ui backed), optimistic CRUD with revert on failure, and Zustand stores for client state.

**Primary recommendation:** Follow the established repository + API route + Zustand store pattern. Use @dnd-kit MultipleContainers pattern with closestCorners collision detection. Use the existing Sheet component for the detail drawer. Dynamic import the kanban board (like SectionList) to avoid DndContext hydration mismatch.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Horizontal scroll with 6 equal-width columns (Trello/Linear pattern)
- Scrollable on smaller screens, all columns visible on desktop
- Column headers: name + count badge + distinct colored accent per column (green for Offer, red for Rejected, etc.)
- Cards sorted by most recently updated within each column
- Compact cards: company name, role title, match score badge, relative time since last update ("2d ago")
- Three-dot quick-action menu on cards: Edit, Delete, Open Resume, Open JD
- Active drag state: card lifts with shadow, target column gets subtle border highlight and background tint
- @dnd-kit with single DndContext wrapping all columns (NOT nested like editor)
- useDroppable for columns, SortableContext for within-column ordering
- Drop zone highlight: target column border + background tint when card hovers
- Status change persists immediately on drop (optimistic update + API call)
- Each status change creates a timeline entry with timestamp
- TWO entry points for application creation: "New Application" button on kanban + post-tailoring prompt
- Post-tailoring prompt: after PDF download, toast/banner "Track this application?" with company/role pre-filled from JD analysis, resume auto-linked
- Initial status is context-dependent: from kanban "New Application" -> Saved; from post-tailoring -> Applied
- Resume and JD links are OPTIONAL
- Card click opens right-side sliding drawer (Linear-style), kanban stays visible behind (dimmed slightly)
- Drawer content: editable company/role, status dropdown, linked resume/JD, match score, notes, dates, status timeline
- Timeline dates are editable with "Are you sure?" confirmation
- Empty kanban: 6 dimmed columns with centered overlay + "New Application" button
- Empty column: subtle dashed border with "No applications" text
- Mobile: tab bar at top to select column, swipe between, cards stack vertically, use status dropdown for cross-column moves
- Delete confirm dialog: "Delete [Company] - [Role]? This cannot be undone."

### Claude's Discretion
- Exact column accent colors
- Drawer animation/transition
- Card hover effects
- Notes field auto-save vs manual save
- Exact mobile tab bar design
- Timeline entry formatting
- API route structure (/api/applications, /api/applications/[id])

### Deferred Ideas (OUT OF SCOPE)
- rawLatex sync overhaul (resume formatting, add/remove bullets/sections) -- noted separately, not this phase
- Dashboard pipeline summary aggregating application data -- Phase 10

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| APPL-01 | User can create an application linked to a resume and JD | Schema design (applications table with resumeId/jdId foreign keys), creation dialog, post-tailoring prompt integration, Zod validation, API POST route |
| APPL-02 | User can view applications as a kanban board (Saved/Applied/Phone Screen/Onsite/Offer/Rejected) | @dnd-kit MultipleContainers pattern, column component with useDroppable, SortableContext per column, Zustand store for board state |
| APPL-03 | User can drag applications between kanban columns to update status | onDragOver for cross-container, onDragEnd for finalization, optimistic PATCH to API, DragOverlay for visual feedback, application_events table for timeline |
| APPL-04 | Application cards display company, role, match score badge, and last activity | ApplicationCard component reusing ATS badge pattern from resume-card, relative date formatting, three-dot menu |

</phase_requirements>

## Standard Stack

### Core (Already Installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @dnd-kit/core | 6.3.1 | Drag-and-drop foundation | Already in project, MultipleContainers pattern well-documented |
| @dnd-kit/sortable | 10.0.0 | Sortable items within columns | Within-column card ordering + cross-container movement |
| @dnd-kit/modifiers | 9.0.0 | Drag constraint modifiers | Restrict drag axis if needed |
| drizzle-orm | 0.45.1 | Database queries | Project standard ORM |
| drizzle-kit | 0.31.9 | Schema migrations | Project standard migration tool |
| zod | 4.3.6 | Input validation | Project standard for API schemas |
| zustand | 5.0.11 | Client state management | Project standard for UI state |
| nanoid | 5.1.6 | ID generation | Project standard for entity IDs |

### Supporting (Already Installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | 0.577.0 | Icons | Column headers, card actions, drawer icons |
| @base-ui/react | 1.2.0 | Headless UI primitives | Sheet, Dialog, Select, DropdownMenu all built on this |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @dnd-kit | @hello-pangea/dnd | Already have dnd-kit installed; switching adds dependency + migration cost |
| Zustand store | React Query / SWR | Project pattern is Zustand; adding data-fetching library increases scope |
| Custom Sheet drawer | Headless UI drawer | Sheet component already exists and works perfectly for side panels |

**Installation:** No new packages needed. All dependencies are already installed.

## Architecture Patterns

### Recommended Project Structure
```
src/
  lib/db/
    schema.ts                     # Add applications + application_events tables
    application-repository.ts     # CRUD + status update + timeline queries
    application-schema.ts         # Zod schemas for create/update/status-change
  lib/store/
    application-store.ts          # Zustand store for kanban board state
  app/api/applications/
    route.ts                      # GET (list all), POST (create)
    [id]/
      route.ts                    # GET, PUT, DELETE single application
      status/
        route.ts                  # PATCH status change (creates timeline event)
      events/
        route.ts                  # GET timeline events, PUT (edit event date)
  app/(app)/applications/
    page.tsx                      # Replace placeholder with kanban board
  components/applications/
    kanban-board.tsx              # DndContext + columns layout (dynamic import)
    kanban-column.tsx             # useDroppable column + SortableContext
    application-card.tsx          # useSortable card with company/role/score/time
    application-drawer.tsx        # Sheet-based detail panel
    create-application-dialog.tsx # Form dialog for new application
    delete-application-dialog.tsx # Confirmation dialog (same pattern as resume)
    track-application-prompt.tsx  # Post-tailoring banner/toast component
    status-timeline.tsx           # Chronological status change list
```

### Pattern 1: @dnd-kit MultipleContainers (Kanban)
**What:** Single DndContext wraps 6 column components, each with SortableContext. Cards move between columns via onDragOver + onDragEnd.
**When to use:** Cross-container sortable drag-and-drop (kanban, swim lanes).
**Key detail:** MUST use `closestCorners` collision detection (NOT `closestCenter` used in editor) for multi-container layouts.

```typescript
// Source: dnd-kit official MultipleContainers example
// https://github.com/clauderic/dnd-kit/blob/master/stories/2%20-%20Presets/Sortable/MultipleContainers.tsx

import { DndContext, closestCorners, DragOverlay, PointerSensor, KeyboardSensor, useSensors, useSensor } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import type { DragStartEvent, DragOverEvent, DragEndEvent } from '@dnd-kit/core';

// State shape: Record<ColumnId, ApplicationId[]>
type BoardState = Record<string, string[]>;

function KanbanBoard() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [columns, setColumns] = useState<BoardState>(initialColumns);
  const recentlyMovedToNewContainer = useRef(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  function findContainer(id: string): string | undefined {
    // Check if id IS a container
    if (id in columns) return id;
    // Otherwise find which container holds this item
    return Object.keys(columns).find((key) => columns[key].includes(id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeContainer = findContainer(active.id as string);
    const overContainer = findContainer(over.id as string);

    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setColumns((prev) => {
      const activeItems = [...prev[activeContainer]];
      const overItems = [...prev[overContainer]];
      const activeIndex = activeItems.indexOf(active.id as string);
      const overIndex = overItems.indexOf(over.id as string);

      let newIndex: number;
      if (over.id in prev) {
        // Dropped on a container itself
        newIndex = overItems.length;
      } else {
        const isBelowOverItem = over && active.rect.current.translated &&
          active.rect.current.translated.top > over.rect.top + over.rect.height;
        newIndex = overIndex >= 0 ? overIndex + (isBelowOverItem ? 1 : 0) : overItems.length;
      }

      recentlyMovedToNewContainer.current = true;

      return {
        ...prev,
        [activeContainer]: activeItems.filter((id) => id !== active.id),
        [overContainer]: [
          ...overItems.slice(0, newIndex),
          activeItems[activeIndex],
          ...overItems.slice(newIndex),
        ],
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) { setActiveId(null); return; }

    const activeContainer = findContainer(active.id as string);
    const overContainer = findContainer(over.id as string);

    if (activeContainer && overContainer) {
      const activeIndex = columns[activeContainer].indexOf(active.id as string);
      const overIndex = columns[overContainer].indexOf(over.id as string);

      if (activeIndex !== overIndex) {
        setColumns((prev) => ({
          ...prev,
          [overContainer]: arrayMove(prev[overContainer], activeIndex, overIndex),
        }));
      }
    }

    // Persist status change if container changed
    if (activeContainer !== overContainer) {
      persistStatusChange(active.id as string, overContainer as ApplicationStatus);
    }

    setActiveId(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={({ active }) => setActiveId(active.id as string)}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex gap-4 overflow-x-auto">
        {COLUMNS.map((col) => (
          <KanbanColumn key={col.id} id={col.id} items={columns[col.id]}>
            <SortableContext items={columns[col.id]} strategy={verticalListSortingStrategy}>
              {columns[col.id].map((appId) => (
                <ApplicationCard key={appId} id={appId} />
              ))}
            </SortableContext>
          </KanbanColumn>
        ))}
      </div>
      <DragOverlay>
        {activeId ? <ApplicationCard id={activeId} isDragOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
```

### Pattern 2: Droppable Column Wrapper
**What:** Each column uses `useDroppable` so empty columns still accept drops.
**When to use:** Kanban columns that may be empty.

```typescript
// Column wrapper ensures drops work even when column has no sortable items
import { useDroppable } from '@dnd-kit/core';

function KanbanColumn({ id, items, children }: { id: string; items: string[]; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'min-h-[200px] w-72 flex-shrink-0 rounded-lg border-2 border-dashed p-2',
        isOver && 'border-solid border-primary/50 bg-primary/5'
      )}
    >
      {children}
      {items.length === 0 && (
        <p className="py-8 text-center text-xs text-muted-foreground">No applications</p>
      )}
    </div>
  );
}
```

### Pattern 3: Optimistic Status Update with Timeline Event
**What:** On drop, immediately update UI + fire API call. API creates both status change and timeline event atomically.
**When to use:** Every status transition (drag-drop or dropdown change).

```typescript
// Optimistic update pattern matching resume-card CRUD
async function persistStatusChange(applicationId: string, newStatus: string) {
  try {
    await fetch(`/api/applications/${applicationId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
  } catch {
    // Revert to previous state on failure (full refetch)
    refreshBoard();
  }
}
```

### Pattern 4: Dynamic Import for DndContext
**What:** Dynamic import the kanban board component with `ssr: false` to avoid hydration mismatch.
**When to use:** Any component using DndContext (already established pattern in editor-panel.tsx).

```typescript
// Same pattern as editor-panel.tsx SectionList import
const KanbanBoard = dynamic(
  () => import('@/components/applications/kanban-board').then(m => ({ default: m.KanbanBoard })),
  {
    ssr: false,
    loading: () => <div className="animate-pulse h-96 rounded bg-muted" />,
  }
);
```

### Anti-Patterns to Avoid
- **Nested DndContext for kanban columns:** The editor uses nested DndContext (section-level + entry-level). The kanban MUST NOT do this -- use a SINGLE DndContext with multiple SortableContext providers. The CONTEXT.md explicitly says "NOT nested like editor."
- **closestCenter for multi-container:** The editor uses closestCenter which works for single-container vertical lists. Multi-container layouts need closestCorners to properly detect cross-column drops.
- **Missing useDroppable on columns:** If a column has zero sortable items, drops won't register unless the column itself is a droppable target.
- **DragOverlay neglect:** Without DragOverlay, the card disappears from its original position during drag. Always render a DragOverlay clone of the active card.
- **Missing recentlyMovedToNewContainer ref:** onDragOver fires rapidly during cross-container drag. Without this ref, the collision detection can bounce the item back and forth between containers.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Cross-container drag | Custom mouse event tracking | @dnd-kit MultipleContainers pattern | Accessibility (keyboard), touch support, collision detection all handled |
| Side drawer | Custom positioned div with transitions | Sheet component (already exists) | base-ui Dialog handles focus trap, backdrop, animation, portal, a11y |
| Confirmation dialogs | window.confirm() | Dialog component (already exists) | Matches existing delete-resume-dialog pattern exactly |
| Relative date formatting | Custom date math | formatRelativeDate from resume-card.tsx | Already written and tested, extract to shared util |
| ID generation | crypto.randomUUID() | nanoid | Project standard, shorter IDs, already imported everywhere |
| Form validation | Manual if/else checks | Zod schemas | Project standard for API route validation |
| Status dropdown | Custom select element | Select component (already exists) | base-ui backed, accessible, styled |

**Key insight:** Nearly every UI primitive needed for this phase already exists in the project. The work is composing existing patterns (repository, API route, Zustand store, Sheet, Dialog, DropdownMenu, Select, Badge) into new components, plus the @dnd-kit cross-container setup which is the genuinely new pattern.

## Common Pitfalls

### Pitfall 1: DndContext Hydration Mismatch
**What goes wrong:** DndContext generates auto-incrementing IDs that differ between server and client render, causing React hydration errors.
**Why it happens:** SSR renders first with one set of IDs, client renders with different IDs.
**How to avoid:** Dynamic import the kanban board component with `ssr: false` (same pattern as editor's SectionList).
**Warning signs:** Console errors about hydration mismatch, flickering on page load.

### Pitfall 2: onDragOver Infinite Re-render Loop
**What goes wrong:** Cross-container moves in onDragOver trigger state updates, which trigger re-measurement, which triggers more onDragOver events, causing a render loop.
**Why it happens:** Moving an item between containers changes the items array, causing collision detection to fire again.
**How to avoid:** Use a `recentlyMovedToNewContainer` ref (from the official MultipleContainers example) to skip redundant moves. Also use `requestAnimationFrame` to batch collision recalculations.
**Warning signs:** Browser tab freezes during drag, "too many re-renders" error.

### Pitfall 3: Empty Column Drop Target Missing
**What goes wrong:** When all cards are dragged out of a column, you can't drag cards back into it.
**Why it happens:** SortableContext with zero items has no droppable targets.
**How to avoid:** Wrap each SortableContext in a useDroppable column container. The column itself becomes the drop target when empty.
**Warning signs:** Inability to move cards to empty columns during testing.

### Pitfall 4: Status + Sort Order Atomicity
**What goes wrong:** Dragging a card to a new column updates the status, but the sort order within the new column is lost on page refresh.
**Why it happens:** Only persisting the status change, not the sort position.
**How to avoid:** Store a `sortOrder` (integer) on each application. On drop, update both `status` AND `sortOrder` for the moved card (and potentially bump sort orders of adjacent cards in the target column).
**Warning signs:** Cards jump to unexpected positions after page refresh.

### Pitfall 5: DragOverlay Missing Card Data
**What goes wrong:** The DragOverlay renders a blank or broken card during drag.
**Why it happens:** The overlay component doesn't have access to the application data that was passed to the original card.
**How to avoid:** Store the active application data (not just ID) in state during onDragStart. Pass it to the DragOverlay card component.
**Warning signs:** Empty shadow during drag, or card content disappearing when picked up.

### Pitfall 6: Race Condition on Rapid Drag-Drop
**What goes wrong:** Quickly dragging multiple cards causes API calls to overlap, leading to stale state.
**Why it happens:** Multiple optimistic updates fire before any API response returns.
**How to avoid:** Each optimistic update should be independent (no dependency on previous API response). On any failure, do a full board refetch (same pattern as resume CRUD revert).
**Warning signs:** Cards in wrong columns after rapid moves.

## Code Examples

### Database Schema (applications + application_events)
```typescript
// Source: project pattern from src/lib/db/schema.ts

export const applications = sqliteTable('applications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  companyName: text('company_name').notNull(),
  roleTitle: text('role_title').notNull(),
  status: text('status').notNull().default('saved'), // saved|applied|phone_screen|onsite|offer|rejected
  resumeId: text('resume_id'),  // optional link to resumes table
  jdId: text('jd_id'),          // optional link to job_descriptions table
  matchScore: integer('match_score'), // cached from JD analysis
  notes: text('notes'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const applicationEvents = sqliteTable('application_events', {
  id: text('id').primaryKey(),
  applicationId: text('application_id').notNull(),
  fromStatus: text('from_status'),   // null for initial creation
  toStatus: text('to_status').notNull(),
  occurredAt: text('occurred_at').notNull(), // editable by user
  createdAt: text('created_at').notNull(),   // immutable system timestamp
});
```

### Repository Pattern
```typescript
// Source: follows resume-repository.ts pattern exactly

export const applicationRepository = {
  async findAllByUser(userId: string): Promise<ApplicationRow[]> {
    const db = getDb();
    return db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId))
      .orderBy(applications.status, desc(applications.updatedAt));
  },

  async updateStatus(
    userId: string,
    id: string,
    newStatus: string,
    sortOrder: number
  ): Promise<ApplicationRow | null> {
    const existing = await this.findById(userId, id);
    if (!existing) return null;

    const db = getDb();
    const now = new Date().toISOString();

    // Update application status + sort order
    await db.update(applications)
      .set({ status: newStatus, sortOrder, updatedAt: now })
      .where(eq(applications.id, id));

    // Create timeline event
    await db.insert(applicationEvents).values({
      id: nanoid(),
      applicationId: id,
      fromStatus: existing.status,
      toStatus: newStatus,
      occurredAt: now,
      createdAt: now,
    });

    return this.findById(userId, id);
  },
};
```

### API Route Pattern
```typescript
// Source: follows src/app/api/resumes/route.ts pattern exactly

export async function PATCH(request: Request, context: RouteContext) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;
  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const updated = await applicationRepository.updateStatus(
    userId, id, parsed.data.status, parsed.data.sortOrder
  );

  if (!updated) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  return NextResponse.json(updated);
}
```

### Zustand Store for Board State
```typescript
// Source: follows resume-store.ts and editor-tabs-store.ts patterns

interface ApplicationStoreState {
  applications: ApplicationRow[];
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  drawerOpen: boolean;
  // Actions
  fetchApplications: () => Promise<void>;
  createApplication: (input: CreateApplicationInput) => Promise<void>;
  updateApplication: (id: string, updates: Partial<ApplicationRow>) => void;
  deleteApplication: (id: string) => Promise<void>;
  moveApplication: (id: string, toStatus: string, sortOrder: number) => void;
  openDrawer: (id: string) => void;
  closeDrawer: () => void;
}
```

### Post-Tailoring Prompt Integration
```typescript
// Integration point: src/components/editor/preview-toolbar.tsx
// After handleDownload(), show a prompt if there's a linked JD with company/role

const handleDownload = () => {
  if (!pdfUrl) return;
  const link = document.createElement('a');
  link.href = pdfUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // NEW: Show "Track this application?" prompt
  // Only if there's a JD with company/role info available
  if (jdCompanyName && jdRoleTitle) {
    setShowTrackPrompt(true);
  }
};
```

### Application Card Component
```typescript
// Reuses patterns from resume-card.tsx: three-dot menu, ATS badge, relative date

function ApplicationCard({ application, isDragOverlay }: ApplicationCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className={cn(
        'cursor-grab active:cursor-grabbing',
        isDragOverlay && 'shadow-lg rotate-2',
        isDragging && 'opacity-50'
      )}>
        <CardHeader>
          <CardTitle className="text-sm font-medium">{application.companyName}</CardTitle>
          <CardAction>
            {/* Three-dot menu: Edit, Delete, Open Resume, Open JD */}
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">{application.roleTitle}</p>
          <div className="flex items-center justify-between mt-2">
            <MatchScoreBadge score={application.matchScore} />
            <span className="text-xs text-muted-foreground">
              {formatRelativeDate(application.updatedAt)}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| react-beautiful-dnd | @dnd-kit | 2023+ (rbd deprecated) | dnd-kit is the maintained alternative; project already uses it |
| Nested DndContext per column | Single DndContext + multiple SortableContext | Always (dnd-kit pattern) | Cross-container drag requires single context |
| Manual drag events | useSortable + useDroppable hooks | @dnd-kit v6+ | Hooks abstract away all the complexity |
| AlertDialog for confirms | Dialog (base-ui) | Project decision | base-ui doesn't have AlertDialog; use Dialog instead |

**Deprecated/outdated:**
- react-beautiful-dnd: Unmaintained, no future development planned. @dnd-kit is the standard replacement.
- window.confirm(): Not used in this project; Dialog component provides consistent styled confirmations.

## Open Questions

1. **Sort order persistence strategy**
   - What we know: Cards need stable ordering within columns that survives page refresh.
   - What's unclear: Whether to use integer sort_order (gap strategy: 100, 200, 300 with rebalancing) or fractional ordering (Figma-style).
   - Recommendation: Integer sort_order with gaps of 1000. On drop, set sortOrder to midpoint between neighbors. Rebalance when gap gets too small (< 1). Simple and proven.

2. **Match score source for application cards**
   - What we know: Match score exists in JD analysis when resume+JD are linked. APPL-04 requires showing it on cards.
   - What's unclear: Whether to cache the score on the application row or fetch it dynamically from JD analysis.
   - Recommendation: Cache `matchScore` on the applications table at creation time (from JD analysis). This avoids N+1 queries when rendering the board and stays static (the score at time of application is what matters).

3. **Notes field save behavior**
   - What we know: Drawer has a free-text notes field. This is at Claude's discretion.
   - Recommendation: Auto-save with 2s debounce (matching the editor auto-save pattern from useAutoSave hook). Show a subtle "Saving..." / "Saved" indicator in the drawer.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 + jsdom |
| Config file | `/vitest.config.ts` |
| Quick run command | `npx vitest run src/__tests__/application-*.test.ts` |
| Full suite command | `npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| APPL-01 | Create application linked to resume + JD | unit (repo) + unit (API) | `npx vitest run src/__tests__/application-repository.test.ts -t "create" -x` | Wave 0 |
| APPL-01 | Create application Zod validation | unit | `npx vitest run src/__tests__/application-api.test.ts -t "create" -x` | Wave 0 |
| APPL-02 | Kanban board renders 6 columns with cards | unit (component) | `npx vitest run src/__tests__/kanban-board.test.tsx -t "renders" -x` | Wave 0 |
| APPL-02 | Applications grouped by status | unit (repo) | `npx vitest run src/__tests__/application-repository.test.ts -t "findAll" -x` | Wave 0 |
| APPL-03 | Status change persists (API + timeline event) | unit (repo) | `npx vitest run src/__tests__/application-repository.test.ts -t "updateStatus" -x` | Wave 0 |
| APPL-03 | Status PATCH API route | unit (API) | `npx vitest run src/__tests__/application-api.test.ts -t "PATCH" -x` | Wave 0 |
| APPL-04 | Card displays company, role, score, timestamp | unit (component) | `npx vitest run src/__tests__/application-card.test.tsx -t "displays" -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/__tests__/application-*.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/application-repository.test.ts` -- covers APPL-01, APPL-02, APPL-03 (CRUD + status + timeline)
- [ ] `src/__tests__/application-api.test.ts` -- covers APPL-01, APPL-03 (API routes with mocked repo + auth)
- [ ] `src/__tests__/kanban-board.test.tsx` -- covers APPL-02 (column rendering, card placement)
- [ ] `src/__tests__/application-card.test.tsx` -- covers APPL-04 (card content display)
- [ ] `src/lib/db/application-schema.ts` -- Zod schemas needed by tests

## Sources

### Primary (HIGH confidence)
- Project codebase: `src/lib/db/schema.ts`, `src/lib/db/resume-repository.ts`, `src/app/api/resumes/route.ts` -- established patterns
- Project codebase: `src/components/editor/section-list.tsx`, `src/components/editor/sortable-section.tsx` -- existing @dnd-kit usage
- Project codebase: `src/components/ui/sheet.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/select.tsx` -- existing UI components
- [dnd-kit MultipleContainers official example](https://github.com/clauderic/dnd-kit/blob/master/stories/2%20-%20Presets/Sortable/MultipleContainers.tsx) -- canonical cross-container pattern
- [dnd-kit official docs - Sortable](https://docs.dndkit.com/presets/sortable) -- SortableContext nesting, onDragOver pattern
- [dnd-kit official docs - Droppable](https://docs.dndkit.com/api-documentation/droppable) -- useDroppable for empty containers

### Secondary (MEDIUM confidence)
- [dnd-kit GitHub Discussion #1111](https://github.com/clauderic/dnd-kit/discussions/1111) -- moving data between SortableContexts
- [dnd-kit GitHub Discussion #809](https://github.com/clauderic/dnd-kit/discussions/809) -- complex interactions guide
- [DEV Community - Building a Kanban Board with Drag and Drop in React](https://dev.to/surajondev/building-a-kanban-board-with-drag-and-drop-in-react-2pop) -- tutorial validation
- [Radzion Blog - Kanban with dnd-kit](https://radzion.com/blog/kanban/) -- additional pattern reference
- [GitHub - react-dnd-kit-tailwind-shadcn-ui](https://github.com/Georgegriff/react-dnd-kit-tailwind-shadcn-ui) -- reference implementation with shadcn

### Tertiary (LOW confidence)
- None. All findings verified against official sources or project code.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries already installed and used in the project
- Architecture: HIGH - patterns directly copied from existing project code (repository, API routes, Zustand stores, UI components)
- dnd-kit MultipleContainers: HIGH - verified against official example + multiple community implementations
- Pitfalls: HIGH - documented from official GitHub issues/discussions and project's own DndContext experience
- Schema design: MEDIUM - follows project patterns but applications+events is a new domain; sort order strategy is a judgment call

**Research date:** 2026-03-19
**Valid until:** 2026-04-19 (stable domain, no fast-moving dependencies)
