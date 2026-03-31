'use client';

/**
 * Lineage Tree page
 *
 * Full-width interactive tree visualization of the resume lineage hierarchy.
 * Fetches all resumes on mount, builds tree via lineage-store, and renders
 * with React Flow + dagre LR layout.
 */

import { useEffect, useCallback } from 'react';
import Link from 'next/link';
import { GitBranch, Plus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { useLineageStore } from '@/lib/store/lineage-store';
import { LineageTree } from '@/components/lineage/lineage-tree';

export default function LineagePage() {
  const { treeNodes, resumes, loading, error, fetchTree } = useLineageStore();

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  const handleArchiveToggle = useCallback(
    async (id: string, archive: boolean) => {
      try {
        await fetch(`/api/resumes/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            archivedAt: archive ? new Date().toISOString() : null,
          }),
        });
        // Refresh tree data after archive toggle
        fetchTree();
      } catch (err) {
        console.error('Archive toggle error:', err);
      }
    },
    [fetchTree]
  );

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex h-full flex-1 flex-col p-6">
        <div className="mb-4 flex items-center gap-2">
          <Skeleton className="h-9 w-48" />
        </div>
        <Skeleton className="flex-1 rounded-xl" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex h-full flex-1 items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <CardContent className="pb-8 pt-8">
            <p className="text-sm text-destructive">
              Failed to load lineage tree: {error}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Empty state
  if (treeNodes.length === 0) {
    return (
      <div className="flex h-full flex-1 items-center justify-center p-6">
        <Card className="max-w-md text-center">
          <CardContent className="pb-8 pt-8">
            <GitBranch className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <h2 className="mt-4 font-serif text-xl font-normal text-foreground">
              No resumes yet
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Create your first resume to start building your lineage tree.
            </p>
            <Link
              href="/resumes"
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Create Resume
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-6 py-3">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-normal text-foreground">
          <GitBranch className="h-5 w-5 text-muted-foreground" />
          Resume Lineage
        </h1>
      </div>

      {/* Tree visualization fills remaining space */}
      <div className="relative flex-1">
        <LineageTree
          treeNodes={treeNodes}
          resumes={resumes}
          onArchiveToggle={handleArchiveToggle}
        />
      </div>
    </div>
  );
}
