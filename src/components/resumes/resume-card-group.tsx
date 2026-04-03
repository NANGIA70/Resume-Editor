'use client';

/**
 * ResumeCardGroup component
 *
 * Groups a parent resume card with its children in an expandable section.
 * Shows a tree icon with child count badge on the parent card.
 * Collapsed by default. If no children, renders the normal card without toggle.
 */

import { useState } from 'react';
import { GitBranch, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ResumeCard } from './resume-card';
import { ChildCard } from './child-card';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@/components/ui/collapsible';
import type { TreeNode } from '@/types/lineage';

interface ResumeCardGroupProps {
  treeNode: TreeNode;
  onRename: (id: string, newName: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onArchiveToggle?: (id: string, archive: boolean) => void;
}

export function ResumeCardGroup({
  treeNode,
  onRename,
  onDuplicate,
  onDelete,
  onArchiveToggle,
}: ResumeCardGroupProps) {
  const [open, setOpen] = useState(false);
  const hasChildren = treeNode.children.length > 0;

  // Flatten all descendants for child card display
  function flattenChildren(node: TreeNode): TreeNode[] {
    const result: TreeNode[] = [];
    for (const child of node.children) {
      result.push(child);
      result.push(...flattenChildren(child));
    }
    return result;
  }

  const allChildren = hasChildren ? flattenChildren(treeNode) : [];

  if (!hasChildren) {
    return (
      <ResumeCard
        resume={treeNode}
        onRename={onRename}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onArchiveToggle={onArchiveToggle}
      />
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      {/* Parent card */}
      <ResumeCard
        resume={treeNode}
        onRename={onRename}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onArchiveToggle={onArchiveToggle}
      />

      {/* Child count badge + expand toggle — sits below the card */}
      <CollapsibleTrigger
        render={
          <button
            className="mt-1 flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label={`${open ? 'Collapse' : 'Expand'} ${allChildren.length} tailored version${allChildren.length === 1 ? '' : 's'}`}
          />
        }
      >
        <GitBranch className="h-3 w-3" />
        <span className="font-medium">
          {allChildren.length} tailored version{allChildren.length === 1 ? '' : 's'}
        </span>
        <ChevronDown
          className={cn(
            'h-3 w-3 transition-transform',
            open && 'rotate-180'
          )}
        />
      </CollapsibleTrigger>

      <CollapsibleContent className="mt-1 space-y-1 border-l-2 border-border/50 pl-4 ml-2">
        {allChildren.map((child) => (
          <ChildCard
            key={child.id}
            resume={child}
            onDelete={onDelete}
            onArchiveToggle={onArchiveToggle}
          />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
