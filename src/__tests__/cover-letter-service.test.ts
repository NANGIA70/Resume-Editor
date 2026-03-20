// @vitest-environment node
/**
 * Cover Letter Service Tests
 *
 * Tests the cover letter generation pipeline:
 * - buildCoverLetterLatex for table and prose formats using structured content
 * - Special character escaping in user-supplied fields
 * - Table format includes expected headers
 * - Prose format includes expected structure
 * - generateCoverLetterContent calls Claude with correct system prompt and parses JSON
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
  type TableCoverLetterContent,
  type ProseCoverLetterContent,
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
  userLinkedin: 'johndoe',
  companyName: 'Acme Corp',
  recipientName: 'Hiring Manager',
};

const sampleTableContent: TableCoverLetterContent = {
  intro: "I've mapped my experience to your requirements below.",
  rows: [
    { requirement: 'Python expertise', experience: '5 years of Python development' },
    { requirement: 'Cloud infrastructure', experience: 'AWS certified, managed 50+ services' },
  ],
  gapDisclosure: "To be upfront about gaps: I haven't led a team of 20+.",
};

const sampleProseContent: ProseCoverLetterContent = {
  opening: 'I am writing to express my strong interest in the Software Engineer position at Acme Corp.',
  technical: 'Throughout my career, I have developed deep expertise in full-stack development, having built and maintained production systems serving millions of users.',
  impact: 'Beyond technical skills, I bring strong leadership and communication abilities honed through leading cross-functional teams of 8 engineers.',
  closing: "I would welcome the opportunity to discuss how my background aligns with Acme Corp's goals. I am available at your convenience.",
};

describe('buildCoverLetterLatex', () => {
  it('produces valid LaTeX with tabularx environment for table format', () => {
    const latex = buildCoverLetterLatex(
      'table',
      sampleTableContent,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.userLinkedin,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    // Has document class
    expect(latex).toContain('\\documentclass[12pt]{letter}');
    // Has required packages including new ones
    expect(latex).toContain('\\usepackage{tabularx}');
    expect(latex).toContain('\\usepackage{booktabs}');
    expect(latex).toContain('\\usepackage{graphicx}');
    expect(latex).toContain('\\usepackage{eso-pic}');
    // Contains the body
    expect(latex).toContain('\\begin{tabularx}');
    expect(latex).toContain('\\end{tabularx}');
    // Has header with user info
    expect(latex).toContain('John Doe');
    expect(latex).toContain('john@example.com');
    // Has LinkedIn
    expect(latex).toContain('linkedin.com/in/johndoe');
    // Has greeting
    expect(latex).toContain('Dear Hiring Manager');
    // Has closer
    expect(latex).toContain('Kind Regards');
    // Has begin/end document
    expect(latex).toContain('\\begin{document}');
    expect(latex).toContain('\\end{document}');
  });

  it('produces valid LaTeX with paragraph body for prose format', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      sampleProseContent,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.userLinkedin,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    expect(latex).toContain('\\documentclass[12pt]{letter}');
    // All four paragraphs present
    expect(latex).toContain('Software Engineer position at Acme Corp');
    expect(latex).toContain('deep expertise in full-stack development');
    expect(latex).toContain('cross-functional teams');
    expect(latex).toContain('available at your convenience');
    expect(latex).toContain('Dear Hiring Manager');
    expect(latex).toContain('Kind Regards');
    expect(latex).toContain('John Doe');
    expect(latex).toContain('\\begin{document}');
    expect(latex).toContain('\\end{document}');
  });

  it('escapes special characters in user name', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      sampleProseContent,
      'John & Jane O\'Brien',
      'john@test.com',
      '555-1234',
      '',
      'AT&T Corporation',
      'Ms. Smith',
    );

    // The & in userName should be escaped to \&
    expect(latex).toContain('John \\& Jane O\'Brien');
  });

  it('table format includes expected column headers from structured content', () => {
    const latex = buildCoverLetterLatex(
      'table',
      sampleTableContent,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.userLinkedin,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    expect(latex).toContain("What you're looking for");
    expect(latex).toContain('Where my experience overlaps');
    expect(latex).toContain('Python expertise');
    expect(latex).toContain('5 years of Python development');
  });

  it('prose format greeting and closing are present', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      sampleProseContent,
      baseArgs.userName,
      baseArgs.userEmail,
      baseArgs.userPhone,
      baseArgs.userLinkedin,
      baseArgs.companyName,
      baseArgs.recipientName,
    );

    expect(latex).toContain('Dear Hiring Manager,');
    expect(latex).toContain('Kind Regards');
    expect(latex).toContain('John Doe');
  });

  it('handles missing optional phone and linkedin gracefully', () => {
    const latex = buildCoverLetterLatex(
      'prose',
      sampleProseContent,
      'Jane Smith',
      'jane@example.com',
      '',
      '',
      'Google',
      'Hiring Manager',
    );

    expect(latex).toContain('\\documentclass[12pt]{letter}');
    expect(latex).toContain('Jane Smith');
    expect(latex).toContain('jane@example.com');
    // Should not have phone or linkedin icons if empty
    expect(latex).not.toContain('\\faPhone');
    expect(latex).not.toContain('\\faLinkedinIn');
  });
});

describe('generateCoverLetterContent', () => {
  it('calls Claude with the table system prompt and parses JSON response', async () => {
    const tableJson = JSON.stringify({
      intro: 'A mapping of my experience',
      rows: [{ requirement: 'Python', experience: '5 years' }],
      gapDisclosure: 'No gaps',
    });
    const mockClient = createMockClient(tableJson);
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

    expect(result).toHaveProperty('intro');
    expect(result).toHaveProperty('rows');
    expect(result).toHaveProperty('gapDisclosure');
    const createCall = (mockClient as { messages: { create: ReturnType<typeof vi.fn> } }).messages.create;
    expect(createCall).toHaveBeenCalledOnce();
    const callArgs = createCall.mock.calls[0][0];
    expect(callArgs.system).toContain(COVER_LETTER_TABLE_PROMPT);
  });

  it('calls Claude with the prose system prompt and parses JSON response', async () => {
    const proseJson = JSON.stringify({
      opening: 'Hello',
      technical: 'I built things',
      impact: 'I led teams',
      closing: 'Thank you',
    });
    const mockClient = createMockClient(proseJson);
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

    expect(result).toHaveProperty('opening');
    expect(result).toHaveProperty('technical');
    expect(result).toHaveProperty('impact');
    expect(result).toHaveProperty('closing');
    const createCall = (mockClient as { messages: { create: ReturnType<typeof vi.fn> } }).messages.create;
    const callArgs = createCall.mock.calls[0][0];
    expect(callArgs.system).toContain(COVER_LETTER_PROSE_PROMPT);
  });

  it('includes resume, JD, and company info in user message', async () => {
    const tableJson = JSON.stringify({
      intro: 'Test',
      rows: [{ requirement: 'A', experience: 'B' }],
      gapDisclosure: 'None',
    });
    const mockClient = createMockClient(tableJson);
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

  it('strips markdown code blocks from Claude response', async () => {
    const tableJson = '```json\n' + JSON.stringify({
      intro: 'Test intro',
      rows: [{ requirement: 'A', experience: 'B' }],
      gapDisclosure: 'None',
    }) + '\n```';
    const mockClient = createMockClient(tableJson);
    const request: CoverLetterRequest = {
      format: 'table',
      resumeJson: { sections: [] },
      jdContent: 'Test JD',
      jdAnalysis: null,
      userName: 'Test',
      userEmail: 'test@test.com',
      companyName: 'TestCo',
    };

    const result = await generateCoverLetterContent(mockClient as never, request);
    expect(result).toHaveProperty('intro', 'Test intro');
  });
});
