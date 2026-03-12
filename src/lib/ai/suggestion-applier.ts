/**
 * Suggestion Applier
 *
 * Logic for applying and reverting AI tailoring suggestions to a
 * ResumeDocument. Handles all 4 action types (rewrite, add, remove, keep)
 * with document integrity validation after each modification.
 *
 * The applier uses structuredClone for immutability -- the original
 * document is never mutated. Raw LaTeX replacement is attempted via
 * string.replace with graceful fallback if the original text isn't found.
 */

import { nanoid } from 'nanoid';
import type { ResumeDocument, ResumeEntry } from '@/types/resume';
import type { BulletSuggestion } from '@/types/tailoring';
import { resumeDocumentSchema } from '@/lib/resume/schema';

/**
 * Find the section, entry, and optionally bullet targeted by a suggestion.
 * Throws descriptive errors if any reference is invalid.
 */
function findTarget(
  doc: ResumeDocument,
  suggestion: BulletSuggestion
): {
  sectionIndex: number;
  entryIndex: number;
  bulletIndex: number | null;
} {
  const sectionIndex = doc.sections.findIndex(
    (s) => s.id === suggestion.sectionId
  );
  if (sectionIndex === -1) {
    throw new Error(
      `Section not found: "${suggestion.sectionId}". ` +
        `Available sections: ${doc.sections.map((s) => s.id).join(', ')}`
    );
  }

  const section = doc.sections[sectionIndex];
  const entryIndex = section.entries.findIndex(
    (e) => e.id === suggestion.entryId
  );
  if (entryIndex === -1) {
    throw new Error(
      `Entry not found: "${suggestion.entryId}" in section "${suggestion.sectionId}". ` +
        `Available entries: ${section.entries.map((e) => e.id).join(', ')}`
    );
  }

  // For add actions, bulletId is null
  if (suggestion.bulletId === null) {
    return { sectionIndex, entryIndex, bulletIndex: null };
  }

  const entry = section.entries[entryIndex];
  const bulletIndex = entry.bullets.findIndex(
    (b) => b.id === suggestion.bulletId
  );
  if (bulletIndex === -1) {
    throw new Error(
      `Bullet not found: "${suggestion.bulletId}" in entry "${suggestion.entryId}". ` +
        `Available bullets: ${entry.bullets.map((b) => b.id).join(', ')}`
    );
  }

  return { sectionIndex, entryIndex, bulletIndex };
}

/**
 * Attempt to replace original text with new text in rawLatex.
 * Returns the modified rawLatex string, or the original if the text wasn't found.
 */
function replaceInRawLatex(
  rawLatex: string,
  originalText: string,
  newText: string
): string {
  if (!originalText || !rawLatex.includes(originalText)) {
    return rawLatex;
  }
  return rawLatex.replace(originalText, newText);
}

/**
 * Apply a single suggestion to a ResumeDocument.
 *
 * - rewrite: Replaces bullet text with suggestedText
 * - add: Appends a new bullet to the target entry
 * - remove: Sets bullet visible=false (soft remove)
 * - keep: Returns document unchanged
 *
 * The document is deep-cloned before modification to ensure immutability.
 * Validates the resulting document against resumeDocumentSchema.
 *
 * @param doc - The current resume document
 * @param suggestion - The suggestion to apply
 * @returns A new ResumeDocument with the suggestion applied
 * @throws If the suggestion references a non-existent section/entry/bullet
 * @throws If the resulting document fails schema validation
 */
