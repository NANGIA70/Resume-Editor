'use client';

/**
 * Resume Bank page
 *
 * Lists all user resumes as a grouped card grid with CRUD actions.
 * Root resumes (no parent) are shown as top-level cards.
 * Children are grouped under their parent with expandable sections.
 *
 * - Card grid with name, date, ATS score
 * - Three-dot menu: Rename, Duplicate, Delete
 * - "New Resume" dialog with Upload/Template/Blank
 * - localStorage migration for existing single-resume users
 * - Empty state when no resumes exist
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Plus, FileText, AlertTriangle, LayoutGrid, GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useEditorTabsStore } from '@/lib/store/editor-tabs-store';
import { ResumeCardGrid } from '@/components/resumes/resume-card-grid';
import { ResumeCardGroup } from '@/components/resumes/resume-card-group';
import { NewResumeDialog } from '@/components/resumes/new-resume-dialog';
import { formatRelativeDate } from '@/lib/utils';
import { buildTree, type TreeNode } from '@/types/lineage';
import type { ResumeRow } from '@/lib/db/resume-repository';

const LOCALSTORAGE_KEY = 'resume-forge-storage';
const VIEW_MODE_KEY = 'resumeforge-resumes-view';

/* ---------- ATS Score Badge (shared for lineage view) ---------- */

