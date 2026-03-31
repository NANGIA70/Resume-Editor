'use client';

/**
 * Custom React Flow node for the lineage tree.
 *
 * Renders a small colored dot + truncated name label + optional ATS score badge.
 * Archived nodes display at reduced opacity.
 * Handles: left target, right source (for LR layout).
 */

import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { cn } from '@/lib/utils';

export interface TreeNodeData {
  name: string;
  atsScore: number | null;
  isArchived: boolean;
  childCount: number;
  [key: string]: unknown;
}

export type TreeFlowNode = Node<TreeNodeData, 'resume'>;

export function ResumeTreeNode({ data }: NodeProps<TreeFlowNode>) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-card-foreground shadow-sm transition-shadow hover:shadow-md',
        data.isArchived && 'opacity-50'
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !rounded-full !border-none !bg-primary"
      />
      <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
      <span className="max-w-[140px] truncate text-sm font-medium">
        {data.name}
      </span>
      {data.atsScore !== null && (
        <span
          className={cn(
            'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
            data.atsScore >= 80
              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
              : data.atsScore >= 60
                ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                : data.atsScore >= 40
                  ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
          )}
        >
          {data.atsScore}
        </span>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !rounded-full !border-none !bg-primary"
      />
    </div>
  );
}
