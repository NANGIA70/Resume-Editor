/**
 * Tests for LaTeX text extraction from .tex files.
 *
 * extractTextFromTex strips LaTeX commands and produces readable text
 * suitable for sending to Claude for structured resume parsing.
 *
 * getDocumentBody extracts content between \begin{document} and \end{document}.
 */
import { describe, it, expect } from 'vitest';

describe('extractTextFromTex', () => {
  let extractTextFromTex: (texSource: string) => string;

  beforeAll(async () => {
    const mod = await import('@/lib/tex/extractor');
    extractTextFromTex = mod.extractTextFromTex;
  });

  it('strips LaTeX comments (lines starting with %)', () => {
    const tex = `\\begin{document}
% This is a comment
Real content here.
% Another comment
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('Real content here.');
    expect(result).not.toContain('This is a comment');
    expect(result).not.toContain('Another comment');
  });

  it('removes preamble (everything before \\begin{document})', () => {
    const tex = `\\documentclass{article}
\\usepackage[utf8]{inputenc}
\\title{My Resume}
\\begin{document}
Hello world
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).not.toContain('documentclass');
    expect(result).not.toContain('usepackage');
    expect(result).toContain('Hello world');
  });

  it('converts \\section{Title} to readable markers', () => {
    const tex = `\\begin{document}
\\section{Work Experience}
Some content.
\\subsection{Company A}
More content.
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('## Work Experience');
    expect(result).toContain('### Company A');
  });

  it('strips \\textbf, \\textit, and \\emph but keeps content', () => {
    const tex = `\\begin{document}
\\textbf{Bold text} and \\textit{italic text} and \\emph{emphasized text}.
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('Bold text');
    expect(result).toContain('italic text');
    expect(result).toContain('emphasized text');
    expect(result).not.toContain('\\textbf');
    expect(result).not.toContain('\\textit');
    expect(result).not.toContain('\\emph');
  });

  it('converts \\href{url}{text} to "text (url)"', () => {
    const tex = `\\begin{document}
\\href{https://example.com}{My Website}
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('My Website (https://example.com)');
  });

  it('converts \\item to bullet markers', () => {
    const tex = `\\begin{document}
\\begin{itemize}
\\item First item
\\item Second item
\\end{itemize}
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('- First item');
    expect(result).toContain('- Second item');
  });

  it('removes \\begin{...} and \\end{...} environment markers', () => {
    const tex = `\\begin{document}
\\begin{itemize}
\\item Content
\\end{itemize}
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).not.toContain('\\begin{itemize}');
    expect(result).not.toContain('\\end{itemize}');
  });

  it('strips remaining backslash commands without braces', () => {
    const tex = `\\begin{document}
Content\\vspace{10pt}more content\\hfill right
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).not.toContain('\\vspace');
    expect(result).not.toContain('\\hfill');
    expect(result).toContain('Content');
    expect(result).toContain('more content');
  });

  it('handles unknown/custom commands gracefully (no crash)', () => {
    const tex = `\\begin{document}
\\customresumesection{Engineering}
\\myspecialcommand[option]{value}
Regular text.
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('Regular text.');
    // Should not throw
  });

  it('collapses multiple blank lines to single blank line', () => {
    const tex = `\\begin{document}
First line.



Second line.
\\end{document}`;
    const result = extractTextFromTex(tex);
    // Should not have more than 2 consecutive newlines
    expect(result).not.toMatch(/\n{3,}/);
    expect(result).toContain('First line.');
    expect(result).toContain('Second line.');
  });

  it('handles a realistic resume LaTeX snippet', () => {
    const tex = `\\documentclass[11pt]{article}
\\usepackage{enumitem}
\\begin{document}
\\section{Education}
\\textbf{MIT} -- Cambridge, MA \\\\
\\textit{BS Computer Science} \\hfill 2014 -- 2018
\\begin{itemize}
\\item GPA: 3.9/4.0
\\item Dean's List all semesters
\\end{itemize}
\\section{Skills}
\\textbf{Languages:} Python, TypeScript, Go
\\end{document}`;
    const result = extractTextFromTex(tex);
    expect(result).toContain('## Education');
    expect(result).toContain('MIT');
    expect(result).toContain('BS Computer Science');
    expect(result).toContain('- GPA: 3.9/4.0');
    expect(result).toContain('## Skills');
    expect(result).toContain('Python, TypeScript, Go');
  });
});

describe('getDocumentBody', () => {
  let getDocumentBody: (texSource: string) => string;

  beforeAll(async () => {
    const mod = await import('@/lib/tex/extractor');
    getDocumentBody = mod.getDocumentBody;
  });

  it('extracts content between \\begin{document} and \\end{document}', () => {
    const tex = `\\documentclass{article}
\\begin{document}
Hello world
\\end{document}`;
    const result = getDocumentBody(tex);
    expect(result.trim()).toBe('Hello world');
  });

  it('returns full content when no \\begin{document} found', () => {
    const tex = `Hello world without document environment`;
    const result = getDocumentBody(tex);
    expect(result).toContain('Hello world without document environment');
  });

  it('removes \\end{document} and content after it', () => {
    const tex = `\\begin{document}
Content here
\\end{document}
Stuff after end`;
    const result = getDocumentBody(tex);
    expect(result).toContain('Content here');
    expect(result).not.toContain('Stuff after end');
  });
});
