/**
 * Tailoring Validator
 *
 * Post-processing validation for Claude tailoring output.
 * Checks structural integrity, scope enforcement per intensity level,
 * source attribution, and valid references.
 */

import type { ResumeDocument } from '@/types/resume';
import type { IntensityLevel } from '@/types/job-description';
import type { ExperienceBankEntry } from '@/types/experience-bank';
import type {
  TailoringResult,
  TailoringValidationResult,
} from '@/types/tailoring';

/**
 * Validate a TailoringResult against the original document and intensity constraints.
 *
 * @param result - The tailoring result to validate
 * @param originalDoc - The original resume document
 * @param bankEntries - Available bank entries (for swap validation)
 * @param intensity - The intensity level used for tailoring
 * @returns Validation result with errors and warnings
 */
export function validateTailoringResult(
  result: TailoringResult,
  originalDoc: ResumeDocument,
  bankEntries: ExperienceBankEntry[],
  intensity: IntensityLevel
): TailoringValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Build lookup sets from original document
  const sectionIds = new Set<string>();
  const entryIds = new Set<string>();
  const bulletIds = new Set<string>();

  for (const section of originalDoc.sections) {
    sectionIds.add(section.id);
    for (const entry of section.entries) {
      entryIds.add(entry.id);
      for (const bullet of entry.bullets) {
        bulletIds.add(bullet.id);
      }
    }
  }

  // Build bank entry lookup
  const bankEntryIds = new Set<string>(bankEntries.map((e) => e.id));

  // Validate each bullet suggestion
  for (let i = 0; i < result.suggestions.length; i++) {
    const suggestion = result.suggestions[i];
    const prefix = `suggestions[${i}]`;

    // Check sectionId exists
    if (!sectionIds.has(suggestion.sectionId)) {
      errors.push(`${prefix}: sectionId "${suggestion.sectionId}" not found in document`);
    }

    // Check entryId exists
    if (!entryIds.has(suggestion.entryId)) {
      errors.push(`${prefix}: entryId "${suggestion.entryId}" not found in document`);
    }

    // Check bulletId exists (for non-add actions)
    if (suggestion.action !== 'add' && suggestion.bulletId !== null) {
      if (!bulletIds.has(suggestion.bulletId)) {
        errors.push(`${prefix}: bulletId "${suggestion.bulletId}" not found in document`);
      }
    }

    // Intensity-level scope enforcement
    switch (intensity) {
      case 'keyword':
        // Keyword level: only rewrite and keep actions allowed
        if (suggestion.action === 'add') {
          errors.push(`${prefix}: action "add" not allowed at keyword intensity level`);
        }
        if (suggestion.action === 'remove') {
          errors.push(`${prefix}: action "remove" not allowed at keyword intensity level`);
        }
        break;

      case 'minor':
        // Minor level: add is OK for bullet splits (sourceId should reference original bullet)
        // but entry-level add/remove is blocked at the prompt level
        break;

      case 'balanced':
      case 'restart':
        // Balanced/restart: require sourceId on add actions for traceability
        if (suggestion.action === 'add' && !suggestion.sourceId) {
          warnings.push(
            `${prefix}: "add" action at ${intensity} level should have sourceId for attribution`
          );
        }
        break;
    }
  }

  // Validate swap suggestions
  for (let i = 0; i < result.swapSuggestions.length; i++) {
    const swap = result.swapSuggestions[i];
    const prefix = `swapSuggestions[${i}]`;

    // Check sectionId exists
    if (!sectionIds.has(swap.sectionId)) {
      errors.push(`${prefix}: sectionId "${swap.sectionId}" not found in document`);
    }

    // Check currentEntryId exists
    if (!entryIds.has(swap.currentEntryId)) {
      errors.push(`${prefix}: currentEntryId "${swap.currentEntryId}" not found in document`);
    }

    // Check suggestedBankEntryId exists in bank
    if (!bankEntryIds.has(swap.suggestedBankEntryId)) {
      errors.push(
        `${prefix}: suggestedBankEntryId "${swap.suggestedBankEntryId}" not found in experience bank`
      );
    }

    // Swap suggestions only allowed at balanced and restart levels
    if (intensity === 'keyword' || intensity === 'minor') {
      errors.push(`${prefix}: swap suggestions not allowed at "${intensity}" intensity level`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
