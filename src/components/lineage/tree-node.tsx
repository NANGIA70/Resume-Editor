'use client';

/**
 * Custom React Flow node for the lineage tree.
 *
 * Premium card-style node matching the app's design language:
 * - Instrument Serif name, DM Sans metadata
 * - Ring-based card style (ring-1 ring-foreground/10)
 * - ATS score badge with color grading
 * - Subtle brand accent for root vs child distinction
 * - Hidden handles (no visible dots)
 * - Archived nodes dimmed
 */

import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { FileText, GitBranch } from 'lucide-react';

export interface TreeNodeData {
  name: string;
  atsScore: number | null;
  isArchived: boolean;
  childCount: number;
  isRoot: boolean;
  updatedAt?: string;
  [key: string]: unknown;
}

export type TreeFlowNode = Node<TreeNodeData, 'resume'>;

function AtsChip({ score }: { score: number }) {
  const color =
    score >= 80
      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
      : score >= 60
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

  return (
    <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums', color)}>
      {score}%
    </span>
  );
}

export function ResumeTreeNode({ data }: NodeProps<TreeFlowNode>) {
  return (
    <div
      className={cn(
        'group relative min-w-[180px] max-w-[260px] cursor-pointer rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10 transition-all',
        'hover:shadow-md hover:ring-foreground/20',
        data.isRoot && 'ring-brand/30 hover:ring-brand/50',
        data.isArchived && 'opacity-40'
      )}
    >
      {/* Hidden handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="!h-0 !w-0 !border-0 !bg-transparent"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-0 !w-0 !border-0 !bg-transparent"
      />

      {/* Content */}
      <div className="px-3.5 py-2.5">
        {/* Top row: icon + name */}
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
              data.isRoot
                ? 'bg-brand-muted text-brand-text'
                : 'bg-muted text-muted-foreground'
            )}
          >
            {data.isRoot ? (
              <FileText className="h-3.5 w-3.5" />
            ) : (
              <GitBranch className="h-3.5 w-3.5" />
            )}
          </div>
          <span className="truncate font-serif text-sm font-medium text-foreground">
            {data.name}
          </span>
        </div>

        {/* Bottom row: ATS + children count */}
        <div className="mt-1.5 flex items-center gap-2">
          {data.atsScore !== null && <AtsChip score={data.atsScore} />}
          {data.childCount > 0 && (
            <span className="text-[10px] text-muted-foreground">
              {data.childCount} version{data.childCount !== 1 ? 's' : ''}
            </span>
          )}
          {data.isArchived && (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
              Archived
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
