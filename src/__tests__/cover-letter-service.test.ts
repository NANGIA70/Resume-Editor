// @vitest-environment node
/**
 * Cover Letter Service Tests
 *
 * Tests the cover letter generation pipeline:
 * - buildCoverLetterLatex for table and prose formats
 * - Special character escaping in user-supplied fields
 * - Table format includes expected headers
 * - Prose format includes expected structure
 * - generateCoverLetterContent calls Claude with correct system prompt
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Anthropic client
vi.mock('@/lib/ai/client', () => ({
  getAnthropicClientForUser: vi.fn(),
  getAnthropicClient: vi.fn(),
}));

import {
  buildCoverLetterLatex,
  generateCoverLetterContent,
  type CoverLetterFormat,
  type CoverLetterRequest,
} from '@/lib/ai/cover-letter-service';

import { COVER_LETTER_TABLE_PROMPT } from '@/lib/ai/prompts/cover-letter-table';
import { COVER_LETTER_PROSE_PROMPT } from '@/lib/ai/prompts/cover-letter-prose';

/** Helper to create a mock Claude client */
function createMockClient(responseText: string) {
  return {
    messages: {
      create: vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: responseText }],
      }),
    },
  } as unknown;
}

const baseArgs = {
  userName: 'John Doe',
  userEmail: 'john@example.com',
  userPhone: '(555) 123-4567',
  companyName: 'Acme Corp',
  recipientName: 'Hiring Manager',
};

describe('buildCoverLetterLatex', () => {
  const sampleTableBody = `\\small
I've mapped my experience to your requirements below.

\\vspace{0.5em}
\\begin{tabularx}{\\textwidth}{@{}p{0.36\\textwidth} X@{}}
\\textbf{What you're looking for} & \\textbf{Where my experience overlaps} \\\\
\\midrule
Python expertise & 5 years of Python development \\\\
\\addlinespace
Cloud infrastructure & AWS certified, managed 50+ services \\\\
\\bottomrule
\\end{tabularx}

\\vspace{0.75em}
To be upfront about gaps: I haven't led a team of 20+.`;

  const sampleProseBody = `I am writing to express my strong interest in the Software Engineer position at Acme Corp.

Throughout my career, I have developed deep expertise in full-stack development, having built and maintained production systems serving millions of users. My most recent role involved architecting a real-time data pipeline.

Beyond technical skills, I bring strong leadership and communication abilities honed through leading cross-functional teams of 8 engineers.

I would welcome the opportunity to discuss how my background aligns with Acme Corp's goals. I am available at your convenience.`;

  it('produces valid LaTeX with tabularx environment for table format', () => {
    const latex = buildCoverLetterLatex(
      'table',
      sampleTableBody,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    // Has document class
    expect(latex).toContain('\\documentclass[12pt]{letter}');
    // Has required packages
    expect(latex).toContain('\\usepackage{tabularx}');
    expect(latex).toContain('\\usepackage{booktabs}');
    // Contains the body
    expect(latex).toContain('\\begin{tabularx}');
    expect(latex).toContain('\\end{tabularx}');
    // Has header with user info
    expect(latex).toContain('John Doe');
    expect(latex).toContain('john@example.com');
    // Has greeting
    expect(latex).toContain('Dear Hiring Manager');
    // Has closer
    expect(latex).toContain('Kind Regards');
    // Has begin/end document
    expect(latex).toContain('\\begin{document}');
    expect(latex).toContain('\\end{document}');
  });

  it('produces valid LaTeX with letter documentclass and paragraph body for prose format', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      sampleProseBody,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    expect(latex).toContain('\\documentclass[12pt]{letter}');
    expect(latex).toContain(sampleProseBody);
    expect(latex).toContain('Dear Hiring Manager');
    expect(latex).toContain('Kind Regards');
    expect(latex).toContain('John Doe');
    expect(latex).toContain('\\begin{document}');
    expect(latex).toContain('\\end{document}');
  });

  it('escapes special characters in user name and company name', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      'Simple body.',
      'John & Jane O\'Brien',
      'john@test.com',
      '555-1234',
      'AT&T Corporation',
      'Ms. Smith',
    );

    // The & in userName should be escaped to \&
    expect(latex).toContain('John \\& Jane O\'Brien');
    // The & in companyName header should NOT appear raw
    expect(latex).not.toMatch(/(?<!\\)&.*Corporation/);
  });

  it('table format includes expected column headers', () => {
    const latex = buildCoverLetterLatex(
      'table',
      sampleTableBody,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    expect(latex).toContain("What you're looking for");
    expect(latex).toContain('Where my experience overlaps');
  });

  it('prose format greeting and closing are present', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      sampleProseBody,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    // Should have greeting line
    expect(latex).toContain('Dear Hiring Manager,');
    // Should have closer
    expect(latex).toContain('Kind Regards');
    // Should have name at the end
    expect(latex).toContain('John Doe');
  });

  it('handles missing optional phone gracefully', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      'Body text.',
      'Jane Smith',
      'jane@example.com',
      '',
      'Google',
      'Hiring Manager',
    );

    expect(latex).toContain('\\documentclass[12pt]{letter}');
    expect(latex).toContain('Jane Smith');
    expect(latex).toContain('jane@example.com');
    // Should not have phone icon if phone is empty
    expect(latex).not.toContain('\\faPhone');
  });
});

