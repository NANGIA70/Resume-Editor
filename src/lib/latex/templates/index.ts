/**
 * Template Registry
 *
 * Central mapping of templateId to render functions and metadata.
 * The generateLatex function dispatches to the correct template
 * based on the document's templateId field.
 */

import { renderClassicTemplate } from './classic';
import { renderModernTemplate } from './modern';
import { renderMinimalTemplate } from './minimal';
import type { ResumeDocument } from '@/types/resume';

/** Metadata and render function for a template. */
export interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  render: (doc: ResumeDocument) => string;
}

/** Registry of all available templates. */
export const templates: Record<string, TemplateInfo> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    description:
      'Traditional single-column layout with horizontal rules. Professional and conservative.',
    render: renderClassicTemplate,
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    description:
      'Clean layout with accent colors and modern typography. Contemporary and sharp.',
    render: renderModernTemplate,
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    description:
      'Ultra-clean design with maximum content density. Content-first and information-dense.',
    render: renderMinimalTemplate,
  },
};

/**
 * Generate a complete LaTeX source string from a ResumeDocument.
 * Dispatches to the template specified by doc.templateId.
 *
 * @param doc - The resume document to render
 * @returns Complete .tex source string
 * @throws Error if templateId is not found in the registry
 */
export function generateLatex(doc: ResumeDocument): string {
  const template = templates[doc.templateId];
  if (!template) {
    throw new Error(`Unknown template: ${doc.templateId}`);
  }
  return template.render(doc);
}
