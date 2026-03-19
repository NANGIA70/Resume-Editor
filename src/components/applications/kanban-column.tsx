'use client';

/**
 * KanbanColumn component
 *
 * A single column in the kanban board. Uses @dnd-kit useDroppable to accept
 * card drops (including into empty columns). Wraps children in SortableContext
 * for within-column reordering.
 */

import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { cn } from '@/lib/utils';
import type { ApplicationStatus } from '@/lib/db/schema';

interface KanbanColumnProps {
  id: ApplicationStatus;
  name: string;
  count: number;
  accentColor: string;
  items: string[];
  children: ReactNode;
}

export function KanbanColumn({
  id,
  name,
  count,
  accentColor,
  items,
  children,
}: KanbanColumnProps) {
  const { isOver, setNodeRef } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[200px] w-72 flex-shrink-0 flex-col rounded-lg border-2 border-dashed border-border bg-muted/30 p-2 transition-colors',
        isOver && 'border-solid border-primary/50 bg-primary/5'
      )}
    >
      {/* Column header */}
      <div className="mb-2 flex items-center gap-2 px-1">
        <div className={cn('h-2.5 w-2.5 rounded-full', accentColor)} />
        <span className="text-sm font-medium text-foreground">{name}</span>
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium text-muted-foreground">
          {count}
        </span>
      </div>

      {/* Sortable card area */}
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2">
          {children}

          {/* Empty column state */}
          {count === 0 && (
            <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-border/50 p-4">
              <p className="text-xs text-muted-foreground">No applications</p>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}