export function applySuggestion(
  doc: ResumeDocument,
  suggestion: BulletSuggestion
): ResumeDocument {
  if (suggestion.action === 'keep') {
    return structuredClone(doc);
  }

  const { sectionIndex, entryIndex, bulletIndex } = findTarget(doc, suggestion);
  const clone = structuredClone(doc);
  const entry = clone.sections[sectionIndex].entries[entryIndex];

  switch (suggestion.action) {
    case 'rewrite': {
      if (bulletIndex === null) {
        throw new Error('Bullet ID required for rewrite action');
      }
      const originalText = entry.bullets[bulletIndex].text;
      entry.bullets[bulletIndex].text = suggestion.suggestedText;

      // Attempt raw LaTeX replacement
      if (clone.rawLatex) {
        clone.rawLatex = replaceInRawLatex(
          clone.rawLatex,
          originalText,
          suggestion.suggestedText
        );
      }
      break;
    }

    case 'add': {
      const newBullet = {
        id: `bullet-ai-${nanoid(8)}`,
        text: suggestion.suggestedText,
        visible: true,
      };
      entry.bullets.push(newBullet);
      break;
    }

    case 'remove': {
      if (bulletIndex === null) {
        throw new Error('Bullet ID required for remove action');
      }
      entry.bullets[bulletIndex].visible = false;
      break;
    }
  }

  // Update timestamp
  clone.updatedAt = new Date().toISOString();

  // Validate document integrity
  const validation = resumeDocumentSchema.safeParse(clone);
  if (!validation.success) {
    throw new Error(
      `Document validation failed after applying suggestion: ${validation.error.message}`
    );
  }

  return clone;
}

/**
 * Revert a previously applied suggestion.
 *
 * - rewrite: Restores originalText to the bullet
 * - add: Removes the added bullet (by matching suggestedText)
 * - remove: Sets bullet visible=true
 * - keep: Returns document unchanged
 *
 * @param doc - The document to revert the suggestion on
 * @param suggestion - The suggestion to revert
 * @returns A new ResumeDocument with the suggestion reverted
 */
export function revertSuggestion(
  doc: ResumeDocument,
  suggestion: BulletSuggestion
): ResumeDocument {
  if (suggestion.action === 'keep') {
    return structuredClone(doc);
  }

  const clone = structuredClone(doc);

  switch (suggestion.action) {
    case 'rewrite': {
      const { sectionIndex, entryIndex } = findTarget(doc, suggestion);
      const entry = clone.sections[sectionIndex].entries[entryIndex];

      // Find the bullet (it now has suggestedText)
      const bulletIndex = entry.bullets.findIndex(
        (b) => b.id === suggestion.bulletId
      );
      if (bulletIndex !== -1) {
        // Revert rawLatex if present
        if (clone.rawLatex) {
          clone.rawLatex = replaceInRawLatex(
            clone.rawLatex,
            suggestion.suggestedText,
            suggestion.originalText
          );
        }
        entry.bullets[bulletIndex].text = suggestion.originalText;
      }
      break;
    }

    case 'add': {
      const sectionIndex = clone.sections.findIndex(
        (s) => s.id === suggestion.sectionId
      );
      if (sectionIndex === -1) break;

      const entryIndex = clone.sections[sectionIndex].entries.findIndex(
        (e) => e.id === suggestion.entryId
      );
      if (entryIndex === -1) break;

      const entry = clone.sections[sectionIndex].entries[entryIndex];
      // Remove the added bullet (match by text content)
      entry.bullets = entry.bullets.filter(
        (b) => b.text !== suggestion.suggestedText
      );
      break;
    }

    case 'remove': {
      const { sectionIndex, entryIndex, bulletIndex } = findTarget(
        doc,
        suggestion
      );
      if (bulletIndex !== null) {
        clone.sections[sectionIndex].entries[entryIndex].bullets[
          bulletIndex
        ].visible = true;
      }
      break;
    }
  }

  clone.updatedAt = new Date().toISOString();
  return clone;
}

/**
 * Apply all suggestions sequentially to a document.
 *
 * @param doc - The starting document
 * @param suggestions - Array of suggestions to apply
 * @returns The final document after all suggestions have been applied
 */
export function applyAllSuggestions(
  doc: ResumeDocument,
  suggestions: BulletSuggestion[]
): ResumeDocument {
  return suggestions.reduce(
    (currentDoc, suggestion) => applySuggestion(currentDoc, suggestion),
    doc
  );
}
