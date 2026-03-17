'use client';

/**
 * ATSIndicator component
 *
 * Small colored dot that appears on section headers when ATS issues exist.
 * Shows the worst severity level for the section.
 * Clicking opens/closes the ATSDetailPanel inline below the section header.
 * Returns null when no issues exist (no visual noise).
 */

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ATSDetailPanel } from './ats-detail-panel';
import type { ATSIssue, ATSSeverity } from '@/lib/analysis/analysis-types';

interface ATSIndicatorProps {
  /** Section ID this indicator belongs to */
  sectionId: string;
  /** ATS issues for this section */
  issues: ATSIssue[];
}

/** Severity priority: critical > warning > info */
const SEVERITY_PRIORITY: Record<ATSSeverity, number> = {
  critical: 3,
  warning: 2,
  info: 1,
};

/** Severity dot colors */
const SEVERITY_DOT_COLOR: Record<ATSSeverity, string> = {
  critical: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-blue-500',
};

/** Get the worst (highest priority) severity from a list of issues */
function getWorstSeverity(issues: ATSIssue[]): ATSSeverity {
  let worst: ATSSeverity = 'info';
  for (const issue of issues) {
    if (SEVERITY_PRIORITY[issue.severity] > SEVERITY_PRIORITY[worst]) {
      worst = issue.severity;
    }
  }
  return worst;
}

export function ATSIndicator({ sectionId, issues }: ATSIndicatorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // No issues = no visual noise
  if (issues.length === 0) return null;

  const worstSeverity = getWorstSeverity(issues);
  const issueCountLabel = issues.length === 1 ? '1 ATS issue' : `${issues.length} ATS issues`;

  return (
    <div data-testid="ats-indicator" className="inline-flex flex-col">
      <span
        role="button"
        tabIndex={0}
        title={issueCountLabel}
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setIsOpen(!isOpen); } }}
        className="inline-flex items-center justify-center p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
        aria-label={issueCountLabel}
        aria-expanded={isOpen}
      >
        <span
          className={cn('inline-block h-2 w-2 rounded-full', SEVERITY_DOT_COLOR[worstSeverity])}
        />
      </span>
      {isOpen && <ATSDetailPanel issues={issues} isOpen={isOpen} />}
    </div>
  );
}
