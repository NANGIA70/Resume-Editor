/**
 * Keyword-based experience bank pre-filtering.
 *
 * Ranks bank entries by relevance to JD keywords using case-insensitive
 * substring matching. Runs client-side with no API calls, enabling
 * instant pre-filtering before sending context to Claude.
 */
import type { ExperienceBankEntry } from '@/types/experience-bank';

/**
 * Concatenate all searchable text fields from a bank entry into a single
 * lowercase string for keyword matching.
 */
function getSearchableText(entry: ExperienceBankEntry): string {
  const parts: string[] = [];

  if (entry.title) parts.push(entry.title);
  if (entry.organization) parts.push(entry.organization);
  if (entry.description) parts.push(entry.description);
  if (entry.relevanceContext) parts.push(entry.relevanceContext);

  // Top-level skills
  if (entry.skills && entry.skills.length > 0) {
    parts.push(entry.skills.join(' '));
  }

  // Bullet text and bullet-level skills
  if (entry.bullets && entry.bullets.length > 0) {
    for (const bullet of entry.bullets) {
      if (bullet.text) parts.push(bullet.text);
      if (bullet.skills && bullet.skills.length > 0) {
        parts.push(bullet.skills.join(' '));
      }
    }
  }

  return parts.join(' ').toLowerCase();
}

/**
 * Score a single bank entry's relevance to a set of keywords.
 *
 * Returns a score in the range [0, 1] representing the fraction of
 * unique keywords found in the entry's searchable text.
 *
 * @param entry - A single experience bank entry
 * @param keywords - JD keywords to match against
 * @returns Score from 0 (no matches) to 1 (all keywords found)
 */
export function scoreEntryRelevance(
  entry: ExperienceBankEntry,
  keywords: string[]
): number {
  // Deduplicate keywords (case-insensitive)
  const uniqueKeywords = [
    ...new Set(keywords.map((k) => k.toLowerCase().trim()).filter(Boolean)),
  ];

  if (uniqueKeywords.length === 0) return 0;

  const searchText = getSearchableText(entry);
  let matchCount = 0;

  for (const keyword of uniqueKeywords) {
    if (searchText.includes(keyword)) {
      matchCount++;
    }
  }

  return matchCount / uniqueKeywords.length;
}

/**
 * Pre-filter experience bank entries by JD keyword relevance.
 *
 * Returns the top-K entries ranked by keyword overlap score, excluding
 * any entries with zero matches. Runs entirely client-side.
 *
 * @param entries - All bank entries to consider
 * @param keywords - JD keywords to match against
 * @param topK - Maximum number of entries to return (default 15)
 * @returns Ranked entries sorted by relevance score (highest first)
 */
export function preFilterByKeyword(
  entries: ExperienceBankEntry[],
  keywords: string[],
  topK = 15
): ExperienceBankEntry[] {
  if (entries.length === 0 || keywords.length === 0) return [];

  // Score each entry
  const scored = entries.map((entry) => ({
    entry,
    score: scoreEntryRelevance(entry, keywords),
  }));

  // Filter out zero-match entries, sort descending, limit to topK
  return scored
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(({ entry }) => entry);
}
