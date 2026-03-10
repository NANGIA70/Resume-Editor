/**
 * LaTeX Text Extractor
 *
 * Extracts readable text from .tex source files by stripping LaTeX commands
 * and converting structure to readable markers. Designed to produce "good enough"
 * text for Claude to parse into structured resume data.
 *
 * This uses regex-based extraction (not a full LaTeX parser) which handles
 * common resume patterns without requiring heavy dependencies.
 */

/**
 * Extract the document body from a LaTeX source string.
 * Returns content between \begin{document} and \end{document}.
 * If no \begin{document} is found, returns the full content.
 */
export function getDocumentBody(texSource: string): string {
  const beginMatch = texSource.indexOf('\\begin{document}');
  const endMatch = texSource.indexOf('\\end{document}');

  if (beginMatch === -1) {
    // No document environment found -- return everything
    return texSource;
  }

  const start = beginMatch + '\\begin{document}'.length;
  const end = endMatch === -1 ? texSource.length : endMatch;

  return texSource.slice(start, end);
}

/**
 * Extract readable text from a LaTeX source string.
 *
 * Strips LaTeX commands, converts structural elements to readable markers,
 * and produces clean text suitable for sending to Claude for resume parsing.
 *
 * @param texSource - Complete .tex file content
 * @returns Readable text with LaTeX commands stripped
 */
export function extractTextFromTex(texSource: string): string {
  // Step 1: Get document body (strip preamble)
  let text = getDocumentBody(texSource);

  // Step 2: Remove comments (lines starting with %, but not escaped \%)
  text = text.replace(/(?<!\\)%.*$/gm, '');

  // Step 3: Convert section/subsection headings to readable markers
  text = text.replace(/\\section\*?\{([^}]*)\}/g, '\n## $1\n');
  text = text.replace(/\\subsection\*?\{([^}]*)\}/g, '\n### $1\n');
  text = text.replace(/\\subsubsection\*?\{([^}]*)\}/g, '\n#### $1\n');

  // Step 4: Convert \href{url}{text} to "text (url)"
  text = text.replace(/\\href\{([^}]*)\}\{([^}]*)\}/g, '$2 ($1)');

  // Step 5: Strip formatting commands but keep content
  text = text.replace(/\\textbf\{([^}]*)\}/g, '$1');
  text = text.replace(/\\textit\{([^}]*)\}/g, '$1');
  text = text.replace(/\\emph\{([^}]*)\}/g, '$1');
  text = text.replace(/\\underline\{([^}]*)\}/g, '$1');
  text = text.replace(/\\textsc\{([^}]*)\}/g, '$1');
  text = text.replace(/\\textrm\{([^}]*)\}/g, '$1');
  text = text.replace(/\\textsf\{([^}]*)\}/g, '$1');
  text = text.replace(/\\texttt\{([^}]*)\}/g, '$1');

  // Step 6: Convert \item to bullet markers
  text = text.replace(/\\item\s*/g, '- ');

  // Step 7: Remove \begin{...} and \end{...} environment markers
  text = text.replace(/\\begin\{[^}]*\}/g, '');
  text = text.replace(/\\end\{[^}]*\}/g, '');

  // Step 8: Strip remaining \command{content} patterns -- keep content in braces
  // This handles custom/unknown commands gracefully
  text = text.replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1');

  // Step 9: Remove remaining backslash commands without braces
  // e.g., \vspace, \hfill, \newline, \\, \noindent, etc.
  text = text.replace(/\\[a-zA-Z]+(\[[^\]]*\])?/g, '');
  text = text.replace(/\\\\/g, '');

  // Step 10: Clean up braces and special characters
  text = text.replace(/[{}]/g, '');
  text = text.replace(/~/g, ' ');

  // Step 11: Collapse multiple blank lines to single blank line
  text = text.replace(/\n{3,}/g, '\n\n');

  // Step 12: Trim whitespace
  text = text.trim();

  return text;
}
