/**
 * Resume Parse System Prompt and JSON Schema
 *
 * Defines the system prompt that instructs Claude to parse raw text
 * extracted from a PDF resume into structured sections, and the
 * JSON Schema that constrains Claude's structured output format.
 *
 * The JSON schema does NOT include id, visible, order, templateId,
 * createdAt, or updatedAt -- those are added by the enrichment step.
 */

import type { ResumeSectionType } from '@/types/resume';

/**
 * System prompt for Claude resume parsing.
 * Instructs Claude to parse raw extracted PDF text into structured resume data.
 */
export const RESUME_PARSE_SYSTEM_PROMPT = `You are a resume parser. Given raw text extracted from a PDF resume, parse it into structured sections. The text may have disordered content from multi-column layouts -- use your understanding of resume conventions to reconstruct the correct structure.

Rules:
1. Extract the person's name, email, phone, location, and any URLs (LinkedIn, GitHub, personal website) into metadata.
2. Identify sections by their headings (Experience, Education, Skills, Projects, Certifications, Awards, Volunteer, Publications, or similar variants).
3. For each section, extract entries with title, organization, location, dates, and bullet points.
4. Dates should be in "YYYY-MM" format where possible. Use "Present" for current positions.
5. For skills sections, put the skill items in the "skills" array, not bullets.
6. If a section heading is ambiguous, use the "custom" type.
7. Preserve the original text faithfully -- do NOT rephrase, embellish, or add information not present in the source text.
8. If text appears garbled or interleaved, make your best effort to reconstruct the intended reading order.
9. If you cannot determine a required field (like email), use an empty string rather than making one up.
10. For bullet points, include only the text content without bullet characters or numbering.`;

/** Valid section types for the JSON schema enum */
const SECTION_TYPES: ResumeSectionType[] = [
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'awards',
  'volunteer',
  'publications',
  'custom',
];

/**
 * JSON Schema for Claude's structured output.
 * Matches the ClaudeParseResult type used by the enrichment module.
 *
 * This schema intentionally omits fields added during enrichment:
 * - Document-level: id, templateId, createdAt, updatedAt
 * - Section-level: id, order, visible
 * - Entry-level: id, visible, bankEntryId
 * - Bullet-level: id, visible, bankBulletId (bullets are plain strings here)
 */
export const resumeParseJsonSchema = {
  type: 'object' as const,
  properties: {
    metadata: {
      type: 'object' as const,
      properties: {
        firstName: { type: 'string' as const, description: 'First name of the person' },
        lastName: { type: 'string' as const, description: 'Last name of the person' },
        email: { type: 'string' as const, description: 'Email address' },
        phone: { type: 'string' as const, description: 'Phone number' },
        location: { type: 'string' as const, description: 'City, State or City, Country' },
        linkedin: { type: 'string' as const, description: 'LinkedIn profile URL' },
        github: { type: 'string' as const, description: 'GitHub profile URL' },
        website: { type: 'string' as const, description: 'Personal website URL' },
        summary: { type: 'string' as const, description: 'Professional summary or objective' },
      },
      required: ['firstName', 'lastName', 'email'] as const,
      additionalProperties: false,
    },
    sections: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          type: {
            type: 'string' as const,
            enum: SECTION_TYPES,
            description: 'The category of this resume section',
          },
          title: {
            type: 'string' as const,
            description: 'The section heading as it appears in the resume',
          },
          entries: {
            type: 'array' as const,
            items: {
              type: 'object' as const,
              properties: {
                title: {
                  type: 'string' as const,
                  description: 'Job title, degree, project name, etc.',
                },
                organization: {
                  type: 'string' as const,
                  description: 'Company, university, organization name',
                },
                location: {
                  type: 'string' as const,
                  description: 'Location of the role or organization',
                },
                startDate: {
                  type: 'string' as const,
                  description: 'Start date in YYYY-MM format',
                },
                endDate: {
                  type: 'string' as const,
                  description: 'End date in YYYY-MM format or "Present"',
                },
                url: {
                  type: 'string' as const,
                  description: 'Relevant URL for the entry',
                },
                bullets: {
                  type: 'array' as const,
                  items: { type: 'string' as const },
                  description: 'Bullet point descriptions for this entry',
                },
                skills: {
                  type: 'array' as const,
                  items: { type: 'string' as const },
                  description: 'Skills associated with this entry',
                },
              },
              required: ['title', 'bullets', 'skills'] as const,
              additionalProperties: false,
            },
          },
        },
        required: ['type', 'title', 'entries'] as const,
        additionalProperties: false,
      },
    },
  },
  required: ['metadata', 'sections'] as const,
  additionalProperties: false,
};
