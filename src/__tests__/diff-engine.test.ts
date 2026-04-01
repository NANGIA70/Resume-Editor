/**
 * Tests for the diff engine.
 *
 * Verifies word-level bullet diffing (computeBulletDiff),
 * line-level LaTeX diffing (computeLatexDiff),
 * classifyBulletChange classification, and
 * diffResumeDocuments section/bullet matching.
 */
import { describe, it, expect } from 'vitest';
import {
  computeBulletDiff,
  computeLatexDiff,
  classifyBulletChange,
  diffResumeDocuments,
  type WordChange,
  type LineDiff,
} from '@/lib/ai/diff-engine';
import type { ResumeDocument } from '@/types/resume';

describe('computeBulletDiff', () => {
  it('should detect word-level changes in a rewrite', () => {
    const original = 'Managed a team of engineers';
    const suggested = 'Led a cross-functional team of senior engineers';
    const result = computeBulletDiff(original, suggested);

    // Should have some added and removed entries
    const added = result.filter((c) => c.type === 'added');
    const removed = result.filter((c) => c.type === 'removed');

    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBeGreaterThan(0);

    // The combined removed text should contain "Managed"
    const removedText = removed.map((c) => c.text).join('');
    expect(removedText).toContain('Managed');

    // The combined added text should contain "Led" and "cross-functional"
    const addedText = added.map((c) => c.text).join('');
    expect(addedText).toContain('Led');
    expect(addedText).toContain('cross-functional');
  });

  it('should return single unchanged entry for identical strings', () => {
    const text = 'Built microservices with Python and Kubernetes';
    const result = computeBulletDiff(text, text);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('unchanged');
    expect(result[0].text).toBe(text);
  });

  it('should return all added when original is empty', () => {
    const result = computeBulletDiff('', 'New bullet point text');

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('added');
    expect(result[0].text).toBe('New bullet point text');
  });

  it('should return all removed when suggested is empty', () => {
    const result = computeBulletDiff('Old bullet point text', '');

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('removed');
    expect(result[0].text).toBe('Old bullet point text');
  });

  it('should handle special characters (LaTeX chars, Unicode)', () => {
    const original = 'Improved efficiency by 50% using C++ & Java';
    const suggested = 'Improved efficiency by 75% using C++ & Python';
    const result = computeBulletDiff(original, suggested);

    // Should contain changes for the percentage and language
    const added = result.filter((c) => c.type === 'added');
    const removed = result.filter((c) => c.type === 'removed');

    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBeGreaterThan(0);

    // diffWords tokenizes by word boundaries; "75" and "Python" should be in added text
    const addedText = added.map((c) => c.text).join('');
    expect(addedText).toContain('75');
    expect(addedText).toContain('Python');

    const removedText = removed.map((c) => c.text).join('');
    expect(removedText).toContain('50');
    expect(removedText).toContain('Java');
  });

  it('should handle dollar signs and backslashes', () => {
    const original = 'Saved $50,000 in costs using \\textbf{automation}';
    const suggested = 'Saved $100,000 in costs using \\textbf{ML pipelines}';
    const result = computeBulletDiff(original, suggested);

    // Should have changes
    expect(result.length).toBeGreaterThan(1);

    // Combined text of all changes should equal original + suggested parts
    const allTypes = result.map((c) => c.type);
    expect(allTypes).toContain('added');
    expect(allTypes).toContain('removed');
  });

  it('should return correct WordChange type for each entry', () => {
    const result = computeBulletDiff('hello world', 'hello earth');

    for (const change of result) {
      expect(['added', 'removed', 'unchanged']).toContain(change.type);
      expect(typeof change.text).toBe('string');
    }
  });
});

