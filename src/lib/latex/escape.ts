/**
 * LaTeX Escaping Module
 *
 * Provides safe text escaping for insertion into LaTeX documents.
 * All user-facing text in templates must pass through escapeLatex()
 * before being embedded in LaTeX source.
 */

import lescape from 'escape-latex';

/**
 * Escape a plain-text string for safe insertion into a LaTeX document.
 *
 * Handles all 10 LaTeX special characters: # $ % & ~ _ ^ \ { }
 * Also normalizes Unicode smart quotes to LaTeX quote conventions.
 *
 * @param text - The plain-text string to escape
 * @returns The escaped string safe for LaTeX insertion
 */
export function escapeLatex(text: string): string {
  if (!text) return '';

  // escape-latex handles the 10 special characters:
  // # $ % & \ ^ _ { } ~
  let escaped = lescape(text);

  // Normalize smart quotes to LaTeX quote conventions
  escaped = escaped.replace(/\u201C/g, '``');   // left double quote -> ``
  escaped = escaped.replace(/\u201D/g, "''");   // right double quote -> ''
  escaped = escaped.replace(/\u2018/g, '`');    // left single quote -> `
  escaped = escaped.replace(/\u2019/g, "'");    // right single quote -> '

  return escaped;
}

/**
 * Escape text for use inside a \href{URL}{...} first argument.
 *
 * URLs need different escaping than regular text. Only \, %, and #
 * need escaping inside hyperref's \href URL argument. Other special
 * characters like & and _ are valid in URLs.
 *
 * @param url - The URL string to escape for LaTeX \href usage
 * @returns The escaped URL safe for \href{} first argument
 */
export function escapeLatexUrl(url: string): string {
  if (!url) return '';

  return url
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/#/g, '\\#');
}
