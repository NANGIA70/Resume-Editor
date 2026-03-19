'use client';

/**
 * ResumeCard component
 *
 * Displays a single resume as a card with name, last modified date,
 * ATS score badge, and a three-dot menu for Rename/Duplicate/Delete actions.
 * Clicking the card navigates to /editor/[id].
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, Pencil, Copy, Trash2 } from 'lucide-react';
import { useEditorTabsStore } from '@/lib/store/editor-tabs-store';
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { DeleteResumeDialog } from './delete-resume-dialog';
import type { ResumeRow } from '@/lib/db/resume-repository';

interface ResumeCardProps {
  resume: ResumeRow;
  onRename: (id: string, newName: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

/**
 * Format a date string as a relative time description.
 * e.g. "2 hours ago", "3 days ago", "just now"
 */
function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);

  if (diffSeconds < 60) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  if (diffWeeks < 5) return `${diffWeeks} week${diffWeeks === 1 ? '' : 's'} ago`;
  return `${diffMonths} month${diffMonths === 1 ? '' : 's'} ago`;
}

/**
 * ATS score badge with color coding.
 * Green >= 80, Yellow 60-79, Orange 40-59, Red < 40
 */
function AtsScoreBadge({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
        No score
      </span>
    );
  }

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
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${colorClasses}`}>
      ATS {score}
    </span>
  );
}

export function ResumeCard({ resume, onRename, onDuplicate, onDelete }: ResumeCardProps) {
  const router = useRouter();
  const openTab = useEditorTabsStore((s) => s.openTab);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(resume.name);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  /**
   * Card click handler with Cmd+Click support for multi-tab editing.
   * - Regular click: navigate to /editor/[id] (opens in current/only tab)
   * - Cmd+Click (Mac) / Ctrl+Click (Windows): pre-register tab and navigate
   * - Middle-click: same as Cmd+Click
   */
  const handleCardClick = useCallback(
    (e: React.MouseEvent) => {
      // Don't navigate if clicking on interactive elements (menu, rename input)
      if ((e.target as HTMLElement).closest('[data-no-navigate]')) return;

      const isModified = e.metaKey || e.ctrlKey || e.button === 1;

      if (isModified) {
        // Cmd+Click or middle-click: pre-register tab so it appears alongside existing tabs
        openTab(resume.id, resume.name);
      }
      // Both paths navigate to the editor — the editor page's openTab handles the rest
      router.push(`/editor/${resume.id}`);
    },
    [resume.id, resume.name, openTab, router]
  );

  useEffect(() => {
    if (isRenaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [isRenaming]);

  const handleRenameSubmit = useCallback(() => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== resume.name) {
      onRename(resume.id, trimmed);
    } else {
      setRenameValue(resume.name);
    }
    setIsRenaming(false);
  }, [renameValue, resume.name, resume.id, onRename]);

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      setRenameValue(resume.name);
      setIsRenaming(false);
    }
  };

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
      <Card
        className="group/resume-card relative cursor-pointer transition-shadow hover:shadow-md hover:ring-foreground/20"
        onClick={handleCardClick}
        onMouseDown={(e) => {
          // Middle-click: prevent default scroll behavior, handle as tab open
          if (e.button === 1) {
            e.preventDefault();
            handleCardClick(e);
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

        <CardHeader>
          <CardTitle>
            {isRenaming ? (
              <Input
                ref={renameInputRef}
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onBlur={handleRenameSubmit}
                onKeyDown={handleRenameKeyDown}
                className="relative z-10 h-7 text-sm font-medium"
                data-no-navigate
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="line-clamp-1 font-serif text-base font-medium text-foreground">
                {resume.name}
              </span>
            )}
          </CardTitle>

          <CardAction data-no-navigate>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="relative z-10 opacity-0 transition-opacity group-hover/resume-card:opacity-100 focus-visible:opacity-100"
                    aria-label="Resume actions"
                  />
                }
              >
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" sideOffset={4}>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsRenaming(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDuplicate(resume.id);
                  }}
                >
                  <Copy className="h-4 w-4" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>

        <CardContent>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Last modified: {formatRelativeDate(resume.updatedAt)}
            </p>
            <AtsScoreBadge score={resume.atsScore} />
          </div>
        </CardContent>
      </Card>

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
