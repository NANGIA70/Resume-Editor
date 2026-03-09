import { describe, it, expect } from 'vitest';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import { sampleResume } from '@/lib/resume/fixtures';
import type { ResumeDocument } from '@/types/resume';

describe('ResumeDocument Model', () => {
  it('validates a correct sampleResume through Zod schema', () => {
    const result = resumeDocumentSchema.safeParse(sampleResume);
    expect(result.success).toBe(true);
  });

  it('rejects a document missing required metadata.firstName', () => {
    const invalid = {
      ...sampleResume,
      metadata: {
        ...sampleResume.metadata,
        firstName: undefined,
      },
    };
    const result = resumeDocumentSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('accepts a document with freeform date strings (lenient for in-progress editing)', () => {
    const freeformDateResume: ResumeDocument = {
      ...sampleResume,
      sections: [
        {
          ...sampleResume.sections[0],
          entries: [
            {
              ...sampleResume.sections[0].entries[0],
              startDate: 'June 2023', // Freeform dates accepted for editing flexibility
            },
          ],
        },
        ...sampleResume.sections.slice(1),
      ],
    };
    const result = resumeDocumentSchema.safeParse(freeformDateResume);
    expect(result.success).toBe(true);
  });

  it('accepts a document with empty sections array', () => {
    const emptyDoc: ResumeDocument = {
      ...sampleResume,
      sections: [],
    };
    const result = resumeDocumentSchema.safeParse(emptyDoc);
    expect(result.success).toBe(true);
  });

  it('has Zod inferred type compatible with ResumeDocument interface', () => {
    // This is primarily a compile-time check. If this file compiles,
    // the types are compatible. We also verify at runtime that parse
    // returns a value assignable to ResumeDocument.
    const result = resumeDocumentSchema.parse(sampleResume);
    const doc: ResumeDocument = result;
    expect(doc.id).toBe(sampleResume.id);
    expect(doc.metadata.firstName).toBe('Jane');
    expect(doc.sections).toHaveLength(3);
  });
});
