'use client';

/**
 * Tooltip for lineage tree nodes.
 *
 * Shows full name, ATS score, date, and quick actions.
 * Styled as a floating card matching the app's premium design.
 */

import { useRouter } from 'next/navigation';
import { ExternalLink, GitCompare, Archive, ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatRelativeDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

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
      className="pointer-events-auto fixed z-50 min-w-[240px] max-w-xs animate-in fade-in-0 zoom-in-95 rounded-xl bg-card ring-1 ring-foreground/10 shadow-lg"
      style={{
        left: position.x + 12,
        top: position.y - 8,
      }}
      onMouseLeave={onClose}
    >
      <div className="p-3.5">
        {/* Name */}
        <p className="font-serif text-sm font-medium text-foreground">{name}</p>

        {/* Metadata row */}
        <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
          {atsScore !== null && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                atsScore >= 80
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : atsScore >= 60
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
              )}
            >
              ATS {atsScore}%
            </span>
          )}
          {createdAt && <span>{formatRelativeDate(createdAt)}</span>}
          {isArchived && (
            <span className="font-medium text-amber-600 dark:text-amber-400">
              Archived
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 border-t border-border px-3 py-2">
        <Button
          variant="ghost"
          size="xs"
          className="gap-1 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/editor/${nodeId}`);
          }}
        >
          <ExternalLink className="h-3 w-3" />
          Open
        </Button>
        <Button
          variant="ghost"
          size="xs"
          className="gap-1 text-xs"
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
            variant="ghost"
            size="xs"
            className="gap-1 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              onArchiveToggle(nodeId, !isArchived);
              onClose();
            }}
          >
            {isArchived ? (
              <>
                <ArchiveRestore className="h-3 w-3" />
                Restore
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
