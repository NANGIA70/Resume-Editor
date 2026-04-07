/**
 * Cover Letter Generation Service
 *
 * Generates cover letter content via Claude and wraps it in a LaTeX template
 * based on the user's personal Overleaf cover letter template.
 *
 * Two formats supported:
 * - Table: Two-column requirement-to-experience mapping with gap disclosure
 * - Prose: Traditional 4 paragraph professional cover letter
 *
 * AI generates structured JSON content that maps to editor fields.
 * LaTeX is built from the structured content for PDF compilation.
 */

import type Anthropic from '@anthropic-ai/sdk';
import { escapeLatex } from '@/lib/latex/escape';
import { COVER_LETTER_TABLE_PROMPT } from '@/lib/ai/prompts/cover-letter-table';
import { COVER_LETTER_PROSE_PROMPT } from '@/lib/ai/prompts/cover-letter-prose';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CoverLetterFormat = 'table' | 'prose';

/** Structured content for table-format cover letter */
export interface TableCoverLetterContent {
  intro: string;
  rows: Array<{
    requirement: string;
    experience: string;
  }>;
  gapDisclosure: string;
}

/** Structured content for prose-format cover letter */
export interface ProseCoverLetterContent {
  opening: string;
  technical: string;
  impact: string;
  closing: string;
}

export interface CoverLetterRequest {
  format: CoverLetterFormat;
  /** Resume document JSON (sections, entries, bullets) */
  resumeJson: Record<string, unknown>;
  /** Full job description text */
  jdContent: string;
  /** Structured JD analysis (optional) */
  jdAnalysis: Record<string, unknown> | null;
  /** Experience bank entries (optional) */
  bankEntries?: Array<Record<string, unknown>>;
  /** User's full name */
  userName: string;
  /** User's email */
  userEmail: string;
  /** User's phone (optional) */
  userPhone?: string;
  /** User's LinkedIn handle (optional) */
  userLinkedin?: string;
  /** Target company name */
  companyName: string;
  /** Recipient name (default: Hiring Manager) */
  recipientName?: string;
}

