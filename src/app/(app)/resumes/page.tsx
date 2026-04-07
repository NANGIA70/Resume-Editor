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
import { Plus, FileText, AlertTriangle } from 'lucide-react';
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
import { buildTree, type TreeNode } from '@/types/lineage';
import type { ResumeRow } from '@/lib/db/resume-repository';

const LOCALSTORAGE_KEY = 'resume-forge-storage';

export default function ResumesPage() {
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [migrated, setMigrated] = useState(false);
  const migrationAttempted = useRef(false);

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
        <Button onClick={() => setNewDialogOpen(true)}>
          <Plus className="h-4 w-4" data-icon="inline-start" />
          New Resume
        </Button>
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
      ) : (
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