describe('computeLatexDiff', () => {
  it('should detect line-level changes in LaTeX', () => {
    const original = [
      '\\begin{itemize}',
      '\\item Managed a team',
      '\\item Built REST APIs',
      '\\end{itemize}',
    ].join('\n');
    const modified = [
      '\\begin{itemize}',
      '\\item Led a cross-functional team',
      '\\item Built REST APIs',
      '\\item Deployed microservices',
      '\\end{itemize}',
    ].join('\n');

    const result = computeLatexDiff(original, modified);

    const added = result.filter((c) => c.type === 'added');
    const removed = result.filter((c) => c.type === 'removed');

    expect(added.length).toBeGreaterThan(0);
    expect(removed.length).toBeGreaterThan(0);
  });

  it('should return single unchanged for identical LaTeX', () => {
    const latex = '\\section{Experience}\n\\item Built things\n';
    const result = computeLatexDiff(latex, latex);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('unchanged');
    expect(result[0].text).toBe(latex);
  });

  it('should return all added when original LaTeX is empty', () => {
    const modified = '\\item New line\n';
    const result = computeLatexDiff('', modified);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('added');
    expect(result[0].text).toBe(modified);
  });

  it('should return all removed when modified LaTeX is empty', () => {
    const original = '\\item Old line\n';
    const result = computeLatexDiff(original, '');

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('removed');
    expect(result[0].text).toBe(original);
  });

  it('should return correct LineDiff type for each entry', () => {
    const original = '\\item A\n\\item B\n';
    const modified = '\\item A\n\\item C\n';
    const result = computeLatexDiff(original, modified);

    for (const change of result) {
      expect(['added', 'removed', 'unchanged']).toContain(change.type);
      expect(typeof change.text).toBe('string');
    }
  });
});

// ---------------------------------------------------------------------------
// classifyBulletChange
// ---------------------------------------------------------------------------

describe('classifyBulletChange', () => {
  it('should classify all-unchanged as unchanged', () => {
    const changes: WordChange[] = [{ text: 'same text', type: 'unchanged' }];
    expect(classifyBulletChange(changes)).toBe('unchanged');
  });

  it('should classify all-added as added', () => {
    const changes: WordChange[] = [{ text: 'new text', type: 'added' }];
    expect(classifyBulletChange(changes)).toBe('added');
  });

  it('should classify all-removed as removed', () => {
    const changes: WordChange[] = [{ text: 'old text', type: 'removed' }];
    expect(classifyBulletChange(changes)).toBe('removed');
  });

  it('should classify mixed added+removed as modified', () => {
    const changes: WordChange[] = [
      { text: 'Led', type: 'added' },
      { text: 'Managed', type: 'removed' },
      { text: ' a team', type: 'unchanged' },
    ];
    expect(classifyBulletChange(changes)).toBe('modified');
  });

  it('should classify added+unchanged as modified', () => {
    const changes: WordChange[] = [
      { text: 'hello ', type: 'unchanged' },
      { text: 'world', type: 'added' },
    ];
    expect(classifyBulletChange(changes)).toBe('modified');
  });

  it('should classify removed+unchanged as modified', () => {
    const changes: WordChange[] = [
      { text: 'hello ', type: 'unchanged' },
      { text: 'world', type: 'removed' },
    ];
    expect(classifyBulletChange(changes)).toBe('modified');
  });

  it('should handle empty changes as unchanged', () => {
    expect(classifyBulletChange([])).toBe('unchanged');
  });
});

// ---------------------------------------------------------------------------
// diffResumeDocuments
// ---------------------------------------------------------------------------

function makeDoc(overrides: Partial<ResumeDocument> = {}): ResumeDocument {
  return {
    id: 'doc-1',
    metadata: {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
    },
    sections: [],
    templateId: 'default',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  };
}

