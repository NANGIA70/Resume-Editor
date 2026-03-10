/**
 * ResumeDocument TypeScript Data Model
 *
 * The dependency root for the entire application. Every subsequent phase --
 * PDF parsing, AI rewriting, LaTeX generation, visual editor -- reads from
 * and writes to this model.
 */

/** Top-level document model -- the single source of truth */
export interface ResumeDocument {
  id: string;
  metadata: ResumeMetadata;
  sections: ResumeSection[];
  templateId: string;
  /** Raw LaTeX source from user upload. When present, compilation uses this instead of template rendering. */
  rawLatex?: string;
  createdAt: string;
  updatedAt: string;
}

/** Contact and personal information */
export interface ResumeMetadata {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  summary?: string;
}

/** Supported section types */
export type ResumeSectionType =
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'awards'
  | 'volunteer'
  | 'publications'
  | 'custom';

/** A resume section (Experience, Education, Skills, etc.) */
export interface ResumeSection {
  id: string;
  type: ResumeSectionType;
  title: string;
  order: number;
  entries: ResumeEntry[];
  visible: boolean;
}

/** A single entry within a section */
export interface ResumeEntry {
  id: string;
  title: string;
  organization?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  bullets: ResumeBullet[];
  skills: string[];
  bankEntryId?: string;
  visible: boolean;
}

/** An individual bullet point within an entry */
export interface ResumeBullet {
  id: string;
  text: string;
  bankBulletId?: string;
  visible: boolean;
}