describe('generateCoverLetterContent', () => {
  it('calls Claude with the table system prompt for table format', async () => {
    const mockClient = createMockClient('Table body content here');
    const request: CoverLetterRequest = {
      format: 'table',
      resumeJson: { sections: [] },
      jdContent: 'Looking for a Python developer...',
      jdAnalysis: null,
      bankEntries: [],
      userName: 'Test User',
      userEmail: 'test@test.com',
      companyName: 'TestCo',
    };

    const result = await generateCoverLetterContent(
      mockClient as never,
      request,
    );

    expect(result).toBe('Table body content here');
    const createCall = (mockClient as { messages: { create: ReturnType<typeof vi.fn> } }).messages.create;
    expect(createCall).toHaveBeenCalledOnce();
    const callArgs = createCall.mock.calls[0][0];
    expect(callArgs.system).toContain(COVER_LETTER_TABLE_PROMPT);
  });

  it('calls Claude with the prose system prompt for prose format', async () => {
    const mockClient = createMockClient('Prose paragraph content here');
    const request: CoverLetterRequest = {
      format: 'prose',
      resumeJson: { sections: [] },
      jdContent: 'Senior engineer role...',
      jdAnalysis: null,
      bankEntries: [],
      userName: 'Test User',
      userEmail: 'test@test.com',
      companyName: 'TestCo',
    };

    const result = await generateCoverLetterContent(
      mockClient as never,
      request,
    );

    expect(result).toBe('Prose paragraph content here');
    const createCall = (mockClient as { messages: { create: ReturnType<typeof vi.fn> } }).messages.create;
    const callArgs = createCall.mock.calls[0][0];
    expect(callArgs.system).toContain(COVER_LETTER_PROSE_PROMPT);
  });

  it('includes resume, JD, and company info in user message', async () => {
    const mockClient = createMockClient('content');
    const request: CoverLetterRequest = {
      format: 'table',
      resumeJson: { sections: [{ title: 'Experience' }] },
      jdContent: 'We need a backend engineer',
      jdAnalysis: { keywords: ['Python', 'AWS'] },
      bankEntries: [{ id: 'b1', content: 'Led migration' }],
      userName: 'Aditya',
      userEmail: 'a@test.com',
      companyName: 'Amazon',
    };

    await generateCoverLetterContent(mockClient as never, request);

    const createCall = (mockClient as { messages: { create: ReturnType<typeof vi.fn> } }).messages.create;
    const callArgs = createCall.mock.calls[0][0];
    const userMessage = callArgs.messages[0].content;
    expect(userMessage).toContain('Amazon');
    expect(userMessage).toContain('backend engineer');
    expect(userMessage).toContain('Experience');
  });
});
