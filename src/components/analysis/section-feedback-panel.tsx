'use client';

/**
 * SectionFeedbackPanel component
 *
 * Displays per-section feedback with:
 * - SectionScoreBar for each section (score/100 + colored progress bar)
 * - Progressive disclosure: top 3 issues shown by default, expandable
 * - Issues sorted by severity (critical > warning > info)
 * - Concrete fix suggestions with "Try: " prefix
 * - Dual mode badge: "General" or "JD-Specific"
 * - Collapsible sections via header click
 */

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { SectionScoreBar } from './section-score-bar';
import type { SectionScore, SectionIssue, ATSSeverity } from '@/lib/analysis/analysis-types';

interface SectionFeedbackPanelProps {
  /** Section scores to display */
  scores: SectionScore[];
}

/** Default number of issues shown before expanding */
const DEFAULT_VISIBLE_ISSUES = 3;

/** Severity ordering: critical first, then warning, then info */
const SEVERITY_ORDER: Record<ATSSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

/** Severity display config */
const SEVERITY_CONFIG: Record<
  ATSSeverity,
  { dot: string; text: string }
> = {
  critical: { dot: 'bg-red-500', text: 'text-red-700 dark:text-red-400' },
  warning: { dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400' },
  info: { dot: 'bg-primary', text: 'text-primary' },
};

/** Format section type to human-readable label */
function sectionLabel(sectionType: string): string {
  const labels: Record<string, string> = {
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    summary: 'Summary',
    projects: 'Projects',
    certifications: 'Certifications',
    awards: 'Awards',
    publications: 'Publications',
    volunteer: 'Volunteer',
    custom: 'Custom',
  };
  return labels[sectionType] ?? sectionType.charAt(0).toUpperCase() + sectionType.slice(1);
}

/** Format mode to badge label */
function modeLabel(mode: 'general' | 'jd-specific'): string {
  return mode === 'general' ? 'General' : 'JD-Specific';
}

/** Sort issues by severity (critical first) */
function sortBySeverity(issues: SectionIssue[]): SectionIssue[] {
  return [...issues].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );
}

export function SectionFeedbackPanel({ scores }: SectionFeedbackPanelProps) {
  // Track which sections are collapsed
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  // Track which sections have expanded issue lists
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggleCollapse = (sectionId: string) => {
    setCollapsed((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const toggleExpand = (sectionId: string) => {
    setExpanded((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  return (
    <div data-testid="section-feedback-panel" className="space-y-3">
      {scores.map((score) => {
        const isCollapsed = collapsed[score.sectionId] ?? false;
        const isExpanded = expanded[score.sectionId] ?? false;
        const sortedIssues = sortBySeverity(score.issues);
        const visibleIssues = isExpanded
          ? sortedIssues
          : sortedIssues.slice(0, DEFAULT_VISIBLE_ISSUES);
        const hasMore = sortedIssues.length > DEFAULT_VISIBLE_ISSUES;

        return (
          <div
            key={score.sectionId}
            className="rounded-lg border border-border bg-card shadow-sm"
          >
            {/* Section header -- clickable to collapse/expand */}
            <button
              type="button"
              data-testid={`section-feedback-header-${score.sectionId}`}
              className="flex w-full items-center justify-between p-3 text-left hover:bg-muted transition-colors rounded-t-lg"
              onClick={() => toggleCollapse(score.sectionId)}
              aria-expanded={!isCollapsed}
            >
              <div className="flex-1 min-w-0">
                <SectionScoreBar
                  label={score.sectionTitle || sectionLabel(score.sectionType)}
                  score={score.score}
                  maxScore={score.maxScore}
                />
              </div>
              <div className="ml-3 flex items-center gap-2 flex-shrink-0">
                {/* Mode badge */}
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                    score.mode === 'general'
                      ? 'bg-muted text-foreground'
                      : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'
                  )}
                >
                  {modeLabel(score.mode)}
                </span>
                {/* Collapse indicator */}
                <svg
                  className={cn(
                    'h-4 w-4 text-muted-foreground/70 transition-transform',
                    isCollapsed && '-rotate-90'
                  )}
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>

            {/* Collapsible content */}
            {!isCollapsed && (
              <div className="px-3 pb-3 pt-1">
                {sortedIssues.length === 0 ? (
                  <div className="flex items-center gap-1.5 text-sm text-emerald-600">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    No issues found
                  </div>
                ) : (
                  <>
                    <ul className="space-y-2">
                      {visibleIssues.map((issue, idx) => (
                        <IssueItem key={`${score.sectionId}-issue-${idx}`} issue={issue} />
                      ))}
                    </ul>

                    {/* "Show all" toggle */}
                    {hasMore && !isExpanded && (
                      <button
                        type="button"
                        className="mt-2 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(score.sectionId);
                        }}
                      >
                        Show all {sortedIssues.length} issues
                      </button>
                    )}

                    {hasMore && isExpanded && (
                      <button
                        type="button"
                        className="mt-2 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(score.sectionId);
                        }}
                      >
                        Show fewer
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Issue Item Sub-component ─────────────────────────────────

function IssueItem({ issue }: { issue: SectionIssue }) {
  const config = SEVERITY_CONFIG[issue.severity];

  return (
    <li className="text-sm">
      <div className="flex items-start gap-2">
        {/* Severity dot */}
        <span
          className={cn('mt-1.5 inline-block h-2 w-2 rounded-full flex-shrink-0', config.dot)}
        />
        <div className="min-w-0">
          {/* Category tag + message */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium bg-muted text-muted-foreground">
              {issue.category}
            </span>
            <span className={cn('text-sm', config.text)}>{issue.message}</span>
          </div>
          {/* Suggestion */}
          {issue.suggestion && (
            <p className="mt-0.5 text-xs italic text-muted-foreground">
              Try: {issue.suggestion}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
