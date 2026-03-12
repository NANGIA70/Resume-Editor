/**
 * Tests for the suggestion applier.
 *
 * Verifies that applying and reverting suggestions correctly modifies
 * the ResumeDocument for all 4 action types: rewrite, add, remove, keep.
 * Also tests batch apply, raw LaTeX replacement, and error handling.
 */
import { describe, it, expect } from 'vitest';
import type { ResumeDocument } from '@/types/resume';
import type { BulletSuggestion } from '@/types/tailoring';
import {
  applySuggestion,
  revertSuggestion,
  applyAllSuggestions,
} from '@/lib/ai/suggestion-applier';

// --- Test Fixtures ---

function makeTestDocument(overrides?: Partial<ResumeDocument>): ResumeDocument {
  return {
    id: 'doc-1',
    metadata: {
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
    },
    sections: [
      {
        id: 'sec-exp',
        type: 'experience',
        title: 'Experience',
        order: 0,
        visible: true,
        entries: [
          {
            id: 'entry-1',
            title: 'Software Engineer',
            organization: 'TechCorp',
            bullets: [
              { id: 'bullet-1', text: 'Built REST APIs with Node.js', visible: true },
              { id: 'bullet-2', text: 'Managed team of 5 engineers', visible: true },
              { id: 'bullet-3', text: 'Deployed microservices on AWS', visible: true },
            ],
            skills: ['Node.js', 'AWS'],
            visible: true,
          },
        ],
      },
      {
        id: 'sec-edu',
        type: 'education',
        title: 'Education',
        order: 1,
        visible: true,
        entries: [
          {
            id: 'entry-2',
            title: 'B.S. Computer Science',
            organization: 'MIT',
            bullets: [
              { id: 'bullet-4', text: 'GPA: 3.8/4.0', visible: true },
            ],
            skills: [],
            visible: true,
          },
        ],
      },
    ],
    templateId: 'classic',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeRewriteSuggestion(overrides?: Partial<BulletSuggestion>): BulletSuggestion {
  return {
    sectionId: 'sec-exp',
    entryId: 'entry-1',
    bulletId: 'bullet-1',
    action: 'rewrite',
    originalText: 'Built REST APIs with Node.js',
    suggestedText: 'Architected scalable RESTful APIs using Node.js and Express',
    rationale: 'More impactful language',
    confidence: 'high',
    ...overrides,
  };
}

// --- applySuggestion Tests ---

describe('applySuggestion', () => {
  it('should rewrite bullet text with suggestedText for rewrite action', () => {
    const doc = makeTestDocument();
    const suggestion = makeRewriteSuggestion();

    const result = applySuggestion(doc, suggestion);

    const bullet = result.sections[0].entries[0].bullets[0];
    expect(bullet.text).toBe('Architected scalable RESTful APIs using Node.js and Express');
    expect(bullet.id).toBe('bullet-1');
    expect(bullet.visible).toBe(true);
  });

  it('should not mutate the original document', () => {
    const doc = makeTestDocument();
    const suggestion = makeRewriteSuggestion();

    applySuggestion(doc, suggestion);

    // Original should be unchanged
    expect(doc.sections[0].entries[0].bullets[0].text).toBe('Built REST APIs with Node.js');
  });

  it('should add a new bullet for add action', () => {
    const doc = makeTestDocument();
    const suggestion: BulletSuggestion = {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: null,
      action: 'add',
      originalText: '',
      suggestedText: 'Implemented CI/CD pipeline reducing deploy time by 60%',
      rationale: 'Missing DevOps keyword',
      confidence: 'medium',
    };

    const result = applySuggestion(doc, suggestion);

    const bullets = result.sections[0].entries[0].bullets;
    expect(bullets).toHaveLength(4);
    expect(bullets[3].text).toBe('Implemented CI/CD pipeline reducing deploy time by 60%');
    expect(bullets[3].visible).toBe(true);
  });

  it('should soft-remove bullet by setting visible=false for remove action', () => {
    const doc = makeTestDocument();
    const suggestion: BulletSuggestion = {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: 'bullet-2',
      action: 'remove',
      originalText: 'Managed team of 5 engineers',
      suggestedText: '',
      rationale: 'Not relevant to JD',
      confidence: 'low',
    };

    const result = applySuggestion(doc, suggestion);

    const bullet = result.sections[0].entries[0].bullets[1];
    expect(bullet.visible).toBe(false);
    expect(bullet.text).toBe('Managed team of 5 engineers');
  });

  it('should return document unchanged for keep action', () => {
    const doc = makeTestDocument();
    const suggestion: BulletSuggestion = {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: 'bullet-3',
      action: 'keep',
      originalText: 'Deployed microservices on AWS',
      suggestedText: 'Deployed microservices on AWS',
      rationale: 'Already well-aligned',
      confidence: 'high',
    };

    const result = applySuggestion(doc, suggestion);

    expect(result.sections[0].entries[0].bullets[2].text).toBe('Deployed microservices on AWS');
    expect(result.sections[0].entries[0].bullets[2].visible).toBe(true);
  });

  it('should throw for non-existent section', () => {
    const doc = makeTestDocument();
    const suggestion = makeRewriteSuggestion({ sectionId: 'sec-nonexistent' });

    expect(() => applySuggestion(doc, suggestion)).toThrow(/section/i);
  });

  it('should throw for non-existent entry', () => {
    const doc = makeTestDocument();
    const suggestion = makeRewriteSuggestion({ entryId: 'entry-nonexistent' });

    expect(() => applySuggestion(doc, suggestion)).toThrow(/entry/i);
  });

  it('should throw for non-existent bullet on rewrite action', () => {
    const doc = makeTestDocument();
    const suggestion = makeRewriteSuggestion({ bulletId: 'bullet-nonexistent' });

    expect(() => applySuggestion(doc, suggestion)).toThrow(/bullet/i);
  });

  it('should apply text replacement to rawLatex for rewrite action', () => {
    const rawLatex = '\\item Built REST APIs with Node.js\n\\item Managed team of 5 engineers';
    const doc = makeTestDocument({ rawLatex });
    const suggestion = makeRewriteSuggestion();

    const result = applySuggestion(doc, suggestion);

    expect(result.rawLatex).toContain(
      'Architected scalable RESTful APIs using Node.js and Express'
    );
    expect(result.rawLatex).not.toContain('Built REST APIs with Node.js');
  });

  it('should gracefully handle rawLatex when original text not found', () => {
    const rawLatex = '\\item Some other text that does not match\n\\item Another line';
    const doc = makeTestDocument({ rawLatex });
    const suggestion = makeRewriteSuggestion();

    // Should not throw -- just keeps rawLatex unchanged
    const result = applySuggestion(doc, suggestion);
    expect(result.rawLatex).toBe(rawLatex);
  });
});

// --- revertSuggestion Tests ---

describe('revertSuggestion', () => {
  it('should restore original text for rewrite action', () => {
    const doc = makeTestDocument();
    const suggestion = makeRewriteSuggestion();

    const applied = applySuggestion(doc, suggestion);
    expect(applied.sections[0].entries[0].bullets[0].text).toBe(
      'Architected scalable RESTful APIs using Node.js and Express'
    );

    const reverted = revertSuggestion(applied, suggestion);
    expect(reverted.sections[0].entries[0].bullets[0].text).toBe(
      'Built REST APIs with Node.js'
    );
  });

  it('should remove added bullet for add action', () => {
    const doc = makeTestDocument();
    const addSuggestion: BulletSuggestion = {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: null,
      action: 'add',
      originalText: '',
      suggestedText: 'New bullet text',
      rationale: 'Fill gap',
      confidence: 'medium',
    };

    const applied = applySuggestion(doc, addSuggestion);
    expect(applied.sections[0].entries[0].bullets).toHaveLength(4);

    const reverted = revertSuggestion(applied, addSuggestion);
    expect(reverted.sections[0].entries[0].bullets).toHaveLength(3);
  });

  it('should restore visibility for remove action', () => {
    const doc = makeTestDocument();
    const removeSuggestion: BulletSuggestion = {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: 'bullet-2',
      action: 'remove',
      originalText: 'Managed team of 5 engineers',
      suggestedText: '',
      rationale: 'Not relevant',
      confidence: 'low',
    };

    const applied = applySuggestion(doc, removeSuggestion);
    expect(applied.sections[0].entries[0].bullets[1].visible).toBe(false);

    const reverted = revertSuggestion(applied, removeSuggestion);
    expect(reverted.sections[0].entries[0].bullets[1].visible).toBe(true);
  });

  it('should return document unchanged for keep action', () => {
    const doc = makeTestDocument();
    const keepSuggestion: BulletSuggestion = {
      sectionId: 'sec-exp',
      entryId: 'entry-1',
      bulletId: 'bullet-1',
      action: 'keep',
      originalText: 'Built REST APIs with Node.js',
      suggestedText: 'Built REST APIs with Node.js',
      rationale: 'Fine as-is',
      confidence: 'high',
    };

    const reverted = revertSuggestion(doc, keepSuggestion);
    expect(reverted.sections[0].entries[0].bullets[0].text).toBe(
      'Built REST APIs with Node.js'
    );
  });
});

// --- applyAllSuggestions Tests ---

describe('applyAllSuggestions', () => {
  it('should apply multiple suggestions sequentially', () => {
    const doc = makeTestDocument();
    const suggestions: BulletSuggestion[] = [
      makeRewriteSuggestion(),
      {
        sectionId: 'sec-exp',
        entryId: 'entry-1',
        bulletId: 'bullet-2',
        action: 'remove',
        originalText: 'Managed team of 5 engineers',
        suggestedText: '',
        rationale: 'Not relevant',
        confidence: 'low',
      },
      {
        sectionId: 'sec-exp',
        entryId: 'entry-1',
        bulletId: null,
        action: 'add',
        originalText: '',
        suggestedText: 'Implemented event-driven architecture',
        rationale: 'Relevant keyword',
        confidence: 'medium',
      },
    ];

    const result = applyAllSuggestions(doc, suggestions);

    // Rewrite applied
    expect(result.sections[0].entries[0].bullets[0].text).toBe(
      'Architected scalable RESTful APIs using Node.js and Express'
    );
    // Remove applied
    expect(result.sections[0].entries[0].bullets[1].visible).toBe(false);
    // Add applied
    expect(result.sections[0].entries[0].bullets).toHaveLength(4);
    expect(result.sections[0].entries[0].bullets[3].text).toBe(
      'Implemented event-driven architecture'
    );
  });

  it('should return original document for empty suggestions array', () => {
    const doc = makeTestDocument();
    const result = applyAllSuggestions(doc, []);

    expect(result.sections[0].entries[0].bullets[0].text).toBe(
      'Built REST APIs with Node.js'
    );
  });
});
