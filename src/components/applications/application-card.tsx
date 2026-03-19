'use client';

/**
 * ApplicationCard component
 *
 * A draggable card representing a single application in the kanban board.
 * Uses @dnd-kit useSortable for drag-and-drop. Displays company name,
 * role title, match score badge, and relative time since last update.
 * Includes a three-dot menu for actions.
 */

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  FileText,
  ClipboardList,
} from 'lucide-react';
import { cn, formatRelativeDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import type { ApplicationRow } from '@/lib/db/application-repository';

interface ApplicationCardProps {
  application: ApplicationRow;
  isDragOverlay?: boolean;
  onCardClick?: (id: string) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpenResume?: (resumeId: string) => void;
  onOpenJD?: (jdId: string) => void;
}

/**
 * Match score badge with color coding.
 * Green >= 80, Yellow 60-79, Orange 40-59, Red < 40
 */
function MatchScoreBadge({ score }: { score: number | null }) {
  if (score === null) return null;

  let colorClasses: string;
  if (score >= 80) {
    colorClasses =
      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  } else if (score >= 60) {
    colorClasses =
      'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
  } else if (score >= 40) {
    colorClasses =
      'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
  } else {
    colorClasses =
      'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium',
        colorClasses
      )}
    >
      {score}%
    </span>
  );
}

export function ApplicationCard({
  application,
  isDragOverlay = false,
  onCardClick,
  onEdit,
  onDelete,
  onOpenResume,
  onOpenJD,
}: ApplicationCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: application.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleClick = (e: React.MouseEvent) => {
    // Don't trigger card click when clicking the menu or while dragging
    if ((e.target as HTMLElement).closest('[data-no-navigate]')) return;
    if (isDragging) return;
    onCardClick?.(application.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className={cn(
        'group/app-card relative cursor-grab rounded-lg border border-border bg-card p-3 text-card-foreground ring-1 ring-foreground/5 transition-shadow hover:shadow-sm active:cursor-grabbing',
        isDragging && 'opacity-50',
        isDragOverlay && 'rotate-2 shadow-lg'
      )}
    >
      {/* Header: company name + three-dot menu */}
      <div className="flex items-start justify-between gap-1">
        <h4 className="line-clamp-1 text-sm font-medium text-foreground">
          {application.companyName}
        </h4>

        <div data-no-navigate className="flex-shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="opacity-0 transition-opacity group-hover/app-card:opacity-100 focus-visible:opacity-100"
                  aria-label="Application actions"
                  onPointerDown={(e) => e.stopPropagation()}
                />
              }
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" sideOffset={4}>
              <DropdownMenuItem
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onEdit?.(application.id);
                }}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </DropdownMenuItem>

              {application.resumeId && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenResume?.(application.resumeId!);
                  }}
                >
                  <FileText className="h-4 w-4" />
                  Open Resume
                </DropdownMenuItem>
              )}

              {application.jdId && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenJD?.(application.jdId!);
                  }}
                >
                  <ClipboardList className="h-4 w-4" />
                  Open JD
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete?.(application.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Role title */}
      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
        {application.roleTitle}
      </p>

      {/* Bottom row: score badge + relative time */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <MatchScoreBadge score={application.matchScore} />
        <span className="text-[10px] text-muted-foreground">
          {formatRelativeDate(application.updatedAt)}
        </span>
      </div>
    </div>
  );
}
