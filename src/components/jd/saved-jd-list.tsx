'use client';

/**
 * SavedJDList - List of previously saved job descriptions.
 *
 * Shows saved JDs with label, company, creation date.
 * Supports loading a saved JD into the form and deleting (archiving) JDs.
 */

import { FileText, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { JobDescription } from '@/types/job-description';

export interface SavedJDListProps {
  /** List of saved job descriptions */
  jds: JobDescription[];
  /** Callback when user wants to load a saved JD */
  onLoad: (jd: JobDescription) => void;
  /** Callback when user wants to delete (archive) a JD */
  onDelete: (id: string) => void;
  /** Whether a delete operation is in progress */
  isDeleting?: boolean;
}

export function SavedJDList({
  jds,
  onLoad,
  onDelete,
  isDeleting = false,
}: SavedJDListProps) {
  if (jds.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 px-6 py-10 text-center dark:border-gray-700"
        data-testid="saved-jd-empty"
      >
        <FileText className="mb-3 h-10 w-10 text-gray-300 dark:text-gray-600" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          No saved job descriptions yet
        </p>
        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
          Save a JD above to see it here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2" data-testid="saved-jd-list">
      {jds.map((jd) => (
        <div
          key={jd.id}
          className="group flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
        >
          <button
            type="button"
            onClick={() => onLoad(jd)}
            className="flex min-w-0 flex-1 flex-col gap-0.5 text-left"
            data-testid={`load-jd-${jd.id}`}
          >
            <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
              {jd.label}
            </span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {jd.companyName && (
                <span>{jd.companyName}</span>
              )}
              {jd.roleTitle && (
                <span>{jd.roleTitle}</span>
              )}
              <span>
                {new Date(jd.createdAt).toLocaleDateString()}
              </span>
            </span>
          </button>

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(jd.id);
            }}
            disabled={isDeleting}
            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
            aria-label={`Delete ${jd.label}`}
            data-testid={`delete-jd-${jd.id}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}
