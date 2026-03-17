/**
 * Shared types for the analysis layer.
 *
 * Used by both the ATS heuristic scoring engine (05-01) and
 * the section-level analysis engine (05-02).
 */

// ─── ATS Heuristic Types ────────────────────────────────────

/** Severity levels for ATS issues, mapped to UI colors: critical=red, warning=yellow, info=blue */
export type ATSSeverity = 'critical' | 'warning' | 'info';

/** A single ATS issue detected by the heuristic engine */
export interface ATSIssue {
  /** Unique check identifier, e.g. "ATS-C01", "ATS-W03" */
  id: string;
  /** Severity level determines score deduction and UI color */
  severity: ATSSeverity;
  /** Human-readable issue summary */
  message: string;
  /** Detailed explanation or suggestion */
  detail: string;
  /** Section this issue belongs to (for grouping) */
  sectionId?: string;
  /** Specific entry within the section */
  entryId?: string;
  /** Specific bullet within the entry */
  bulletId?: string;
}

/** Result of running the ATS heuristic scoring engine */
export interface ATSHeuristicResult {
  /** Overall ATS compatibility score (0-100) */
  score: number;
  /** All issues found, flat list */
  issues: ATSIssue[];
  /** Issues grouped by sectionId for inline indicator rendering */
  sectionIssues: Record<string, ATSIssue[]>;
}

// ─── Section Analysis Types ─────────────────────────────────

/** Score for a single resume section */
export interface SectionScore {
  /** The section's ID */
  sectionId: string;
  /** The section's type (experience, education, etc.) */
  sectionType: string;
  /** The section's display title (e.g., "Work Experience", "Research Experience") */
  sectionTitle?: string;
  /** Computed score for this section (0-100) */
  score: number;
  /** Maximum possible score (always 100) */
  maxScore: number;
  /** Issues found in this section */
  issues: SectionIssue[];
  /** Whether this score was computed with JD context */
  mode: 'general' | 'jd-specific';
}

/** A single issue within a section analysis */
export interface SectionIssue {
  /** Severity level */
  severity: ATSSeverity;
  /** Issue category (e.g., 'verb-quality', 'quantification', 'length') */
  category: string;
  /** Human-readable message */
  message: string;
  /** Optional improvement suggestion */
  suggestion?: string;
  /** Specific bullet this issue relates to */
  bulletId?: string;
  /** Specific entry this issue relates to */
  entryId?: string;
}
