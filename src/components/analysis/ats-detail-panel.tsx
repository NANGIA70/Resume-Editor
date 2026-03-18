'use client';

/**
 * ATSDetailPanel component
 *
 * Expandable panel showing ATS issues for a section, grouped by severity.
 * Critical issues appear at top (red), then warnings (amber), then info (blue).
 * Each issue shows its message and a fix suggestion (detail text).
 */

import type { ATSIssue, ATSSeverity } from '@/lib/analysis/analysis-types';
import { cn } from '@/lib/utils';

interface ATSDetailPanelProps {
  /** Issues to display */
  issues: ATSIssue[];
  /** Whether the panel is open */
  isOpen: boolean;
}

/** Severity ordering: critical first, then warning, then info */
const SEVERITY_ORDER: ATSSeverity[] = ['critical', 'warning', 'info'];

/** Severity display config */
const SEVERITY_CONFIG: Record<
  ATSSeverity,
  { label: string; bg: string; border: string; dot: string; text: string }
> = {
  critical: {
    label: 'Critical',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    dot: 'bg-red-500',
    text: 'text-red-800 dark:text-red-400',
  },
  warning: {
    label: 'Warning',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    border: 'border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500',
    text: 'text-amber-800 dark:text-amber-400',
  },
  info: {
    label: 'Info',
    bg: 'bg-primary/10',
    border: 'border-primary/30',
    dot: 'bg-primary',
    text: 'text-primary',
  },
};

export function ATSDetailPanel({ issues, isOpen }: ATSDetailPanelProps) {
  if (!isOpen) return null;

  // Group issues by severity
  const grouped = new Map<ATSSeverity, ATSIssue[]>();
  for (const issue of issues) {
    const arr = grouped.get(issue.severity) ?? [];
    arr.push(issue);
    grouped.set(issue.severity, arr);
  }

  return (
    <div
      data-testid="ats-detail-panel"
      className="mt-2 space-y-2 rounded-lg border border-border bg-card p-3 text-sm shadow-sm"
    >
      {SEVERITY_ORDER.map((severity) => {
        const groupIssues = grouped.get(severity);
        if (!groupIssues || groupIssues.length === 0) return null;

        const config = SEVERITY_CONFIG[severity];

        return (
          <div key={severity} className={cn('rounded-md border p-2', config.bg, config.border)}>
            <div className={cn('mb-1.5 flex items-center gap-1.5 text-xs font-semibold', config.text)}>
              <span className={cn('inline-block h-2 w-2 rounded-full', config.dot)} />
              {config.label} ({groupIssues.length})
            </div>
            <ul className="space-y-1.5">
              {groupIssues.map((issue, idx) => (
                <li key={`${issue.id}-${issue.bulletId ?? issue.entryId ?? ''}-${idx}`} className="text-xs">
                  <p className="font-medium text-foreground">{issue.message}</p>
                  <p className="text-muted-foreground">{issue.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
