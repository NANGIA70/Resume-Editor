'use client';

/**
 * KanbanColumn component
 *
 * A single column in the kanban board. Uses @dnd-kit useDroppable to accept
 * card drops (including into empty columns). Wraps children in SortableContext
 * for within-column reordering.
 */

import { type ReactNode, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Search, ArrowUpDown, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ApplicationStatus } from '@/lib/db/schema';

export type ColumnSortKey = 'recent' | 'company_asc' | 'company_desc' | 'role_asc' | 'role_desc' | 'created_newest' | 'created_oldest' | 'score_high' | 'score_low';

const SORT_OPTIONS: { key: ColumnSortKey; label: string }[] = [
  { key: 'recent', label: 'Recently Updated' },
  { key: 'created_newest', label: 'Date Created (Newest)' },
  { key: 'created_oldest', label: 'Date Created (Oldest)' },
  { key: 'company_asc', label: 'Company A → Z' },
  { key: 'company_desc', label: 'Company Z → A' },
  { key: 'role_asc', label: 'Role A → Z' },
  { key: 'role_desc', label: 'Role Z → A' },
  { key: 'score_high', label: 'Match Score (Highest)' },
  { key: 'score_low', label: 'Match Score (Lowest)' },
];

interface KanbanColumnProps {
  id: ApplicationStatus;
  name: string;
  count: number;
  accentColor: string;
  items: string[];
  children: ReactNode;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortKey: ColumnSortKey;
  onSortChange: (key: ColumnSortKey) => void;
}

export function KanbanColumn({
  id,
  name,
  count,
  accentColor,
  items,
  children,
  searchQuery,
  onSearchChange,
  sortKey,
  onSortChange,
}: KanbanColumnProps) {
  const { isOver, setNodeRef } = useDroppable({ id });
  const [showSearch, setShowSearch] = useState(false);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-0 w-72 flex-shrink-0 flex-col rounded-lg border-2 border-dashed border-border bg-muted/30 p-2 transition-colors',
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
        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => { setShowSearch(!showSearch); if (showSearch) onSearchChange(''); }}
            className={cn(
              'rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
              showSearch && 'bg-muted text-foreground'
            )}
            aria-label="Search column"
            title="Search"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className={cn(
                    'rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    sortKey !== 'recent' && 'bg-muted text-foreground'
                  )}
                  aria-label="Sort column"
                  title="Sort"
                />
              }
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={4}>
              {SORT_OPTIONS.map((opt) => (
                <DropdownMenuItem
                  key={opt.key}
                  onClick={() => onSortChange(opt.key)}
                  className="flex items-center justify-between gap-4 text-xs"
                >
                  {opt.label}
                  {sortKey === opt.key && <Check className="h-3 w-3 text-primary" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Search input */}
      {showSearch && (
        <div className="relative mb-2 px-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search..."
            className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            autoFocus
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Sortable card area */}
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto">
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
