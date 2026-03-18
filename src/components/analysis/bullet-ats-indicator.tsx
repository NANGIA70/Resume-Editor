'use client';

/**
 * BulletATSIndicator component
 *
 * Small colored dot shown next to individual bullets that have ATS issues.
 * Clicking the dot opens a small inline panel showing all issues for that bullet.
 */

import { useState, useMemo } from 'react';
import { useAnalysisStore } from '@/lib/store/analysis-store';
import type { ATSIssue, ATSSeverity } from '@/lib/analysis/analysis-types';
import { cn } from '@/lib/utils';

interface BulletATSIndicatorProps {
  sectionId: string;
  entryId: string;
  bulletId: string;
}

const SEVERITY_PRIORITY: Record<ATSSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const SEVERITY_COLORS: Record<ATSSeverity, { dot: string; bg: string; border: string; text: string }> = {
  critical: { dot: 'bg-red-500', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', text: 'text-red-800 dark:text-red-400' },
  warning: { dot: 'bg-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', text: 'text-amber-800 dark:text-amber-400' },
  info: { dot: 'bg-primary', bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary' },
};

export function BulletATSIndicator({ sectionId, entryId, bulletId }: BulletATSIndicatorProps) {
  const atsResult = useAnalysisStore((s) => s.atsResult);
  const [isOpen, setIsOpen] = useState(false);

  const bulletIssues = useMemo(() => {
    if (!atsResult) return [];
    return atsResult.issues.filter(
      (issue: ATSIssue) =>
        issue.sectionId === sectionId &&
        issue.entryId === entryId &&
        issue.bulletId === bulletId
    );
  }, [atsResult, sectionId, entryId, bulletId]);

  if (bulletIssues.length === 0) return null;

  const worstSeverity = bulletIssues.reduce<ATSSeverity>(
    (worst, issue) =>
      SEVERITY_PRIORITY[issue.severity] < SEVERITY_PRIORITY[worst]
        ? issue.severity
        : worst,
    'info'
  );

  const colors = SEVERITY_COLORS[worstSeverity];

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'mt-2 h-3 w-3 rounded-full cursor-pointer ring-2 ring-background hover:ring-border transition-all',
          colors.dot
        )}
        title={`${bulletIssues.length} issue${bulletIssues.length > 1 ? 's' : ''} — click to see details`}
        data-testid={`bullet-ats-${bulletId}`}
      />

      {isOpen && (
        <div
          className={cn(
            'absolute left-5 top-0 z-20 w-64 rounded-lg border p-2 shadow-lg text-xs',
            colors.bg, colors.border
          )}
          data-testid={`bullet-ats-panel-${bulletId}`}
        >
          <div className={cn('mb-1 font-semibold flex items-center justify-between', colors.text)}>
            <span>{bulletIssues.length} issue{bulletIssues.length > 1 ? 's' : ''}</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-muted-foreground/70 hover:text-foreground"
            >
              ×
            </button>
          </div>
          <ul className="space-y-1">
            {bulletIssues.map((issue: ATSIssue, idx: number) => (
              <li key={`${issue.id}-${idx}`}>
                <p className="font-medium text-foreground">{issue.message}</p>
                {issue.detail && (
                  <p className="text-muted-foreground mt-0.5">{issue.detail}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
