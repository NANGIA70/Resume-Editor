'use client';

/**
 * ChildCard component
 *
 * Smaller card variant for tailored child resumes shown under a parent
 * in the grouped resume card grid. Displays name, ATS score, relative date,
 * and archived status. Clicking navigates to the editor.
 */

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, ExternalLink, GitCompare, FileText, Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import { useEditorTabsStore } from '@/lib/store/editor-tabs-store';
import { formatRelativeDate, cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { DeleteResumeDialog } from './delete-resume-dialog';
import type { ResumeRow } from '@/lib/db/resume-repository';

interface ChildCardProps {
  resume: ResumeRow;
  onDelete: (id: string) => void;
  onArchiveToggle?: (id: string, archive: boolean) => void;
}

function AtsScoreBadge({ score }: { score: number | null }) {
  if (score === null) return null;

  let colorClasses: string;
  if (score >= 80) {
    colorClasses = 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  } else if (score >= 60) {
    colorClasses = 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
  } else if (score >= 40) {
    colorClasses = 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
  } else {
    colorClasses = 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  }

  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ${colorClasses}`}>
      ATS {score}
    </span>
  );
}

export function ChildCard({ resume, onDelete, onArchiveToggle }: ChildCardProps) {
  const router = useRouter();
  const openTab = useEditorTabsStore((s) => s.openTab);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const isArchived = !!resume.archivedAt;

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('[data-no-navigate]')) return;
      const isModified = e.metaKey || e.ctrlKey || e.button === 1;
      if (isModified) {
        openTab(resume.id, resume.name);
      }
      router.push(`/editor/${resume.id}`);
    },
    [resume.id, resume.name, openTab, router]
  );

  const handleDeleteConfirm = async () => {
    setDeleteLoading(true);
    try {
      await Promise.resolve(onDelete(resume.id));
    } finally {
      setDeleteLoading(false);
      setDeleteOpen(false);
    }
  };

  return (
    <>
      <div
        className={cn(
          'group/child-card flex cursor-pointer items-center justify-between gap-2 rounded-md border-l-2 border-primary/30 bg-card px-3 py-2 text-card-foreground transition-colors hover:bg-muted/50',
          isArchived && 'opacity-60'
        )}
        onClick={handleClick}
        onMouseDown={(e) => {
          if (e.button === 1) {
            e.preventDefault();
            handleClick(e);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`Open ${resume.name}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            router.push(`/editor/${resume.id}`);
          }
        }}
      >
        {/* Left: name + date */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground">
              {resume.name}
            </span>
            {isArchived && (
              <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                Archived
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatRelativeDate(resume.updatedAt)}
          </p>
        </div>

        {/* Right: ATS badge + menu */}
        <div className="flex items-center gap-1.5">
          <AtsScoreBadge score={resume.atsScore} />

          <div data-no-navigate>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="relative z-10 opacity-0 transition-opacity group-hover/child-card:opacity-100 focus-visible:opacity-100"
                    aria-label="Child resume actions"
                  />
                }
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" sideOffset={4}>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/editor/${resume.id}`);
                  }}
                >
                  <ExternalLink className="h-4 w-4" />
                  Open in Editor
                </DropdownMenuItem>
                {resume.parentResumeId && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push(`/compare?left=${resume.parentResumeId}&right=${resume.id}`);
                    }}
                  >
                    <GitCompare className="h-4 w-4" />
                    Compare with Parent
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    // Navigate to editor with cover letter generation query param
                    router.push(`/editor/${resume.id}?action=cover-letter`);
                  }}
                >
                  <FileText className="h-4 w-4" />
                  Generate Cover Letter
                </DropdownMenuItem>
                {onArchiveToggle && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onArchiveToggle(resume.id, !isArchived);
                    }}
                  >
                    {isArchived ? (
                      <>
                        <ArchiveRestore className="h-4 w-4" />
                        Unarchive
                      </>
                    ) : (
                      <>
                        <Archive className="h-4 w-4" />
                        Archive
                      </>
                    )}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <DeleteResumeDialog
        resumeName={resume.name}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
      />
    </>
  );
}
