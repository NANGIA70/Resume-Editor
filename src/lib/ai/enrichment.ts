/**
 * Claude Parse Result Enrichment
 *
 * Takes the raw JSON output from Claude's structured resume parse
 * and enriches it into a full ResumeDocument by adding:
 * - Generated IDs (nanoid) for document, sections, entries, and bullets
 * - visible: true flags on all items
 * - Sequential order indices on sections
 * - Default templateId ('classic')
 * - ISO timestamps for createdAt and updatedAt
 * - Default values for missing optional fields
 *
 * Validates the final output against the Zod schema.
 */

import { nanoid } from 'nanoid';
import type {
  ResumeDocument,
  ResumeSection,
  ResumeEntry,
  ResumeBullet,
  ResumeSectionType,
} from '@/types/resume';
import { resumeDocumentSchema } from '@/lib/resume/schema';

/**
 * The shape of Claude's structured output before enrichment.
 * Bullets are plain strings (not ResumeBullet objects).
 * Missing: id, visible, order, templateId, createdAt, updatedAt.
 */
export interface ClaudeParseResult {
  metadata: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    website?: string;
    summary?: string;
  };
  sections: Array<{
    type: ResumeSectionType;
    title: string;
    entries: Array<{
      title: string;
      organization?: string;
      location?: string;
      startDate?: string;
      endDate?: string;
      url?: string;
      bullets: string[];
      skills: string[];
    }>;
  }>;
}

/**
 * Enrich a Claude parse result into a full ResumeDocument.
 *
 * Adds generated IDs, visibility flags, order indices, template ID,
 * and timestamps. Validates the output against the Zod schema.
 *
 * @param parsed - Raw Claude structured output
 * @param rawLatex - Optional raw LaTeX source to attach (for .tex/.zip uploads)
 * @returns Complete ResumeDocument ready for the client
 * @throws Error if the enriched document fails Zod validation
 */
export function enrichParseResult(parsed: ClaudeParseResult, rawLatex?: string): ResumeDocument {
  const now = new Date().toISOString();

  const sections: ResumeSection[] = (parsed.sections || []).map((section, index) => {
    const entries: ResumeEntry[] = (section.entries || []).map((entry) => {
      const bullets: ResumeBullet[] = (entry.bullets || []).map((bulletText) => ({
        id: nanoid(),
        text: typeof bulletText === 'string' ? bulletText : String(bulletText),
        visible: true,
      }));

      return {
        id: nanoid(),
        title: entry.title || '',
        organization: entry.organization || '',
        location: entry.location || '',
        startDate: entry.startDate || '',
        endDate: entry.endDate || '',
        url: entry.url,
        bullets,
        skills: Array.isArray(entry.skills) ? entry.skills : [],
        visible: true,
      };
    });

    return {
      id: nanoid(),
      type: section.type,
      title: section.title || '',
      order: index,
      entries,
      visible: true,
    };
  });

  const document: ResumeDocument = {
    id: nanoid(),
    metadata: {
      firstName: parsed.metadata?.firstName || '',
      lastName: parsed.metadata?.lastName || '',
      email: parsed.metadata?.email || '',
      phone: parsed.metadata?.phone,
      location: parsed.metadata?.location,
      linkedin: parsed.metadata?.linkedin,
      github: parsed.metadata?.github,
      website: parsed.metadata?.website,
      summary: parsed.metadata?.summary,
    },
    sections,
    templateId: 'classic',
    ...(rawLatex ? { rawLatex } : {}),
    createdAt: now,
    updatedAt: now,
  };

  // Validate against Zod schema
  const validation = resumeDocumentSchema.safeParse(document);
  if (!validation.success) {
    // Log detailed validation errors for debugging
    const issues = validation.error.issues || [];
    console.error(
      '[enrichment] Zod validation failed with',
      issues.length,
      'issues:',
      JSON.stringify(issues, null, 2)
    );
    throw new Error(
      `Enriched document failed validation: ${JSON.stringify(issues)}`
    );
  }

  return document;
}
