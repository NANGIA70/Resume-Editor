/**
 * Classic LaTeX Resume Template
 *
 * Traditional single-column layout inspired by rover-resume.
 * Conservative and professional, suitable for traditional industries.
 *
 * Packages: geometry, hyperref, titlesec, enumitem, fontenc (T1), lmodern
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
 * Render a ResumeDocument using the Classic template.
 * Produces a complete .tex string ready for pdflatex compilation.
 */
export function renderClassicTemplate(doc: ResumeDocument): string {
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
\\usepackage[margin=0.75in]{geometry}
\\usepackage[hidelinks]{hyperref}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}

% Section formatting: uppercase with rule underneath
\\titleformat{\\section}{\\large\\bfseries\\uppercase}{}{0em}{}[\\titlerule]
\\titlespacing*{\\section}{0pt}{6pt}{4pt}`;
}

function renderHeader(meta: import('@/types/resume').ResumeMetadata): string {
  const name = `{\\LARGE\\bfseries ${escapeLatex(meta.firstName)} ${escapeLatex(meta.lastName)}}`;
  const contactParts = buildContactParts(meta, {
    separator: ' | ',
    useHref: true,
  });
  const contactLine = contactParts.join(' $|$ ');

  const lines: string[] = [
    '\\begin{center}',
    `${name}\\\\[2pt]`,
  ];

  if (contactLine) {
    lines.push(contactLine);
  }

  if (meta.summary) {
    lines.push(`\\\\[4pt]`);
    lines.push(`\\small ${escapeLatex(meta.summary)}`);
  }

  lines.push('\\end{center}');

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
    .join('\n\\vspace{4pt}\n');

  return `${sectionHeader}\n${renderedEntries}`;
}

function renderSkillsSection(section: ResumeSection): string {
  const entries = getVisibleEntries(section);
  return entries.map((entry) => renderSkillEntry(entry)).join('\\\\[2pt]\n');
}

function renderEntry(
  entry: ResumeEntry,
  sectionType: import('@/types/resume').ResumeSectionType
): string {
  const lines: string[] = [];

  // Title line with organization and dates
  const titleParts: string[] = [];
  titleParts.push(`\\textbf{${escapeLatex(entry.title)}}`);

  if (entry.organization) {
    titleParts.push(` -- ${escapeLatex(entry.organization)}`);
  }

  const datePart =
    entry.startDate || entry.endDate
      ? renderDateRange(entry.startDate, entry.endDate)
      : '';

  const locationPart = entry.location
    ? escapeLatex(entry.location)
    : '';

  // First line: title + org, right-aligned date
  if (datePart) {
    lines.push(
      `${titleParts.join('')} \\hfill ${datePart}`
    );
  } else {
    lines.push(titleParts.join(''));
  }

  // Second line: location if present
  if (locationPart) {
    lines.push(`\\textit{${locationPart}}`);
  }

  // URL if present
  if (entry.url) {
    lines.push(
      `\\href{${escapeLatexUrl(entry.url)}}{${escapeLatex(entry.url)}}`
    );
  }

  // Bullets
  const visibleBullets = getVisibleBullets(entry);
  if (visibleBullets.length > 0) {
    if (sectionType === 'education') {
      // Education: render first bullet as inline description
      lines.push(escapeLatex(visibleBullets[0].text));
      if (visibleBullets.length > 1) {
        lines.push(
          renderBulletList(visibleBullets.slice(1), {
            nosep: true,
            leftmargin: '*',
          })
        );
      }
    } else {
      lines.push(
        renderBulletList(visibleBullets, { nosep: true, leftmargin: '*' })
      );
    }
  }

  return lines.join('\n');
}