export interface CoverLetterResult {
  format: CoverLetterFormat;
  /** Structured content for the editor fields */
  structuredContent: TableCoverLetterContent | ProseCoverLetterContent;
  /** Complete LaTeX document ready for compilation */
  latex: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GENERATION_MODEL = 'claude-sonnet-4-20250514';

// ---------------------------------------------------------------------------
// Content Generation
// ---------------------------------------------------------------------------

/**
 * Generate cover letter body content via Claude as structured JSON.
 *
 * @param client - Anthropic SDK client instance
 * @param request - Cover letter generation request
 * @returns Structured content (TableCoverLetterContent or ProseCoverLetterContent)
 */
export async function generateCoverLetterContent(
  client: Anthropic,
  request: CoverLetterRequest,
): Promise<TableCoverLetterContent | ProseCoverLetterContent> {
  const systemPrompt =
    request.format === 'table'
      ? COVER_LETTER_TABLE_PROMPT
      : COVER_LETTER_PROSE_PROMPT;

  const userMessage = buildUserMessage(request);

  const response = await client.messages.create({
    model: GENERATION_MODEL,
    max_tokens: 4096,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userMessage,
      },
    ],
  });

  const block = response.content[0];
  if (block.type !== 'text') {
    throw new Error('Unexpected response format from Claude');
  }

  // Parse the JSON response — Claude may wrap it in markdown code blocks
  const rawText = block.text.trim();
  const jsonText = rawText.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '').trim();

  try {
    const parsed = JSON.parse(jsonText);

    if (request.format === 'table') {
      // Validate table structure
      if (!parsed.intro || !Array.isArray(parsed.rows) || !parsed.gapDisclosure) {
        throw new Error('Invalid table format: missing intro, rows, or gapDisclosure');
      }
      // Hard cap: max 3 rows to fit on one page
      if (parsed.rows.length > 3) {
        parsed.rows = parsed.rows.slice(0, 3);
      }
      // Post-generation truncation safety net
      if (typeof parsed.intro === 'string' && parsed.intro.length > 120) {
        parsed.intro = parsed.intro.slice(0, 117) + '...';
      }
      if (typeof parsed.gapDisclosure === 'string' && parsed.gapDisclosure.length > 80) {
        parsed.gapDisclosure = parsed.gapDisclosure.slice(0, 77) + '...';
      }
      for (const row of parsed.rows) {
        if (typeof row.requirement === 'string' && row.requirement.length > 30) {
          row.requirement = row.requirement.slice(0, 27) + '...';
        }
        if (typeof row.experience === 'string' && row.experience.length > 80) {
          row.experience = row.experience.slice(0, 77) + '...';
        }
      }
      return parsed as TableCoverLetterContent;
    } else {
      // Validate prose structure
      if (!parsed.opening || !parsed.technical || !parsed.impact || !parsed.closing) {
        throw new Error('Invalid prose format: missing opening, technical, impact, or closing');
      }
      return parsed as ProseCoverLetterContent;
    }
  } catch (err) {
    if (err instanceof SyntaxError) {
      console.error('[cover-letter] Failed to parse JSON from Claude:', jsonText.slice(0, 200));
      throw new Error('Claude returned invalid JSON. Please try again.');
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// LaTeX Template Builder
// ---------------------------------------------------------------------------

/**
 * Build a complete LaTeX document from structured cover letter content.
 *
 * Uses the user's personal Overleaf template structure (letter documentclass,
 * charter font, shaded header banner via eso-pic, tabularx/booktabs for table format).
 *
 * @param format - Cover letter format (table or prose)
 * @param content - Structured content (TableCoverLetterContent or ProseCoverLetterContent)
 * @param userName - User's full name (will be escaped)
 * @param userEmail - User's email (will be escaped)
 * @param userPhone - User's phone number (optional, will be escaped)
 * @param userLinkedin - User's LinkedIn handle (optional)
 * @param companyName - Company name (will be escaped)
 * @param recipientName - Recipient name (will be escaped)
 * @returns Complete LaTeX document string
 */
export function buildCoverLetterLatex(
  format: CoverLetterFormat,
  content: TableCoverLetterContent | ProseCoverLetterContent,
  userName: string,
  userEmail: string,
  userPhone: string,
  userLinkedin: string,
  companyName: string,
  recipientName: string,
): string {
  // Escape user-supplied fields for LaTeX safety
  const safeName = escapeLatex(userName);
  const safeEmail = escapeLatex(userEmail);
  const safePhone = userPhone ? escapeLatex(userPhone) : '';
  const safeLinkedin = userLinkedin ? escapeLatex(userLinkedin) : '';
  const safeRecipient = escapeLatex(recipientName || 'Hiring Manager');

  // Build contact line parts
  const contactParts: string[] = [
    `\\href{mailto:${safeEmail}}{\\faEnvelope\\enspace ${safeEmail}}`,
  ];
  if (safeLinkedin) {
    contactParts.push(
      `\\href{https://linkedin.com/in/${safeLinkedin}}{\\faLinkedinIn\\enspace linkedin.com/in/${safeLinkedin}}`,
    );
  }
  if (safePhone) {
    contactParts.push(
      `\\href{tel:${safePhone}}{\\faPhone\\enspace ${safePhone}}`,
    );
  }
  const contactLine = contactParts.join('\\hfill\n');

  // Build body content from structured fields
  let bodyContent: string;
  if (format === 'table') {
    const tc = content as TableCoverLetterContent;
    const rows = tc.rows
      .map(
        (r) =>
          `${escapeLatex(r.requirement)} &\n${escapeLatex(r.experience)} \\\\\\addlinespace`,
      )
      .join('\n');
    bodyContent = `\\small\\setlength{\\parskip}{0em}\n${escapeLatex(tc.intro)}\n\n\\vspace{0.3em}\n\\begin{tabularx}{\\textwidth}{@{}p{0.36\\textwidth} X@{}}\n\\textbf{What you're looking for} & \\textbf{Where my experience overlaps} \\\\\n\\midrule\n${rows}\n\\bottomrule\n\\end{tabularx}\n\n\\vspace{0.3em}\n${escapeLatex(tc.gapDisclosure)}`;
  } else {
    const pc = content as ProseCoverLetterContent;
    bodyContent = [pc.opening, pc.technical, pc.impact, pc.closing]
      .map((p) => escapeLatex(p))
      .join('\n\n');
  }

  return `% Cover Letter generated by ResumeForge
\\documentclass[12pt]{letter}
\\usepackage[utf8]{inputenc}
\\usepackage[empty]{fullpage}
\\usepackage[hidelinks]{hyperref}
\\usepackage{graphicx}
\\usepackage{fontawesome5}
\\usepackage{eso-pic}
\\usepackage{lmodern}
\\usepackage[margin=1in]{geometry}
\\usepackage{tabularx}
\\usepackage{booktabs}

\\addtolength{\\topmargin}{-0.5in}
\\addtolength{\\textheight}{1.0in}
\\definecolor{gr}{RGB}{225,225,225}

\\begin{document}

% Shaded header banner
\\AddToShipoutPictureBG{%
\\color{gr}
\\AtPageUpperLeft{\\rule[-1.3in]{\\paperwidth}{1.3in}}
}

% Header
\\begin{center}
{\\fontsize{28}{0}\\selectfont\\scshape ${safeName}}

${contactLine}\\hfill
\\end{center}

\\vspace{0.2in}

% Opening block
\\today\\\\

\\vspace{-0.1in}Dear ${safeRecipient},\\\\

% Body
\\vspace{-0.1in}\\setlength\\parindent{24pt}
\\noindent
${bodyContent}

% Closer
\\vspace{0.1in}
\\vfill

\\begin{flushright}
Kind Regards,

${safeName}\\\\
\\end{flushright}

\\end{document}`;
}

// ---------------------------------------------------------------------------
// Full Pipeline
// ---------------------------------------------------------------------------

/**
 * Generate a complete cover letter: structured content via Claude + LaTeX wrapping.
 *
 * @param client - Anthropic SDK client instance
 * @param request - Cover letter generation request
 * @returns CoverLetterResult with structuredContent (for editor) and latex (for PDF)
 */
export async function generateCoverLetter(
  client: Anthropic,
  request: CoverLetterRequest,
): Promise<CoverLetterResult> {
  const structuredContent = await generateCoverLetterContent(client, request);

  const latex = buildCoverLetterLatex(
    request.format,
    structuredContent,
    request.userName,
    request.userEmail,
    request.userPhone || '',
    request.userLinkedin || '',
    request.companyName,
    request.recipientName || 'Hiring Manager',
  );

  return { format: request.format, structuredContent, latex };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildUserMessage(request: CoverLetterRequest): string {
  const parts: string[] = [];

  parts.push(`## Company: ${request.companyName}`);
  parts.push(`## Candidate: ${request.userName}`);

  parts.push(`\n## Job Description\n${request.jdContent}`);

  if (request.jdAnalysis) {
    parts.push(
      `\n## JD Analysis\n${JSON.stringify(request.jdAnalysis, null, 2)}`,
    );
  }

  parts.push(
    `\n## Resume\n${JSON.stringify(request.resumeJson, null, 2)}`,
  );

  if (request.bankEntries && request.bankEntries.length > 0) {
    parts.push(
      `\n## Experience Bank Entries\n${JSON.stringify(request.bankEntries, null, 2)}`,
    );
  }

  if (request.format === 'table') {
    parts.push(
      '\n## Instructions\nGenerate a table-format cover letter as structured JSON. Map EXACTLY 3 key JD requirements to my experience. SMART GAP DISCLOSURE: The resume provided is the TAILORED version. Only disclose gaps that genuinely REMAIN -- if the resume addresses a requirement (even partially), do NOT mention it as a gap.',
    );
  } else {
    parts.push(
      '\n## Instructions\nGenerate a 4-paragraph prose cover letter as structured JSON. Be specific about my experience as it relates to the job requirements. SMART GAP DISCLOSURE: The resume provided is the TAILORED version. Only mention gaps that genuinely REMAIN in the resume.',
    );
  }

  return parts.join('\n');
}
