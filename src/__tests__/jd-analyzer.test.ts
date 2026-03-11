// @vitest-environment node
/**
 * JD Analyzer Tests
 *
 * Tests the JD analysis pipeline with mocked Claude client.
 * Verifies correct API call structure, response parsing, keyword extraction,
 * and error handling.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Anthropic client before importing the analyzer
vi.mock('@/lib/ai/client', () => ({
  getAnthropicClient: vi.fn(),
}));

import { analyzeJobDescription, extractKeywords } from '@/lib/ai/jd-analyzer';
import { getAnthropicClient } from '@/lib/ai/client';
import type { JDAnalysis } from '@/types/job-description';

const mockGetAnthropicClient = vi.mocked(getAnthropicClient);

/** A well-formed JDAnalysis for mocking Claude responses */
const mockAnalysisResponse: JDAnalysis = {
  hardSkills: [
    { term: 'TypeScript', importance: 'required', context: 'Must have TypeScript experience' },
    { term: 'React', importance: 'required', context: 'React framework required' },
    { term: 'Node.js', importance: 'preferred', context: 'Node.js experience preferred' },
  ],
  softSkills: [
    { term: 'Leadership', importance: 'preferred', context: 'Leadership experience preferred' },
    { term: 'Communication', importance: 'required', context: 'Strong communication skills' },
  ],
  keywords: ['full-stack', 'senior engineer', 'TypeScript', 'agile'],
  experienceLevel: 'senior',
  educationRequirements: ["Bachelor's in CS or equivalent"],
  industryTerms: ['SaaS', 'fintech'],
  priorities: [
    { category: 'technical skills', weight: 0.4 },
    { category: 'experience', weight: 0.35 },
    { category: 'soft skills', weight: 0.15 },
    { category: 'education', weight: 0.1 },
  ],
};

/** Helper to create a mock Claude client that returns a specific response */
function createMockClient(responseText: string) {
  return {
    messages: {
      create: vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: responseText }],
        stop_reason: 'end_turn',
      }),
    },
    baseURL: 'https://api.anthropic.com',
  };
}

