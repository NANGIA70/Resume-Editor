'use client';

/**
 * Cover Letters page
 *
 * Lists all user cover letters in a card grid with delete and download actions.
 * Fetches from existing CRUD API routes: GET /api/cover-letters, DELETE /api/cover-letters/[id]
 */

import { useState, useEffect, useCallback } from 'react';
import { FileText, MoreVertical, Download, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { formatRelativeDate } from '@/lib/utils';
import type { CoverLetterRow } from '@/types/lineage';

interface CoverLetterWithResumeName extends CoverLetterRow {
  resumeName?: string;
}

export default function CoverLettersPage() {
  const [coverLetters, setCoverLetters] = useState<CoverLetterWithResumeName[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CoverLetterWithResumeName | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchCoverLetters = useCallback(async () => {
    try {
      const [clRes, resumeRes] = await Promise.all([
        fetch('/api/cover-letters'),
        fetch('/api/resumes'),
      ]);

      if (!clRes.ok) throw new Error('Failed to fetch cover letters');

      const cls: CoverLetterRow[] = await clRes.json();

      // Build resume name lookup
      const resumeMap = new Map<string, string>();
      if (resumeRes.ok) {
        const resumes: { id: string; name: string }[] = await resumeRes.json();
        for (const r of resumes) {
          resumeMap.set(r.id, r.name);
        }
      }

      const enriched: CoverLetterWithResumeName[] = cls.map((cl) => ({
        ...cl,
        resumeName: resumeMap.get(cl.resumeId) ?? cl.resumeId.slice(0, 8),
      }));

      setCoverLetters(enriched);
    } catch (err) {
      console.error('Fetch cover letters error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCoverLetters();
  }, [fetchCoverLetters]);

  const handleDelete = async (cl: CoverLetterWithResumeName) => {
    // Optimistic removal
    setCoverLetters((prev) => prev.filter((c) => c.id !== cl.id));
    setDeleteTarget(null);

    try {
      const res = await fetch(`/api/cover-letters/${cl.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        // Revert on failure
        fetchCoverLetters();
      }
    } catch {
      fetchCoverLetters();
    }
  };

  const handleDownloadPdf = async (cl: CoverLetterWithResumeName) => {
    if (!cl.latexContent) return;

    setDownloadingId(cl.id);
    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document: {
            rawLatex: cl.latexContent,
            metadata: { firstName: cl.name, lastName: '' },
            sections: [],
            templateId: 'classic',
          },
        }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = `${cl.name.replace(/\s+/g, '_')}_Cover_Letter.pdf`;
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        console.error('PDF compilation failed');
      }
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloadingId(null);
    }
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-48" />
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-normal text-foreground">
          Cover Letters
        </h1>
      </div>

      {/* Content */}
      {coverLetters.length === 0 ? (
        /* Empty state */
        <div className="flex flex-1 items-center justify-center pt-16">
          <Card className="max-w-md text-center">
            <CardContent className="pt-8 pb-8">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <h2 className="mt-4 font-serif text-xl font-normal text-foreground">
                No cover letters yet
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Generate your first cover letter from the editor after tailoring
                a resume.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Card grid */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {coverLetters.map((cl) => (
            <Card
              key={cl.id}
              className="group relative transition-colors hover:bg-muted/50"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-serif text-sm font-medium text-foreground">
                      {cl.name}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {cl.format}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      Resume: {cl.resumeName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatRelativeDate(cl.createdAt)}
                    </p>
                  </div>

                  {/* Actions menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                        />
                      }
                    >
                      <MoreVertical className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {cl.latexContent && (
                        <DropdownMenuItem
                          onSelect={() => handleDownloadPdf(cl)}
                          disabled={downloadingId === cl.id}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          {downloadingId === cl.id
                            ? 'Generating...'
                            : 'Download PDF'}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onSelect={() => setDeleteTarget(cl)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete cover letter?</DialogTitle>
            <DialogDescription>
              This will permanently delete{' '}
              <strong>{deleteTarget?.name}</strong>. This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
