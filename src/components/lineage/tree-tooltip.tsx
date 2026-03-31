'use client';

/**
 * Tooltip overlay for lineage tree nodes.
 *
 * Shows resume details (name, ATS score, date) and quick actions
 * (Open in Editor, Compare, Archive/Unarchive).
 * Positioned absolutely near the hovered node within the React Flow viewport.
 */

import { useRouter } from 'next/navigation';
import { ExternalLink, GitCompare, Archive, ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatRelativeDate } from '@/lib/utils';

interface TreeTooltipProps {
  nodeId: string;
  name: string;
  atsScore: number | null;
  isArchived: boolean;
  createdAt: string;
  position: { x: number; y: number };
  onArchiveToggle?: (id: string, archive: boolean) => void;
  onClose: () => void;
}

export function TreeTooltip({
  nodeId,
  name,
  atsScore,
  isArchived,
  createdAt,
  position,
  onArchiveToggle,
  onClose,
}: TreeTooltipProps) {
  const router = useRouter();

  return (
    <div
      className="pointer-events-auto absolute z-50 min-w-[220px] max-w-xs rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg"
      style={{
        left: position.x + 10,
        top: position.y - 10,
      }}
      onMouseLeave={onClose}
    >
      {/* Name */}
      <p className="mb-1 text-sm font-semibold">{name}</p>

      {/* Details */}
      <div className="mb-2 space-y-0.5 text-xs text-muted-foreground">
        {atsScore !== null && <p>ATS Score: {atsScore}</p>}
        <p>Created: {formatRelativeDate(createdAt)}</p>
        {isArchived && (
          <p className="font-medium text-amber-600 dark:text-amber-400">
            Archived
          </p>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/editor/${nodeId}`);
          }}
        >
          <ExternalLink className="h-3 w-3" />
          Open
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/compare?left=${nodeId}`);
          }}
        >
          <GitCompare className="h-3 w-3" />
          Compare
        </Button>
        {onArchiveToggle && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              onArchiveToggle(nodeId, !isArchived);
              onClose();
            }}
          >
            {isArchived ? (
              <>
                <ArchiveRestore className="h-3 w-3" />
                Unarchive
              </>
            ) : (
              <>
                <Archive className="h-3 w-3" />
                Archive
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
