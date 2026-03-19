'use client';

/**
 * KanbanBoard component
 *
 * Main kanban board with drag-and-drop for the application tracker.
 * Uses @dnd-kit's MultipleContainers pattern: single DndContext wrapping
 * 6 SortableContext columns. Supports cross-column drag via onDragOver
 * and within-column reorder via onDragEnd.
 *
 * Layout:
 * - Desktop (md+): horizontal scroll with all 6 columns visible
 * - Mobile (<md): tab bar at top, one column visible at a time
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  DndContext,
  closestCorners,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useApplicationStore } from '@/lib/store/application-store';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/lib/db/schema';
import type { ApplicationRow } from '@/lib/db/application-repository';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { KanbanColumn, type ColumnSortKey } from './kanban-column';
import { ApplicationCard } from './application-card';
import { EmptyBoardOverlay } from './empty-board-overlay';
import { CreateApplicationDialog } from './create-application-dialog';
import { DeleteApplicationDialog } from './delete-application-dialog';
import { ApplicationDrawer } from './application-drawer';

/**
 * Column configuration with display names and accent colors.
 */
const COLUMN_CONFIG: {
  id: ApplicationStatus;
  name: string;
  accentColor: string;
}[] = [
  { id: 'saved', name: 'Saved', accentColor: 'bg-blue-500' },
  { id: 'applied', name: 'Applied', accentColor: 'bg-indigo-500' },
  { id: 'phone_screen', name: 'Phone Screen', accentColor: 'bg-amber-500' },
  { id: 'onsite', name: 'Onsite', accentColor: 'bg-purple-500' },
  { id: 'offer', name: 'Offer', accentColor: 'bg-green-500' },
  { id: 'rejected', name: 'Rejected', accentColor: 'bg-red-500' },
];

