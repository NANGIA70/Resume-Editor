/**
 * Minimal LaTeX Resume Template
 *
 * Ultra-clean, content-dense layout inspired by ats-cv / FAANGPath.
 * Minimal packages for maximum ATS compatibility.
 *
 * Packages: geometry, hyperref, enumitem (NO titlesec, NO xcolor, NO fancyhdr)
 */

import { escapeLatex, escapeLatexUrl } from '../escape';
import type { ResumeDocument, ResumeSection, ResumeEntry } from '@/types/resume';
import {
  getVisibleSections,
  getVisibleEntries,
  getVisibleBullets,
  buildContactParts,
  renderDateRange,
  renderBulletList,
  renderSkillEntry,
} from './helpers';

/**
 * Render a ResumeDocument using the Minimal template.
 * Produces a complete .tex string ready for pdflatex compilation.
 */
export function renderMinimalTemplate(doc: ResumeDocument): string {
  const preamble = renderPreamble();
  const header = renderHeader(doc.metadata);
  const sections = getVisibleSections(doc);
  const body = sections.map((s) => renderSection(s)).join('\n\n');

  return `${preamble}

\\begin{document}
${header}

${body}
\\end{document}`;
}

function renderPreamble(): string {
  return `\\documentclass[11pt,a4paper]{article}
\\usepackage[margin=0.5in]{geometry}
\\usepackage[hidelinks]{hyperref}
\\usepackage{enumitem}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0pt}

% Minimal section formatting: bold uppercase, no rules
\\renewcommand{\\section}[1]{\\vspace{6pt}{\\large\\bfseries\\MakeUppercase{#1}}\\vspace{2pt}\\par}`;
}

function renderHeader(meta: import('@/types/resume').ResumeMetadata): string {
  const name = `{\\Large\\bfseries ${escapeLatex(meta.firstName)} ${escapeLatex(meta.lastName)}}`;
  const contactParts = buildContactParts(meta, {
    separator: ' | ',
    useHref: true,
  });
  const contactLine = contactParts.join(' $\\cdot$ ');

  const lines: string[] = [];
  lines.push(name);

  if (contactLine) {
    lines.push(`\\\\[2pt]`);
    lines.push(`\\small ${contactLine}`);
  }

  if (meta.summary) {
    lines.push('\\\\[3pt]');
    lines.push(`\\small ${escapeLatex(meta.summary)}`);
  }

  return lines.join('\n');
}

function renderSection(section: ResumeSection): string {
  const sectionHeader = `\\section{${escapeLatex(section.title)}}`;

  if (section.type === 'skills') {
    return `${sectionHeader}\n${renderSkillsSection(section)}`;
  }

  const entries = getVisibleEntries(section);
  const renderedEntries = entries
    .map((entry) => renderEntry(entry, section.type))
    .join('\n\\vspace{2pt}\n');

  return `${sectionHeader}\n${renderedEntries}`;
}

function renderSkillsSection(section: ResumeSection): string {
  const entries = getVisibleEntries(section);
  return entries.map((entry) => renderSkillEntry(entry)).join('\\\\[1pt]\n');
}

function renderEntry(
  entry: ResumeEntry,
  sectionType: import('@/types/resume').ResumeSectionType
): string {
  const lines: string[] = [];

  // Compact title line
  const titleParts: string[] = [];
  titleParts.push(`\\textbf{${escapeLatex(entry.title)}}`);

  if (entry.organization) {
    titleParts.push(`, ${escapeLatex(entry.organization)}`);
  }

  if (entry.location) {
    titleParts.push(`, ${escapeLatex(entry.location)}`);
  }

  const datePart =
    entry.startDate || entry.endDate
      ? renderDateRange(entry.startDate, entry.endDate)
      : '';

  // Single line: title, org, location -- date
  if (datePart) {
    lines.push(`${titleParts.join('')} \\hfill ${datePart}`);
  } else {
    lines.push(titleParts.join(''));
  }

  // URL if present
  if (entry.url) {
    lines.push(
      `\\href{${escapeLatexUrl(entry.url)}}{${escapeLatex(entry.url)}}`
    );
  }

  // Bullets with tighter spacing
  const visibleBullets = getVisibleBullets(entry);
  if (visibleBullets.length > 0) {
    if (sectionType === 'education') {
      lines.push(`\\small ${escapeLatex(visibleBullets[0].text)}`);
      if (visibleBullets.length > 1) {
        lines.push(
          renderBulletList(visibleBullets.slice(1), {
            nosep: true,
            leftmargin: '1em',
          })
        );
      }
    } else {
      lines.push(
        renderBulletList(visibleBullets, { nosep: true, leftmargin: '1em' })
      );
    }
  }

  return lines.join('\n');
}
