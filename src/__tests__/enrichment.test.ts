import { describe, it, expect } from 'vitest';
import { enrichParseResult } from '@/lib/ai/enrichment';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import type { ClaudeParseResult } from '@/lib/ai/enrichment';

/** Minimal valid Claude parse result */
const minimalParseResult: ClaudeParseResult = {
  metadata: {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
  },
  sections: [],
};

/** Full Claude parse result with entries and bullets */
const fullParseResult: ClaudeParseResult = {
  metadata: {
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane@example.com',
    phone: '555-1234',
    location: 'New York, NY',
    linkedin: 'https://linkedin.com/in/janesmith',
    github: 'https://github.com/janesmith',
    website: 'https://janesmith.dev',
    summary: 'Experienced software engineer with 5+ years.',
  },
  sections: [
    {
      type: 'experience',
      title: 'Work Experience',
      entries: [
        {
          title: 'Senior Engineer',
          organization: 'Acme Corp',
          location: 'Remote',
          startDate: '2021-03',
          endDate: 'Present',
          bullets: [
            'Led team of 5 engineers',
            'Built microservices architecture',
          ],
          skills: ['Node.js', 'TypeScript'],
        },
        {
          title: 'Software Engineer',
          organization: 'StartupXYZ',
          bullets: ['Built full-stack features'],
          skills: [],
        },
      ],
    },
    {
      type: 'education',
      title: 'Education',
      entries: [
        {
          title: 'BS Computer Science',
          organization: 'MIT',
          startDate: '2014',
          endDate: '2018',
          bullets: ['GPA: 3.9/4.0'],
          skills: [],
        },
      ],
    },
    {
      type: 'skills',
      title: 'Technical Skills',
      entries: [
        {
          title: 'Languages',
          bullets: [],
          skills: ['TypeScript', 'Python', 'Go'],
        },
      ],
    },
  ],
};

