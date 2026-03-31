'use client';

/**
 * ParentBreadcrumb component
 *
 * Shows "Tailored from: [Parent Name]" below the tab bar for child resumes.
 * Clicking the link opens the parent resume in a new editor tab.
 * Hidden for root resumes (no parent).
 */

import { useRouter } from 'next/navigation';
import { GitFork } from 'lucide-react';
import { useEditorTabsStore } from '@/lib/store/editor-tabs-store';

interface ParentBreadcrumbProps {
  parentResumeId: string | null;
  parentName: string | null;
}

export function ParentBreadcrumb({
  parentResumeId,
  parentName,
}: ParentBreadcrumbProps) {
  const router = useRouter();
  const openTab = useEditorTabsStore((s) => s.openTab);

  if (!parentResumeId) return null;

  const handleClick = () => {
    openTab(parentResumeId, parentName || 'Parent Resume');
    router.push(`/editor/${parentResumeId}`);
  };

  return (
    <div className="flex items-center gap-1.5 border-b border-border/50 bg-muted/20 px-4 py-1">
      <GitFork className="h-3 w-3 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">Tailored from:</span>
      <button
        type="button"
        onClick={handleClick}
        className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors"
      >
        {parentName || 'Parent Resume'}
      </button>
    </div>
  );
}
