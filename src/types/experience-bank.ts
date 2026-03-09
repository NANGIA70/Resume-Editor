/**
 * Experience Bank Types
 *
 * The experience bank is the user's full professional inventory.
 * It is separate from the active resume and powers AI tailoring in Phase 4.
 */

/** Category of an experience bank entry */
export type ExperienceBankCategory =
  | 'job'
  | 'project'
  | 'education'
  | 'certification'
  | 'skill'
  | 'award'
  | 'volunteer'
  | 'publication';

/** A single bullet point in the experience bank */
export interface ExperienceBankBullet {
  id: string;
  text: string;
  skills: string[];
}

/** A single entry in the experience bank */
export interface ExperienceBankEntry {
  id: string;
  category: ExperienceBankCategory;
  title: string;
  organization?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  description?: string;
  bullets: ExperienceBankBullet[];
  skills: string[];
  relevanceContext?: string;
  sourceResumeId?: string;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
}