describe('analyzeJobDescription', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns correctly shaped JDAnalysis for valid JD text', async () => {
    const mockClient = createMockClient(JSON.stringify(mockAnalysisResponse));
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    const result = await analyzeJobDescription('Looking for a senior full-stack engineer with TypeScript and React experience.');

    expect(result.analysis).toBeDefined();
    expect(result.analysis.hardSkills).toHaveLength(3);
    expect(result.analysis.hardSkills[0].term).toBe('TypeScript');
    expect(result.analysis.softSkills).toHaveLength(2);
    expect(result.analysis.experienceLevel).toBe('senior');
    expect(result.analysis.priorities).toHaveLength(4);
  });

  it('calls Claude Haiku with correct model and cache_control', async () => {
    const mockClient = createMockClient(JSON.stringify(mockAnalysisResponse));
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    await analyzeJobDescription('Test JD content');

    expect(mockClient.messages.create).toHaveBeenCalledTimes(1);
    const callArgs = mockClient.messages.create.mock.calls[0][0];

    expect(callArgs.model).toBe('claude-haiku-4-5-20250315');
    expect(callArgs.max_tokens).toBe(2048);
    expect(callArgs.system).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'text',
          cache_control: { type: 'ephemeral' },
        }),
      ])
    );
    expect(callArgs.messages[0].content).toBe('Test JD content');
  });

  it('extracts deduplicated keywords from analysis', async () => {
    const mockClient = createMockClient(JSON.stringify(mockAnalysisResponse));
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    const result = await analyzeJobDescription('Test JD content');

    // Keywords should be: typescript (hard + keywords), react (hard), node.js (hard),
    // leadership (soft), communication (soft), full-stack (keywords), senior engineer (keywords), agile (keywords)
    // But "typescript" appears in both hardSkills and keywords, so deduped
    expect(result.keywords).toContain('typescript');
    expect(result.keywords).toContain('react');
    expect(result.keywords).toContain('node.js');
    expect(result.keywords).toContain('leadership');
    expect(result.keywords).toContain('communication');
    expect(result.keywords).toContain('full-stack');
    expect(result.keywords).toContain('agile');

    // Check deduplication: no duplicates
    const uniqueCheck = new Set(result.keywords);
    expect(result.keywords.length).toBe(uniqueCheck.size);
  });

  it('returns sorted keywords', async () => {
    const mockClient = createMockClient(JSON.stringify(mockAnalysisResponse));
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    const result = await analyzeJobDescription('Test JD content');

    const sorted = [...result.keywords].sort();
    expect(result.keywords).toEqual(sorted);
  });

  it('handles Claude response wrapped in markdown code block', async () => {
    const wrappedResponse = '```json\n' + JSON.stringify(mockAnalysisResponse) + '\n```';
    const mockClient = createMockClient(wrappedResponse);
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    const result = await analyzeJobDescription('Test JD content');

    expect(result.analysis.hardSkills).toHaveLength(3);
    expect(result.keywords.length).toBeGreaterThan(0);
  });

  it('throws descriptive error when Claude returns invalid JSON', async () => {
    const mockClient = createMockClient('This is not valid JSON at all');
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    await expect(analyzeJobDescription('Test JD')).rejects.toThrow(
      'Claude returned invalid JSON for JD analysis'
    );
  });

  it('throws descriptive error when Claude API call fails', async () => {
    const mockClient = {
      messages: {
        create: vi.fn().mockRejectedValue(new Error('API rate limit exceeded')),
      },
      baseURL: 'https://api.anthropic.com',
    };
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    await expect(analyzeJobDescription('Test JD')).rejects.toThrow(
      'JD analysis failed: API rate limit exceeded'
    );
  });

  it('throws error when Claude response has no text block', async () => {
    const mockClient = {
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [],
          stop_reason: 'end_turn',
        }),
      },
      baseURL: 'https://api.anthropic.com',
    };
    mockGetAnthropicClient.mockReturnValue(mockClient as unknown as ReturnType<typeof getAnthropicClient>);

    await expect(analyzeJobDescription('Test JD')).rejects.toThrow(
      'JD analysis failed: No text block in Claude response'
    );
  });
});

describe('extractKeywords', () => {
  it('combines hard skills, soft skills, and keywords with deduplication', () => {
    const analysis: JDAnalysis = {
      hardSkills: [
        { term: 'Python', importance: 'required', context: '' },
        { term: 'SQL', importance: 'required', context: '' },
      ],
      softSkills: [
        { term: 'Leadership', importance: 'preferred', context: '' },
      ],
      keywords: ['Python', 'data analysis', 'SQL'],
      experienceLevel: 'mid',
      educationRequirements: [],
      industryTerms: [],
      priorities: [],
    };

    const keywords = extractKeywords(analysis);

    expect(keywords).toContain('python');
    expect(keywords).toContain('sql');
    expect(keywords).toContain('leadership');
    expect(keywords).toContain('data analysis');

    // Deduplicated: Python and SQL appear in both hardSkills and keywords
    const uniqueCheck = new Set(keywords);
    expect(keywords.length).toBe(uniqueCheck.size);
    expect(keywords.length).toBe(4); // python, sql, leadership, data analysis
  });

  it('lowercases all keywords', () => {
    const analysis: JDAnalysis = {
      hardSkills: [{ term: 'TypeScript', importance: 'required', context: '' }],
      softSkills: [{ term: 'Communication', importance: 'required', context: '' }],
      keywords: ['AWS'],
      experienceLevel: 'senior',
      educationRequirements: [],
      industryTerms: [],
      priorities: [],
    };

    const keywords = extractKeywords(analysis);

    expect(keywords).toContain('typescript');
    expect(keywords).toContain('communication');
    expect(keywords).toContain('aws');
    expect(keywords).not.toContain('TypeScript');
    expect(keywords).not.toContain('AWS');
  });

  it('handles empty analysis', () => {
    const analysis: JDAnalysis = {
      hardSkills: [],
      softSkills: [],
      keywords: [],
      experienceLevel: '',
      educationRequirements: [],
      industryTerms: [],
      priorities: [],
    };

    const keywords = extractKeywords(analysis);
    expect(keywords).toEqual([]);
  });
});
