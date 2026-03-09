/**
 * Shared rendering helpers for LaTeX templates.
 *
 * Extracted to reduce duplication across Classic, Modern, and Minimal templates.
 * All helpers are pure functions with no side effects.
 */

import { escapeLatex, escapeLatexUrl } from '../escape';
import type {
  ResumeDocument,
  ResumeMetadata,
  ResumeSection,
  ResumeEntry,
  ResumeBullet,
} from '@/types/resume';

/**
 * Format a date string like "2021-03" to "Mar 2021" for display.
 * Handles partial dates like "2021" (returns "2021").
 * Returns "Present" if date is undefined or empty.
 */
export function formatDate(date?: string): string {
  if (!date) return 'Present';

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const parts = date.split('-');
  const year = parts[0];

  if (parts.length >= 2) {
    const monthIndex = parseInt(parts[1], 10) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${months[monthIndex]} ${year}`;
    }
  }

  return year;
}

/**
 * Render a date range string like "Mar 2021 -- Present".
 */
export function renderDateRange(startDate?: string, endDate?: string): string {
  const start = formatDate(startDate);
  const end = formatDate(endDate);
  return `${escapeLatex(start)} -- ${escapeLatex(end)}`;
}

/**
 * Get visible sections sorted by order field.
 */
export function getVisibleSections(doc: ResumeDocument): ResumeSection[] {
  return doc.sections
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);
}

/**
 * Get visible entries from a section.
 * Skips entries with empty titles (newly added entries not yet filled in).
 */
export function getVisibleEntries(section: ResumeSection): ResumeEntry[] {
  return section.entries.filter((e) => e.visible && e.title.trim() !== '');
}

/**
 * Get visible bullets from an entry.
 * Skips bullets with empty text.
 */
export function getVisibleBullets(entry: ResumeEntry): ResumeBullet[] {
  return entry.bullets.filter((b) => b.visible && b.text.trim() !== '');
}

/**
 * Build a contact line array from metadata. Only includes non-empty fields.
 * Returns escaped strings ready for LaTeX insertion.
 */
export function buildContactParts(
  meta: ResumeMetadata,
  options: { separator: string; useHref?: boolean }
): string[] {
  const parts: string[] = [];

  if (meta.email) {
    if (options.useHref) {
      parts.push(
        `\\href{mailto:${escapeLatexUrl(meta.email)}}{${escapeLatex(meta.email)}}`
      );
    } else {
      parts.push(escapeLatex(meta.email));
    }
  }

  if (meta.phone) {
    parts.push(escapeLatex(meta.phone));
  }

  if (meta.location) {
    parts.push(escapeLatex(meta.location));
  }

  if (meta.linkedin) {
    if (options.useHref) {
      parts.push(
        `\\href{${escapeLatexUrl(meta.linkedin)}}{LinkedIn}`
      );
    } else {
      parts.push(escapeLatex(meta.linkedin));
    }
  }

  if (meta.github) {
    if (options.useHref) {
      parts.push(
        `\\href{${escapeLatexUrl(meta.github)}}{GitHub}`
      );
    } else {
      parts.push(escapeLatex(meta.github));
    }
  }

  if (meta.website) {
    if (options.useHref) {
      parts.push(
        `\\href{${escapeLatexUrl(meta.website)}}{${escapeLatex(meta.website)}}`
      );
    } else {
      parts.push(escapeLatex(meta.website));
    }
  }

  return parts;
}

/**
 * Render a bullet list using itemize environment.
 */
export function renderBulletList(
  bullets: ResumeBullet[],
  options: { leftmargin?: string; nosep?: boolean } = {}
): string {
  const visible = bullets.filter((b) => b.visible && b.text.trim() !== '');
  if (visible.length === 0) return '';

  const itemizeOptions: string[] = [];
  if (options.nosep) itemizeOptions.push('nosep');
  if (options.leftmargin) itemizeOptions.push(`leftmargin=${options.leftmargin}`);

  const optStr = itemizeOptions.length > 0 ? `[${itemizeOptions.join(', ')}]` : '';

  const items = visible
    .map((b) => `  \\item ${escapeLatex(b.text)}`)
    .join('\n');

  return `\\begin{itemize}${optStr}\n${items}\n\\end{itemize}`;
}

/**
 * Render a skills entry as "Category: skill1, skill2, skill3"
 */
export function renderSkillEntry(entry: ResumeEntry): string {
  if (!entry.visible) return '';

  const skillList = entry.skills.map((s) => escapeLatex(s)).join(', ');
  return `\\textbf{${escapeLatex(entry.title)}:} ${skillList}`;
}
