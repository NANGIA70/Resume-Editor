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
/** Common Unicode characters mapped to their LaTeX equivalents */
const UNICODE_TO_LATEX: Record<string, string> = {
  '\u2013': '--',           // en dash
  '\u2014': '---',          // em dash
  '\u2026': '\\ldots{}',    // ellipsis
  '\u201C': '``',           // left double quote
  '\u201D': "''",           // right double quote
  '\u2018': '`',            // left single quote
  '\u2019': "'",            // right single quote
  '\u00A0': '~',            // non-breaking space
  '\u2022': '\\textbullet{}', // bullet
  '\u2023': '\\textbullet{}', // triangular bullet
  '\u00B7': '\\textperiodcentered{}', // middle dot
  '\u2192': '\\textrightarrow{}', // right arrow
  '\u2190': '\\textleftarrow{}',  // left arrow
  '\u2264': '\\leq{}',     // ≤
  '\u2265': '\\geq{}',     // ≥
  '\u00B1': '\\textpm{}',  // ±
  '\u00D7': '\\texttimes{}', // ×
  '\u00F7': '\\textdiv{}', // ÷
  '\u221E': '\\infty{}',   // ∞
  '\u03B1': '$\\alpha$',   // α
  '\u03B2': '$\\beta$',    // β
  '\u03B3': '$\\gamma$',   // γ
  '\u03B4': '$\\delta$',   // δ
  '\u03B5': '$\\epsilon$', // ε
  '\u03B8': '$\\theta$',   // θ
  '\u03BB': '$\\lambda$',  // λ
  '\u03BC': '$\\mu$',      // μ
  '\u03C0': '$\\pi$',      // π
  '\u03C3': '$\\sigma$',   // σ
};

export function escapeLatex(text: string): string {
  if (!text) return '';

  // escape-latex handles the 10 special characters:
  // # $ % & \ ^ _ { } ~
  let escaped = lescape(text);

  // Replace known Unicode characters with LaTeX equivalents
  for (const [char, replacement] of Object.entries(UNICODE_TO_LATEX)) {
    escaped = escaped.replaceAll(char, replacement);
  }

  // Strip any remaining non-ASCII characters that pdflatex can't handle
  // (replace with empty string rather than crashing compilation)
  escaped = escaped.replace(/[^\x00-\x7F]/g, (ch) => {
    console.warn(`[escape] Stripping unsupported Unicode character: U+${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
    return '';
  });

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
