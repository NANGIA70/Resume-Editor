'use client';

/**
 * BulletATSIndicator component
 *
 * Small colored dot shown next to individual bullets that have ATS issues.
 * Shows the worst severity issue for that bullet. Hovering reveals the issue message.
 */

import { useMemo } from 'react';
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

const SEVERITY_COLORS: Record<ATSSeverity, string> = {
  critical: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-blue-500',
};

export function BulletATSIndicator({ sectionId, entryId, bulletId }: BulletATSIndicatorProps) {
  const atsResult = useAnalysisStore((s) => s.atsResult);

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

  // Show worst severity
  const worstSeverity = bulletIssues.reduce<ATSSeverity>(
    (worst, issue) =>
      SEVERITY_PRIORITY[issue.severity] < SEVERITY_PRIORITY[worst]
        ? issue.severity
        : worst,
    'info'
  );

  const tooltip = bulletIssues.map((i: ATSIssue) => i.message).join('; ');

  return (
    <span
      className={cn(
        'inline-block h-2 w-2 rounded-full shrink-0 mt-2',
        SEVERITY_COLORS[worstSeverity]
      )}
      title={tooltip}
      data-testid={`bullet-ats-${bulletId}`}
    />
  );
}
