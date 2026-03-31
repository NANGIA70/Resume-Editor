/**
 * Shared types for the Resume Lineage Tree feature.
 *
 * Defines tree node structure, diff comparison types, cover letter row,
 * and the buildTree function that assembles flat resume rows into a hierarchy.
 */
import type { ResumeRow } from '@/lib/db/resume-repository';

// ---------------------------------------------------------------------------
// Tree Node
// ---------------------------------------------------------------------------

export interface TreeNode extends ResumeRow {
  children: TreeNode[];
  childCount: number;
}

// ---------------------------------------------------------------------------
// Diff / Comparison
// ---------------------------------------------------------------------------

export interface WordChange {
  value: string;
  type: 'added' | 'removed' | 'unchanged';
}

export interface BulletComparison {
  sectionTitle: string;
  entryTitle: string;
  leftBullet: string | null;
  rightBullet: string | null;
  changes: WordChange[];
  status: 'added' | 'removed' | 'modified' | 'unchanged';
}

// ---------------------------------------------------------------------------
// Cover Letter
// ---------------------------------------------------------------------------

export type CoverLetterFormat = 'table' | 'prose';

export interface CoverLetterRow {
  id: string;
  userId: string;
  resumeId: string;
  jdId: string | null;
  format: CoverLetterFormat;
  content: string;
  latexContent: string | null;
  name: string;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Job Description Row
// ---------------------------------------------------------------------------

export interface JobDescriptionRow {
  id: string;
  userId: string;
  content: string;
  companyName: string | null;
  roleTitle: string | null;
  analysisJson: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Tree Assembly
// ---------------------------------------------------------------------------

/**
 * Assemble flat resume rows into a tree hierarchy.
 *
 * Roots are resumes with parentResumeId === null.
 * Children are grouped by parentResumeId and attached recursively.
 * Each node's childCount reflects the total number of direct children.
 */
export function buildTree(resumes: ResumeRow[]): TreeNode[] {
  const childMap = new Map<string, TreeNode[]>();
  const roots: TreeNode[] = [];

  // First pass: create TreeNode wrappers and bucket by parent
  for (const r of resumes) {
    const node: TreeNode = { ...r, children: [], childCount: 0 };
    if (!r.parentResumeId) {
      roots.push(node);
    } else {
      const siblings = childMap.get(r.parentResumeId) || [];
      siblings.push(node);
      childMap.set(r.parentResumeId, siblings);
    }
  }

  // Second pass: attach children recursively and set childCount
  function attach(node: TreeNode) {
    node.children = childMap.get(node.id) || [];
    node.childCount = node.children.length;
    node.children.forEach(attach);
  }

  roots.forEach(attach);
  return roots;
}