function AtsScoreBadge({ score }: { score: number | null }) {
  if (score === null || score === undefined) return null;
  const color =
    score >= 80
      ? 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20'
      : score >= 60
        ? 'text-amber-600 bg-amber-500/10 border-amber-500/20'
        : 'text-red-600 bg-red-500/10 border-red-500/20';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${color}`}
    >
      ATS {score}
    </span>
  );
}

/* ---------- Lineage Tree Item ---------- */

function LineageTreeItem({
  node,
  depth,
}: {
  node: TreeNode;
  depth: number;
}) {
  return (
    <>
      <Link
        href={`/editor/${node.id}`}
        className="group flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-muted/50"
        style={{ marginLeft: depth * 24 }}
      >
        {depth > 0 && (
          <span className="text-muted-foreground/40 text-xs">{'|--'}</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-sm font-medium text-foreground">
            {node.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatRelativeDate(node.updatedAt)}
          </p>
        </div>
        <AtsScoreBadge score={node.atsScore} />
      </Link>
      {node.children.map((child) => (
        <LineageTreeItem key={child.id} node={child} depth={depth + 1} />
      ))}
    </>
  );
}

export default function ResumesPage() {
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [migrated, setMigrated] = useState(false);
  const migrationAttempted = useRef(false);

  // View mode toggle with localStorage persistence
  const [viewMode, setViewMode] = useState<'grid' | 'lineage'>('grid');

  useEffect(() => {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'grid' || saved === 'lineage') {
      setViewMode(saved);
    }
  }, []);

  const handleViewModeChange = (mode: 'grid' | 'lineage') => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  // Delete protection: warn when parent has children
  const [deleteBlockedResume, setDeleteBlockedResume] = useState<{
    name: string;
    childCount: number;
  } | null>(null);

  // Build tree from flat resume list -- only root nodes are shown at top level
  const rootNodes: TreeNode[] = useMemo(() => buildTree(resumes), [resumes]);

  // Fetch resumes on mount
  const fetchResumes = useCallback(async () => {
    try {
      const res = await fetch('/api/resumes');
      if (!res.ok) throw new Error('Failed to fetch resumes');
      const data: ResumeRow[] = await res.json();
      setResumes(data);
    } catch (err) {
      console.error('Fetch resumes error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // localStorage migration: check for existing resume data and auto-create DB resume
  const migrateLocalStorage = useCallback(async () => {
    if (migrationAttempted.current) return;
    migrationAttempted.current = true;

    try {
      const raw = localStorage.getItem(LOCALSTORAGE_KEY);
      if (!raw) return;

      const stored = JSON.parse(raw);
      // Zustand persist stores data as { state: { document, onboardingComplete }, version }
      const doc = stored?.state?.document;
      if (!doc) return;

      // Skip migration if document has no meaningful content (default sample or blank)
      const hasContent =
        doc.metadata?.firstName ||
        doc.metadata?.lastName ||
        (doc.sections && doc.sections.length > 0 && doc.metadata?.email);

      if (!hasContent) {
        // No meaningful data to migrate, just clear
        localStorage.removeItem(LOCALSTORAGE_KEY);
        return;
      }

      // Build a name from the document metadata
      const firstName = doc.metadata?.firstName || '';
      const lastName = doc.metadata?.lastName || '';
      const name = [firstName, lastName].filter(Boolean).join(' ');
      const resumeName = name ? `${name}'s Resume` : 'Imported Resume';

      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: resumeName,
          documentJson: JSON.stringify(doc),
          templateId: doc.templateId || 'classic',
        }),
      });

      if (res.ok) {
        const created: ResumeRow = await res.json();
        setResumes((prev) => [created, ...prev]);
        localStorage.removeItem(LOCALSTORAGE_KEY);
        setMigrated(true);
      }
    } catch (err) {
      console.error('localStorage migration error:', err);
    }
  }, []);

  useEffect(() => {
    fetchResumes().then(() => {
      migrateLocalStorage();
    });
  }, [fetchResumes, migrateLocalStorage]);

  // CRUD handlers with optimistic updates
  const handleRename = async (id: string, newName: string) => {
    // Optimistic update
    setResumes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, name: newName, updatedAt: new Date().toISOString() } : r))
    );
    // Sync tab name if this resume is open in a tab
    useEditorTabsStore.getState().updateTabName(id, newName);

    try {
      const res = await fetch(`/api/resumes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName }),
      });

      if (!res.ok) {
        // Revert on failure
        fetchResumes();
      }
    } catch {
      fetchResumes();
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const res = await fetch(`/api/resumes/${id}/duplicate`, {
        method: 'POST',
      });

      if (res.ok) {
        const newResume: ResumeRow = await res.json();
        setResumes((prev) => [newResume, ...prev]);
      }
    } catch (err) {
      console.error('Duplicate error:', err);
    }
  };

  const handleDelete = async (id: string) => {
    // Search full tree (not just root level) for the node
    function findNode(nodes: TreeNode[], targetId: string): TreeNode | null {
      for (const n of nodes) {
        if (n.id === targetId) return n;
        const found = findNode(n.children, targetId);
        if (found) return found;
      }
      return null;
    }

    const targetNode = findNode(rootNodes, id);
    if (targetNode && targetNode.children.length > 0) {
      setDeleteBlockedResume({
        name: targetNode.name,
        childCount: targetNode.children.length,
      });
      return;
    }

    // Optimistic removal
    setResumes((prev) => prev.filter((r) => r.id !== id));

    try {
      const res = await fetch(`/api/resumes/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.code === 'HAS_CHILDREN') {
          setDeleteBlockedResume({
            name: targetNode?.name ?? 'Resume',
            childCount: data.childCount ?? 0,
          });
        }
        // Revert optimistic removal
        fetchResumes();
      }
    } catch {
      fetchResumes();
    }
  };

  const handleArchiveToggle = async (id: string, archive: boolean) => {
    // Optimistic update
    setResumes((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, archivedAt: archive ? new Date().toISOString() : null }
          : r
      )
    );

    try {
      const res = await fetch(`/api/resumes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          archivedAt: archive ? new Date().toISOString() : null,
        }),
      });

      if (!res.ok) {
        fetchResumes();
      }
    } catch {
      fetchResumes();
    }
  };

  const handleCreated = (resume: ResumeRow) => {
    setResumes((prev) => [resume, ...prev]);
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-8 w-32" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Migration notice */}
      {migrated && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
          Your existing resume was imported successfully.
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-normal text-foreground">
          Resumes
        </h1>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="inline-flex rounded-lg border border-border p-0.5 gap-0.5">
            <button
              onClick={() => handleViewModeChange('grid')}
              className={`px-2.5 py-1 rounded-md text-xs inline-flex items-center gap-1 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              onClick={() => handleViewModeChange('lineage')}
              className={`px-2.5 py-1 rounded-md text-xs inline-flex items-center gap-1 transition-colors ${
                viewMode === 'lineage'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
              aria-label="Lineage view"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Lineage
            </button>
          </div>
          <Button onClick={() => setNewDialogOpen(true)}>
            <Plus className="h-4 w-4" data-icon="inline-start" />
            New Resume
          </Button>
        </div>
      </div>

      {/* Content */}
      {resumes.length === 0 ? (
        /* Empty state */
        <div className="flex flex-1 items-center justify-center pt-16">
          <Card className="max-w-md text-center">
            <CardContent className="pt-8 pb-8">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <h2 className="mt-4 font-serif text-xl font-normal text-foreground">
                No resumes yet
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Create your first resume to get started.
              </p>
              <Button
                className="mt-4"
                onClick={() => setNewDialogOpen(true)}
              >
                <Plus className="h-4 w-4" data-icon="inline-start" />
                Create Resume
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : viewMode === 'grid' ? (
        /* Card grid: only root nodes shown at top level, children grouped under parents */
        <ResumeCardGrid>
          {rootNodes.map((node) => (
            <ResumeCardGroup
              key={node.id}
              treeNode={node}
              onRename={handleRename}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onArchiveToggle={handleArchiveToggle}
            />
          ))}
        </ResumeCardGrid>
      ) : (
        /* Lineage view: indented hierarchical list */
        <div className="flex flex-col gap-2">
          {rootNodes.map((node) => (
            <LineageTreeItem key={node.id} node={node} depth={0} />
          ))}
        </div>
      )}

      {/* New Resume Dialog */}
      <NewResumeDialog
        open={newDialogOpen}
        onOpenChange={setNewDialogOpen}
        onCreated={handleCreated}
      />

      {/* Delete blocked warning (parent has children) */}
      <Dialog
        open={!!deleteBlockedResume}
        onOpenChange={(open) => !open && setDeleteBlockedResume(null)}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Cannot delete this resume
            </DialogTitle>
            <DialogDescription>
              <strong>{deleteBlockedResume?.name}</strong> has{' '}
              {deleteBlockedResume?.childCount} tailored version
              {(deleteBlockedResume?.childCount ?? 0) === 1 ? '' : 's'}.
              Delete or archive the tailored versions first.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteBlockedResume(null)}
            >
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