describe('diffResumeDocuments', () => {
  it('should return empty array for two empty documents', () => {
    const left = makeDoc();
    const right = makeDoc({ id: 'doc-2' });

    const result = diffResumeDocuments(left, right);
    expect(result).toEqual([]);
  });

  it('should detect added bullets when right has new section', () => {
    const left = makeDoc();
    const right = makeDoc({
      id: 'doc-2',
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Built APIs', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });

    const result = diffResumeDocuments(left, right);
    expect(result.length).toBe(1);
    expect(result[0].status).toBe('added');
    expect(result[0].leftBullet).toBeNull();
    expect(result[0].rightBullet).toBe('Built APIs');
  });

  it('should detect removed bullets when left has section right does not', () => {
    const left = makeDoc({
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Built APIs', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });
    const right = makeDoc({ id: 'doc-2' });

    const result = diffResumeDocuments(left, right);
    expect(result.length).toBe(1);
    expect(result[0].status).toBe('removed');
    expect(result[0].leftBullet).toBe('Built APIs');
    expect(result[0].rightBullet).toBeNull();
  });

  it('should detect modified bullets with word-level changes', () => {
    const left = makeDoc({
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Managed a team of engineers', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });
    const right = makeDoc({
      id: 'doc-2',
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Led a cross-functional team of engineers', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });

    const result = diffResumeDocuments(left, right);
    expect(result.length).toBe(1);
    expect(result[0].status).toBe('modified');
    expect(result[0].leftBullet).toBe('Managed a team of engineers');
    expect(result[0].rightBullet).toBe('Led a cross-functional team of engineers');
    expect(result[0].changes.length).toBeGreaterThan(0);
  });

  it('should detect unchanged bullets', () => {
    const section = {
      id: 's1',
      type: 'experience' as const,
      title: 'Experience',
      order: 0,
      visible: true,
      entries: [
        {
          id: 'e1',
          title: 'Engineer',
          organization: 'Acme',
          bullets: [
            { id: 'b1', text: 'Built APIs', visible: true },
          ],
          skills: [],
          visible: true,
        },
      ],
    };
    const left = makeDoc({ sections: [section] });
    const right = makeDoc({ id: 'doc-2', sections: [section] });

    const result = diffResumeDocuments(left, right);
    expect(result.length).toBe(1);
    expect(result[0].status).toBe('unchanged');
  });

  it('should match entries by title and organization', () => {
    const left = makeDoc({
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Built APIs', visible: true },
              ],
              skills: [],
              visible: true,
            },
            {
              id: 'e2',
              title: 'Lead',
              organization: 'Beta',
              bullets: [
                { id: 'b2', text: 'Led team', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });
    const right = makeDoc({
      id: 'doc-2',
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1-new',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1-new', text: 'Built scalable APIs', visible: true },
              ],
              skills: [],
              visible: true,
            },
            {
              id: 'e2-new',
              title: 'Lead',
              organization: 'Beta',
              bullets: [
                { id: 'b2-new', text: 'Led cross-functional team', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });

    const result = diffResumeDocuments(left, right);
    // Should match by title+org even with different IDs
    expect(result.length).toBe(2);
    const modified = result.filter((r) => r.status === 'modified');
    expect(modified.length).toBe(2);
  });

  it('should sort results: modified first, then added, then removed, then unchanged', () => {
    const left = makeDoc({
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Built APIs', visible: true },
                { id: 'b2', text: 'Deployed services', visible: true },
                { id: 'b3', text: 'Wrote docs', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });
    const right = makeDoc({
      id: 'doc-2',
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Built scalable APIs', visible: true },
                { id: 'b3', text: 'Wrote docs', visible: true },
                { id: 'b4', text: 'New bullet', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });

    const result = diffResumeDocuments(left, right);
    // Should have: modified (b1), removed (b2), added (b4), unchanged (b3)
    const statuses = result.map((r) => r.status);
    const order = ['modified', 'added', 'removed', 'unchanged'];
    let lastIdx = -1;
    for (const s of statuses) {
      const idx = order.indexOf(s);
      expect(idx).toBeGreaterThanOrEqual(lastIdx);
      lastIdx = idx;
    }
  });

  it('should match bullets by ID when available', () => {
    const left = makeDoc({
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Original bullet A', visible: true },
                { id: 'b2', text: 'Original bullet B', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });
    const right = makeDoc({
      id: 'doc-2',
      sections: [
        {
          id: 's1',
          type: 'experience',
          title: 'Experience',
          order: 0,
          visible: true,
          entries: [
            {
              id: 'e1',
              title: 'Engineer',
              organization: 'Acme',
              bullets: [
                { id: 'b1', text: 'Modified bullet A', visible: true },
                { id: 'b2', text: 'Original bullet B', visible: true },
              ],
              skills: [],
              visible: true,
            },
          ],
        },
      ],
    });

    const result = diffResumeDocuments(left, right);
    const modified = result.filter((r) => r.status === 'modified');
    const unchanged = result.filter((r) => r.status === 'unchanged');

    expect(modified.length).toBe(1);
    expect(modified[0].leftBullet).toBe('Original bullet A');
    expect(modified[0].rightBullet).toBe('Modified bullet A');
    expect(unchanged.length).toBe(1);
    expect(unchanged[0].leftBullet).toBe('Original bullet B');
  });
});
