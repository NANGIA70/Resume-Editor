/**
 * Modern LaTeX Resume Template
 *
 * Clean layout with accent color, inspired by moderncv banking style.
 * Contemporary and professional, suitable for tech and startups.
 *
 * Packages: geometry, hyperref, titlesec, enumitem, xcolor, fancyhdr,
 *           fontenc (T1), lmodern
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
 * Render a ResumeDocument using the Modern template.
 * Produces a complete .tex string ready for pdflatex compilation.
 */
export function renderModernTemplate(doc: ResumeDocument): string {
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
\\usepackage{xcolor}
\\usepackage{fancyhdr}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}

% Accent color: professional blue
\\definecolor{accent}{HTML}{2B6CB0}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}

% Section formatting: colored rule
\\titleformat{\\section}{\\Large\\bfseries\\color{accent}}{}{0em}{}[{\\color{accent}\\titlerule[0.8pt]}]
\\titlespacing*{\\section}{0pt}{8pt}{6pt}`;
}

function renderHeader(meta: import('@/types/resume').ResumeMetadata): string {
  const name = `{\\huge\\bfseries ${escapeLatex(meta.firstName)} ${escapeLatex(meta.lastName)}}`;
  const contactParts = buildContactParts(meta, {
    separator: ' | ',
    useHref: true,
  });
  const contactLine = contactParts.join(' \\textcolor{accent}{$|$} ');

  const lines: string[] = [];
  lines.push(name);
  lines.push('\\\\[4pt]');

  if (contactLine) {
    lines.push(contactLine);
  }

  if (meta.summary) {
    lines.push('\\\\[6pt]');
    lines.push(`\\small\\textit{${escapeLatex(meta.summary)}}`);
  }

  lines.push('\\\\[2pt]');
  lines.push(`{\\color{accent}\\rule{\\textwidth}{0.4pt}}`);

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
    .join('\n\\vspace{6pt}\n');

  return `${sectionHeader}\n${renderedEntries}`;
}

function renderSkillsSection(section: ResumeSection): string {
  const entries = getVisibleEntries(section);
  return entries
    .map((entry) => renderSkillEntry(entry))
    .join('\\\\[3pt]\n');
}

function renderEntry(
  entry: ResumeEntry,
  sectionType: import('@/types/resume').ResumeSectionType
): string {
  const lines: string[] = [];

  // Title with accent-colored organization
  const titleParts: string[] = [];
  titleParts.push(`\\textbf{${escapeLatex(entry.title)}}`);

  if (entry.organization) {
    titleParts.push(` \\textcolor{accent}{@} ${escapeLatex(entry.organization)}`);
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
    lines.push(`${titleParts.join('')} \\hfill \\textit{${datePart}}`);
  } else {
    lines.push(titleParts.join(''));
  }

  // Location on second line
  if (locationPart) {
    lines.push(`\\textit{\\small ${locationPart}}`);
  }

  // URL if present
  if (entry.url) {
    lines.push(
      `\\href{${escapeLatexUrl(entry.url)}}{\\textcolor{accent}{${escapeLatex(entry.url)}}}`
    );
  }

  // Bullets
  const visibleBullets = getVisibleBullets(entry);
  if (visibleBullets.length > 0) {
    if (sectionType === 'education') {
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