describe('enrichParseResult', () => {
  it('produces output that validates against resumeDocumentSchema', () => {
    const result = enrichParseResult(fullParseResult);
    const validation = resumeDocumentSchema.safeParse(result);
    expect(validation.success).toBe(true);
  });

  it('adds non-empty ID to the document', () => {
    const result = enrichParseResult(minimalParseResult);
    expect(result.id).toBeTruthy();
    expect(typeof result.id).toBe('string');
    expect(result.id.length).toBeGreaterThan(0);
  });

  it('adds non-empty IDs to sections, entries, and bullets', () => {
    const result = enrichParseResult(fullParseResult);

    // Check section IDs
    for (const section of result.sections) {
      expect(section.id).toBeTruthy();
      expect(section.id.length).toBeGreaterThan(0);

      // Check entry IDs
      for (const entry of section.entries) {
        expect(entry.id).toBeTruthy();
        expect(entry.id.length).toBeGreaterThan(0);

        // Check bullet IDs
        for (const bullet of entry.bullets) {
          expect(bullet.id).toBeTruthy();
          expect(bullet.id.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('sets visible=true on all sections', () => {
    const result = enrichParseResult(fullParseResult);
    for (const section of result.sections) {
      expect(section.visible).toBe(true);
    }
  });

  it('sets visible=true on all entries', () => {
    const result = enrichParseResult(fullParseResult);
    for (const section of result.sections) {
      for (const entry of section.entries) {
        expect(entry.visible).toBe(true);
      }
    }
  });

  it('sets visible=true on all bullets', () => {
    const result = enrichParseResult(fullParseResult);
    for (const section of result.sections) {
      for (const entry of section.entries) {
        for (const bullet of entry.bullets) {
          expect(bullet.visible).toBe(true);
        }
      }
    }
  });

  it('sets sequential order indices on sections (0, 1, 2...)', () => {
    const result = enrichParseResult(fullParseResult);
    result.sections.forEach((section, index) => {
      expect(section.order).toBe(index);
    });
  });

  it('sets templateId to "classic"', () => {
    const result = enrichParseResult(minimalParseResult);
    expect(result.templateId).toBe('classic');
  });

  it('sets createdAt and updatedAt to ISO timestamps', () => {
    const before = new Date().toISOString();
    const result = enrichParseResult(minimalParseResult);
    const after = new Date().toISOString();

    expect(result.createdAt).toBeTruthy();
    expect(result.updatedAt).toBeTruthy();
    // Timestamps should be between before and after
    expect(result.createdAt >= before).toBe(true);
    expect(result.updatedAt <= after).toBe(true);
  });

  it('handles missing optional metadata fields gracefully', () => {
    const result = enrichParseResult(minimalParseResult);
    expect(result.metadata.firstName).toBe('John');
    expect(result.metadata.lastName).toBe('Doe');
    expect(result.metadata.email).toBe('john@example.com');
    // Optional fields should be undefined or not set -- schema accepts this
    const validation = resumeDocumentSchema.safeParse(result);
    expect(validation.success).toBe(true);
  });

  it('handles entries with missing optional fields', () => {
    const parseResult: ClaudeParseResult = {
      metadata: {
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
      },
      sections: [
        {
          type: 'experience',
          title: 'Experience',
          entries: [
            {
              title: 'Developer',
              // No organization, location, startDate, endDate, url
              bullets: ['Did stuff'],
              skills: [],
            },
          ],
        },
      ],
    };
    const result = enrichParseResult(parseResult);
    const validation = resumeDocumentSchema.safeParse(result);
    expect(validation.success).toBe(true);
    expect(result.sections[0].entries[0].organization).toBe('');
    expect(result.sections[0].entries[0].bullets).toHaveLength(1);
    expect(result.sections[0].entries[0].skills).toEqual([]);
  });

  it('converts string bullets from Claude into ResumeBullet objects', () => {
    const result = enrichParseResult(fullParseResult);
    const firstEntry = result.sections[0].entries[0];
    expect(firstEntry.bullets).toHaveLength(2);
    expect(firstEntry.bullets[0].text).toBe('Led team of 5 engineers');
    expect(firstEntry.bullets[1].text).toBe('Built microservices architecture');
  });

  it('preserves metadata fields from Claude response', () => {
    const result = enrichParseResult(fullParseResult);
    expect(result.metadata.firstName).toBe('Jane');
    expect(result.metadata.lastName).toBe('Smith');
    expect(result.metadata.email).toBe('jane@example.com');
    expect(result.metadata.phone).toBe('555-1234');
    expect(result.metadata.location).toBe('New York, NY');
    expect(result.metadata.summary).toBe(
      'Experienced software engineer with 5+ years.'
    );
  });

  it('generates unique IDs for different elements', () => {
    const result = enrichParseResult(fullParseResult);
    const allIds: string[] = [result.id];
    for (const section of result.sections) {
      allIds.push(section.id);
      for (const entry of section.entries) {
        allIds.push(entry.id);
        for (const bullet of entry.bullets) {
          allIds.push(bullet.id);
        }
      }
    }
    // All IDs should be unique
    const uniqueIds = new Set(allIds);
    expect(uniqueIds.size).toBe(allIds.length);
  });

  it('attaches rawLatex to document when provided', () => {
    const rawLatex = '\\documentclass{article}\\begin{document}My resume\\end{document}';
    const result = enrichParseResult(minimalParseResult, rawLatex);
    expect(result.rawLatex).toBe(rawLatex);
  });

  it('does not set rawLatex when not provided', () => {
    const result = enrichParseResult(minimalParseResult);
    expect(result.rawLatex).toBeUndefined();
  });

  it('document with rawLatex passes Zod validation', () => {
    const rawLatex = '\\documentclass{article}\\begin{document}Test\\end{document}';
    const result = enrichParseResult(fullParseResult, rawLatex);
    const validation = resumeDocumentSchema.safeParse(result);
    expect(validation.success).toBe(true);
    expect(result.rawLatex).toBe(rawLatex);
  });
});