export function KanbanBoard() {
  const {
    applications,
    loading,
    fetchApplications,
    moveApplication,
    openDrawer,
    deleteApplication,
    getApplicationsByStatus,
  } = useApplicationStore();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeApplication, setActiveApplication] =
    useState<ApplicationRow | null>(null);
  const [activeTab, setActiveTab] = useState<ApplicationStatus>('saved');
  const recentlyMovedToNewContainer = useRef(false);

  // Per-column search and sort state
  const [columnSearches, setColumnSearches] = useState<Record<ApplicationStatus, string>>(
    () => Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, ''])) as Record<ApplicationStatus, string>
  );
  const [columnSorts, setColumnSorts] = useState<Record<ApplicationStatus, ColumnSortKey>>(
    () => Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 'recent' as ColumnSortKey])) as Record<ApplicationStatus, ColumnSortKey>
  );

  const handleSearchChange = useCallback((status: ApplicationStatus, query: string) => {
    setColumnSearches((prev) => ({ ...prev, [status]: query }));
  }, []);

  const handleSortChange = useCallback((status: ApplicationStatus, key: ColumnSortKey) => {
    setColumnSorts((prev) => ({ ...prev, [status]: key }));
  }, []);

  // CRUD dialog state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    companyName: string;
    roleTitle: string;
  } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Sensors: distance threshold prevents accidental drags on click
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor)
  );

  // Fetch applications on mount
  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Derive board state: grouped by status, sorted by sortOrder
  const boardState = useMemo(
    () => getApplicationsByStatus(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applications]
  );

  // Apply per-column search filter and sort
  const filteredBoardState = useMemo(() => {
    const result = {} as Record<ApplicationStatus, ApplicationRow[]>;

    for (const status of APPLICATION_STATUSES) {
      let apps = boardState[status];
      const query = columnSearches[status].toLowerCase().trim();

      // Filter by search query
      if (query) {
        apps = apps.filter(
          (app) =>
            app.companyName.toLowerCase().includes(query) ||
            app.roleTitle.toLowerCase().includes(query)
        );
      }

      // Sort by selected key
      const sortKey = columnSorts[status];
      apps = [...apps];
      switch (sortKey) {
        case 'recent':
          apps.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
          break;
        case 'created_newest':
          apps.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
        case 'created_oldest':
          apps.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          break;
        case 'company_asc':
          apps.sort((a, b) => a.companyName.localeCompare(b.companyName));
          break;
        case 'company_desc':
          apps.sort((a, b) => b.companyName.localeCompare(a.companyName));
          break;
        case 'role_asc':
          apps.sort((a, b) => a.roleTitle.localeCompare(b.roleTitle));
          break;
        case 'role_desc':
          apps.sort((a, b) => b.roleTitle.localeCompare(a.roleTitle));
          break;
        case 'score_high':
          apps.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
          break;
        case 'score_low':
          apps.sort((a, b) => (a.matchScore ?? 0) - (b.matchScore ?? 0));
          break;
      }

      result[status] = apps;
    }

    return result;
  }, [boardState, columnSearches, columnSorts]);

  // Build ID arrays per column for SortableContext (use full boardState for DnD)
  const columnItems = useMemo(() => {
    const items: Record<string, string[]> = {};
    for (const status of APPLICATION_STATUSES) {
      items[status] = boardState[status].map((app) => app.id);
    }
    return items;
  }, [boardState]);

  /**
   * Find which container (status column) holds a given item ID.
   * If the ID itself is a container key, return it directly.
   */
  const findContainer = useCallback(
    (id: string): ApplicationStatus | undefined => {
      // Check if id is a column ID
      if (APPLICATION_STATUSES.includes(id as ApplicationStatus)) {
        return id as ApplicationStatus;
      }
      // Find which column contains this item
      for (const status of APPLICATION_STATUSES) {
        if (columnItems[status].includes(id)) {
          return status;
        }
      }
      return undefined;
    },
    [columnItems]
  );

  // --- Drag handlers ---

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      const id = active.id as string;
      setActiveId(id);
      const app = applications.find((a) => a.id === id) ?? null;
      setActiveApplication(app);
    },
    [applications]
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over) return;

      const activeContainer = findContainer(active.id as string);
      const overContainer = findContainer(over.id as string);

      if (!activeContainer || !overContainer || activeContainer === overContainer) {
        return;
      }

      // Cross-container movement is handled optimistically via moveApplication
      // in onDragEnd. onDragOver only tracks the intent.
      recentlyMovedToNewContainer.current = true;
      requestAnimationFrame(() => {
        recentlyMovedToNewContainer.current = false;
      });
    },
    [findContainer]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);
      setActiveApplication(null);

      if (!over) return;

      const activeContainer = findContainer(active.id as string);
      const overContainer = findContainer(over.id as string);

      if (!activeContainer || !overContainer) return;

      const activeItemId = active.id as string;

      if (activeContainer === overContainer) {
        // Reorder within same column
        const items = columnItems[activeContainer];
        const oldIndex = items.indexOf(activeItemId);
        const newIndex = items.indexOf(over.id as string);

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          const reordered = arrayMove(items, oldIndex, newIndex);
          // Calculate new sortOrder based on neighbors
          const apps = boardState[activeContainer];
          const sortOrder = calculateSortOrder(reordered, activeItemId, apps);
          moveApplication(activeItemId, activeContainer, sortOrder);
        }
      } else {
        // Move to new column
        const overItems = columnItems[overContainer];
        const overIndex = overItems.indexOf(over.id as string);

        // Insert at the over position, or at end if dropping on the column itself
        const targetApps = boardState[overContainer];
        let sortOrder: number;

        if (overItems.length === 0) {
          sortOrder = 0;
        } else if (overIndex === -1 || over.id === overContainer) {
          // Dropping on the column droppable itself -- place at end
          const lastApp = targetApps[targetApps.length - 1];
          sortOrder = lastApp ? lastApp.sortOrder + 1000 : 0;
        } else {
          sortOrder = calculateSortOrder(overItems, activeItemId, targetApps, overIndex);
        }

        moveApplication(activeItemId, overContainer, sortOrder);
      }
    },
    [findContainer, columnItems, boardState, moveApplication]
  );

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
    setActiveApplication(null);
  }, []);

  // --- Card action handlers ---

  const handleCardClick = useCallback(
    (id: string) => {
      openDrawer(id);
    },
    [openDrawer]
  );

  const handleEdit = useCallback(
    (id: string) => {
      openDrawer(id);
    },
    [openDrawer]
  );

  const handleDelete = useCallback(
    (id: string) => {
      const app = applications.find((a) => a.id === id);
      if (app) {
        setDeleteTarget({
          id: app.id,
          companyName: app.companyName,
          roleTitle: app.roleTitle,
        });
      }
    },
    [applications]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    await deleteApplication(deleteTarget.id);
    setDeleteLoading(false);
    setDeleteTarget(null);
  }, [deleteTarget, deleteApplication]);

  const handleOpenResume = useCallback((resumeId: string) => {
    window.open(`/editor/${resumeId}`, '_blank');
  }, []);

  const handleOpenJD = useCallback(
    (jdId: string) => {
      // Open the drawer for the application that has this JD
      const app = applications.find((a) => a.jdId === jdId);
      if (app) openDrawer(app.id);
    },
    [applications, openDrawer]
  );

  const handleNewApplication = useCallback(() => {
    setCreateDialogOpen(true);
  }, []);

  // --- Empty state ---
  const isEmpty = applications.length === 0 && !loading;

  // --- Render helpers ---

  const renderColumn = useCallback(
    (col: (typeof COLUMN_CONFIG)[number]) => {
      const filteredApps = filteredBoardState[col.id];
      const totalCount = boardState[col.id].length;
      const filteredCount = filteredApps.length;
      const isSearching = columnSearches[col.id].trim().length > 0;
      return (
        <KanbanColumn
          key={col.id}
          id={col.id}
          name={col.name}
          count={isSearching ? filteredCount : totalCount}
          accentColor={col.accentColor}
          items={columnItems[col.id]}
          searchQuery={columnSearches[col.id]}
          onSearchChange={(query) => handleSearchChange(col.id, query)}
          sortKey={columnSorts[col.id]}
          onSortChange={(key) => handleSortChange(col.id, key)}
        >
          {filteredApps.map((app) => (
            <ApplicationCard
              key={app.id}
              application={app}
              onCardClick={handleCardClick}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onOpenResume={handleOpenResume}
              onOpenJD={handleOpenJD}
            />
          ))}
        </KanbanColumn>
      );
    },
    [
      boardState,
      filteredBoardState,
      columnItems,
      columnSearches,
      columnSorts,
      handleSearchChange,
      handleSortChange,
      handleCardClick,
      handleEdit,
      handleDelete,
      handleOpenResume,
      handleOpenJD,
    ]
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Page-level "New Application" button */}
        {!isEmpty && (
          <div className="flex flex-shrink-0 items-center justify-end px-4 py-2">
            <Button size="sm" onClick={handleNewApplication}>
              <Plus className="mr-1 h-4 w-4" />
              New Application
            </Button>
          </div>
        )}

        {/* Mobile tab bar -- hidden on md+ */}
        <div className="flex border-b border-border md:hidden">
          {COLUMN_CONFIG.map((col) => {
            const isActive = col.id === activeTab;
            const isSearching = columnSearches[col.id].trim().length > 0;
            const count = isSearching ? filteredBoardState[col.id].length : boardState[col.id].length;
            return (
              <button
                key={col.id}
                onClick={() => setActiveTab(col.id)}
                className={cn(
                  'relative flex-1 py-2.5 text-xs font-medium transition-colors',
                  isActive
                    ? 'border-b-2 border-primary bg-primary/5 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span className="truncate">
                  {col.name}
                  {count > 0 && (
                    <span className="ml-1 text-[10px] opacity-60">
                      ({count})
                    </span>
                  )}
                </span>
                {/* Active accent dot */}
                {isActive && (
                  <span
                    className={cn(
                      'absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full',
                      col.accentColor
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Mobile single-column view -- hidden on md+ */}
        <div className="flex-1 p-4 md:hidden">
          {COLUMN_CONFIG.map((col) => (
            <div
              key={col.id}
              className={col.id === activeTab ? 'block' : 'hidden'}
            >
              {renderColumn(col)}
            </div>
          ))}
        </div>

        {/* Desktop horizontal scroll -- hidden below md.
             Grid with single row forces columns to match container height. */}
        <div className="hidden min-h-0 flex-1 overflow-x-auto overflow-y-hidden px-4 py-2 md:block">
          <div className="inline-grid h-full auto-cols-[18rem] grid-flow-col gap-4">
            {COLUMN_CONFIG.map((col) => renderColumn(col))}
          </div>
        </div>

        {/* Empty board overlay */}
        {isEmpty && (
          <EmptyBoardOverlay onNewApplication={handleNewApplication} />
        )}

        {/* Drag overlay: the lifted card following the cursor */}
        <DragOverlay>
          {activeApplication ? (
            <ApplicationCard
              application={activeApplication}
              isDragOverlay
            />
          ) : null}
        </DragOverlay>
      </div>

      {/* Create application dialog */}
      <CreateApplicationDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        defaultStatus="saved"
      />

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <DeleteApplicationDialog
          companyName={deleteTarget.companyName}
          roleTitle={deleteTarget.roleTitle}
          open={true}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          onConfirm={handleConfirmDelete}
          loading={deleteLoading}
        />
      )}

      {/* Application detail drawer */}
      <ApplicationDrawer />
    </DndContext>
  );
}

/**
 * Calculate sortOrder for an item at a given position within a column.
 *
 * Uses midpoint between neighbors for gap-based ordering.
 * - First item: 0
 * - Last item: previous + 1000
 * - Between two items: midpoint
 */
function calculateSortOrder(
  orderedIds: string[],
  activeId: string,
  apps: ApplicationRow[],
  insertIndex?: number
): number {
  const appMap = new Map(apps.map((a) => [a.id, a]));
  const idx = insertIndex ?? orderedIds.indexOf(activeId);

  if (idx <= 0) {
    // First position
    const next = orderedIds.find((id) => id !== activeId);
    const nextApp = next ? appMap.get(next) : undefined;
    return nextApp ? Math.max(0, nextApp.sortOrder - 1000) : 0;
  }

  if (idx >= orderedIds.length - 1) {
    // Last position
    const prevId = orderedIds[orderedIds.length - (insertIndex !== undefined ? 1 : 2)];
    const prevApp = prevId ? appMap.get(prevId) : undefined;
    return prevApp ? prevApp.sortOrder + 1000 : 0;
  }

  // Between two items
  const prevId = orderedIds[idx - 1] === activeId ? orderedIds[idx - 2] : orderedIds[idx - 1];
  const nextId = orderedIds[idx + 1] === activeId ? orderedIds[idx + 2] : orderedIds[idx + 1];
  const prevApp = prevId ? appMap.get(prevId) : undefined;
  const nextApp = nextId ? appMap.get(nextId) : undefined;

  if (prevApp && nextApp) {
    return Math.floor((prevApp.sortOrder + nextApp.sortOrder) / 2);
  }
  if (prevApp) return prevApp.sortOrder + 1000;
  if (nextApp) return Math.max(0, nextApp.sortOrder - 1000);
  return 0;
}
