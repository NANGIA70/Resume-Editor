/**
 * TypeScript interfaces for Job Description domain.
 *
 * Defines the shape of job descriptions, their AI-analyzed requirements,
 * and match score computation structures.
 */

/** Importance level for a JD requirement */
export type ImportanceLevel = 'required' | 'preferred' | 'nice-to-have';

/** Tailoring intensity level */
export type IntensityLevel = 'keyword' | 'minor' | 'balanced' | 'restart';

/**
 * A single requirement extracted from a job description.
 */
export interface JDRequirement {
  /** The skill, technology, or qualification term */
  term: string;
  /** How important this requirement is in the JD */
  importance: ImportanceLevel;
  /** Where in the JD this appears or relevant context */
  context: string;
}

/**
 * Priority weighting for a category of requirements.
 */
export interface JDPriority {
  /** Category name (e.g., "technical skills", "experience", "education") */
  category: string;
  /** Weight from 0 to 1; all priorities should sum to ~1.0 */
  weight: number;
}

/**
 * Structured analysis of a job description, produced by Claude Haiku.
 */
export interface JDAnalysis {
  /** Technical/hard skill requirements */
  hardSkills: JDRequirement[];
  /** Soft skill requirements */
  softSkills: JDRequirement[];
  /** Important keywords and phrases */
  keywords: string[];
  /** Expected experience level (e.g., "senior", "mid", "entry") */
  experienceLevel: string;
  /** Education requirements mentioned */
  educationRequirements: string[];
  /** Industry-specific terminology */
  industryTerms: string[];
  /** Ranked priorities with weights */
  priorities: JDPriority[];
}

/**
 * A saved job description with optional cached analysis.
 */
export interface JobDescription {
  id: string;
  /** User-provided label, e.g., "Senior SWE at Stripe" */
  label: string;
  /** Full JD text */
  content: string;
  /** Extracted keywords (editable by user) */
  keywords: string[] | null;
  /** Cached Claude analysis (null if not yet analyzed or invalidated) */
  analysis: JDAnalysis | null;
  /** Company name */
  companyName: string | null;
  /** Role title */
  roleTitle: string | null;
  /** Link to original posting */
  url: string | null;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
}

/**
 * Match score breakdown by category.
 */
export interface MatchScoreCategory {
  /** Score from 0 to 100 */
  score: number;
  /** Number of matched items */
  matched: number;
  /** Total items in this category */
  total: number;
  /** Individual item details */
  details: Array<{
    term: string;
    found: boolean;
    importance: ImportanceLevel;
  }>;
}

/**
 * Full match score breakdown across all categories.
 */
export interface MatchScoreBreakdown {
  /** Overall match percentage (0-100) */
  overall: number;
  /** Per-category breakdown */
  breakdown: {
    hardSkills: MatchScoreCategory;
    softSkills: MatchScoreCategory;
    keywords: MatchScoreCategory;
    structure: MatchScoreCategory;
  };
}
