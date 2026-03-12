// @vitest-environment node
/**
 * Integration Tests for the Tailoring Pipeline
 *
 * Tests the complete flow from JD analysis through to suggestion application:
 * JD analysis → pre-filter → tailoring → validation → diff → apply → score update
 *
 * Uses real implementations for: validator, pre-filter, match-score,
 * diff-engine, suggestion-applier. Mocks only the Claude API client.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ResumeDocument } from '@/types/resume';
import type { JDAnalysis, MatchScoreBreakdown } from '@/types/job-description';
import type {
  TailoringResult,
  BulletSuggestion,
  SwapSuggestion,
} from '@/types/tailoring';
import type { ExperienceBankEntry } from '@/types/experience-bank';

// Mock the Anthropic client at the module level
vi.mock('@/lib/ai/client', () => ({
  getAnthropicClient: vi.fn(() => ({
    messages: {
      create: vi.fn(),
    },
  })),
  resetAnthropicClient: vi.fn(),
}));

// Import real implementations
import { validateTailoringResult } from '@/lib/ai/tailoring-validator';
import { preFilterByKeyword, scoreEntryRelevance } from '@/lib/ai/bank-prefilter';
import { computeMatchScore } from '@/lib/ai/match-score';
import { computeBulletDiff } from '@/lib/ai/diff-engine';
import { applySuggestion, revertSuggestion } from '@/lib/ai/suggestion-applier';
import { tailorResume } from '@/lib/ai/tailoring-service';
import { getAnthropicClient } from '@/lib/ai/client';

// --- Fixture Data ---

/** Sample resume document with 3 sections, multiple entries, various bullets */
function makeResumeDoc(): ResumeDocument {
  return {
    id: 'resume-1',
    metadata: {
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '555-1234',
      location: 'San Francisco, CA',
      summary: 'Senior software engineer with 8 years of experience building scalable web applications.',
    },
    sections: [
      {
        id: 'sec-exp',
        type: 'experience',
        title: 'Experience',
        order: 0,
        visible: true,
        entries: [
          {
            id: 'entry-exp-1',
            title: 'Senior Software Engineer',
            organization: 'TechCorp',
            location: 'San Francisco, CA',
            startDate: '2020-01',
            endDate: '',
            bullets: [
              { id: 'bullet-exp-1-1', text: 'Led development of microservices architecture serving 5M daily users', visible: true },
              { id: 'bullet-exp-1-2', text: 'Implemented CI/CD pipelines using Jenkins and Docker', visible: true },
              { id: 'bullet-exp-1-3', text: 'Mentored team of 5 junior developers on best practices', visible: true },
            ],
            skills: ['typescript', 'react', 'node.js', 'docker'],
            visible: true,
          },
          {
            id: 'entry-exp-2',
            title: 'Software Engineer',
            organization: 'StartupInc',
            location: 'New York, NY',
            startDate: '2017-06',
            endDate: '2019-12',
            bullets: [
              { id: 'bullet-exp-2-1', text: 'Built RESTful APIs handling 1M requests per day', visible: true },
              { id: 'bullet-exp-2-2', text: 'Designed database schemas for PostgreSQL', visible: true },
              { id: 'bullet-exp-2-3', text: 'Wrote unit tests achieving 90% code coverage', visible: true },
            ],
            skills: ['python', 'django', 'postgresql'],
            visible: true,
          },
        ],
      },
      {
        id: 'sec-skills',
        type: 'skills',
        title: 'Skills',
        order: 1,
        visible: true,
        entries: [
          {
            id: 'entry-skills-1',
            title: 'Programming Languages',
            bullets: [],
            skills: ['TypeScript', 'Python', 'Go', 'JavaScript'],
            visible: true,
          },
          {
            id: 'entry-skills-2',
            title: 'Frameworks & Tools',
            bullets: [],
            skills: ['React', 'Node.js', 'Django', 'Docker', 'Kubernetes'],
            visible: true,
          },
        ],
      },
      {
        id: 'sec-edu',
        type: 'education',
        title: 'Education',
        order: 2,
        visible: true,
        entries: [
          {
            id: 'entry-edu-1',
            title: 'B.S. Computer Science',
            organization: 'UC Berkeley',
            startDate: '2013-08',
            endDate: '2017-05',
            bullets: [
              { id: 'bullet-edu-1-1', text: 'Graduated with honors, GPA 3.8', visible: true },
            ],
            skills: [],
            visible: true,
          },
        ],
      },
    ],
    templateId: 'classic',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

/** Sample JD analysis with hard/soft skills and keywords */
function makeJdAnalysis(): JDAnalysis {
  return {
    hardSkills: [
      { term: 'Kubernetes', importance: 'required', context: 'Container orchestration' },
      { term: 'AWS', importance: 'required', context: 'Cloud infrastructure' },
      { term: 'Python', importance: 'preferred', context: 'Backend development' },
      { term: 'Go', importance: 'preferred', context: 'Microservices' },
      { term: 'Terraform', importance: 'nice-to-have', context: 'Infrastructure as code' },
    ],
    softSkills: [
      { term: 'leadership', importance: 'required', context: 'Team management' },
      { term: 'communication', importance: 'preferred', context: 'Cross-team collaboration' },
    ],
    keywords: ['microservices', 'cloud-native', 'distributed systems', 'scalability', 'ci/cd', 'kubernetes', 'aws'],
    experienceLevel: 'senior',
    educationRequirements: ['BS in Computer Science'],
    industryTerms: ['SaaS', 'cloud infrastructure'],
    priorities: [
      { category: 'technical skills', weight: 0.5 },
      { category: 'experience', weight: 0.3 },
      { category: 'education', weight: 0.2 },
    ],
  };
}

/** Generate sample bank entries with varied content */
function makeBankEntries(count: number = 20): ExperienceBankEntry[] {
  const entries: ExperienceBankEntry[] = [];
  const topics = [
    { title: 'Cloud Infrastructure Engineer', skills: ['aws', 'terraform', 'kubernetes', 'docker'], text: 'Managed AWS EKS clusters running 200+ microservices with Terraform' },
    { title: 'DevOps Lead', skills: ['ci/cd', 'jenkins', 'docker', 'kubernetes'], text: 'Built CI/CD pipelines for cloud-native applications on Kubernetes' },
    { title: 'Backend Developer', skills: ['python', 'go', 'grpc', 'postgresql'], text: 'Developed Go microservices for real-time data processing' },
    { title: 'Full Stack Developer', skills: ['react', 'node.js', 'typescript'], text: 'Built React dashboards with TypeScript for monitoring tools' },
    { title: 'Data Engineer', skills: ['spark', 'hadoop', 'python', 'sql'], text: 'Designed ETL pipelines processing 5TB data daily using Spark' },
    { title: 'Mobile Developer', skills: ['swift', 'ios', 'kotlin'], text: 'Developed iOS apps using Swift and UIKit' },
    { title: 'Frontend Developer', skills: ['html', 'css', 'javascript'], text: 'Created responsive web pages with HTML and CSS' },
    { title: 'QA Engineer', skills: ['selenium', 'cypress', 'testing'], text: 'Automated end-to-end tests using Cypress framework' },
    { title: 'Security Engineer', skills: ['security', 'penetration testing'], text: 'Conducted security audits and penetration testing' },
    { title: 'ML Engineer', skills: ['machine learning', 'tensorflow', 'python'], text: 'Trained machine learning models for prediction tasks' },
    { title: 'Site Reliability Engineer', skills: ['kubernetes', 'prometheus', 'grafana', 'aws'], text: 'Maintained SLA of 99.99% for distributed systems on AWS' },
    { title: 'Platform Engineer', skills: ['kubernetes', 'terraform', 'aws', 'go'], text: 'Built internal platform with Terraform and Kubernetes on AWS' },
    { title: 'Technical Lead', skills: ['leadership', 'architecture', 'aws', 'distributed systems'], text: 'Led team of 10 in designing distributed systems on AWS' },
    { title: 'Solutions Architect', skills: ['aws', 'architecture', 'cloud-native'], text: 'Designed cloud-native architectures for enterprise clients on AWS' },
    { title: 'Game Developer', skills: ['unity', 'c#', 'game design'], text: 'Built multiplayer games using Unity and C#' },
    { title: 'Embedded Engineer', skills: ['c', 'c++', 'embedded systems'], text: 'Programmed firmware for IoT devices in C' },
    { title: 'Database Administrator', skills: ['postgresql', 'mysql', 'mongodb'], text: 'Managed PostgreSQL clusters with high availability setup' },
    { title: 'Network Engineer', skills: ['networking', 'cisco', 'vpn'], text: 'Configured enterprise network infrastructure' },
    { title: 'Blockchain Developer', skills: ['solidity', 'ethereum', 'web3'], text: 'Built smart contracts on Ethereum blockchain' },
    { title: 'AI Researcher', skills: ['deep learning', 'pytorch', 'nlp'], text: 'Published research on NLP models using PyTorch' },
  ];

  for (let i = 0; i < count && i < topics.length; i++) {
    const topic = topics[i];
    entries.push({
      id: `bank-entry-${i + 1}`,
      category: 'job',
      title: topic.title,
      organization: `Company ${i + 1}`,
      bullets: [
        { id: `bank-bullet-${i + 1}-1`, text: topic.text, skills: topic.skills },
      ],
      skills: topic.skills,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      archived: false,
    });
  }

  return entries;
}

/** Create a valid tailoring result for keyword level */
function makeKeywordResult(doc: ResumeDocument): TailoringResult {
  return {
    suggestions: [
      {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'rewrite',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led development of cloud-native microservices architecture on AWS serving 5M daily users with Kubernetes orchestration',
        rationale: 'Incorporated AWS and Kubernetes keywords from JD',
        sourceId: 'bullet-exp-1-1',
        keywordsIncorporated: ['aws', 'kubernetes', 'cloud-native'],
        confidence: 'high',
      },
      {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-2',
        action: 'rewrite',
        originalText: 'Implemented CI/CD pipelines using Jenkins and Docker',
        suggestedText: 'Implemented CI/CD pipelines using Jenkins, Docker, and Kubernetes for scalable cloud deployment',
        rationale: 'Added Kubernetes and scalability keywords',
        sourceId: 'bullet-exp-1-2',
        keywordsIncorporated: ['kubernetes', 'scalability'],
        confidence: 'medium',
      },
      {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-3',
        action: 'keep',
        originalText: 'Mentored team of 5 junior developers on best practices',
        suggestedText: 'Mentored team of 5 junior developers on best practices',
        rationale: 'Already aligns with leadership requirement',
        confidence: 'high',
      },
    ],
    swapSuggestions: [],
    matchScore: {
      overall: 78,
      breakdown: {
        hardSkills: { score: 80, matched: 4, total: 5, details: [] },
        softSkills: { score: 75, matched: 2, total: 2, details: [] },
        keywords: { score: 71, matched: 5, total: 7, details: [] },
        structure: { score: 80, matched: 5, total: 6, details: [] },
      },
    },
    warnings: [],
  };
}

/** Create a tailoring result for balanced level with swap suggestions */
function makeBalancedResult(doc: ResumeDocument, bankEntries: ExperienceBankEntry[]): TailoringResult {
  return {
    suggestions: [
      {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'rewrite',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led development of cloud-native distributed systems on AWS with Kubernetes, serving 5M daily users across 50+ microservices',
        rationale: 'Major rewrite incorporating multiple JD keywords',
        sourceId: 'bullet-exp-1-1',
        keywordsIncorporated: ['aws', 'kubernetes', 'cloud-native', 'distributed systems', 'microservices'],
        confidence: 'high',
      },
      {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-2',
        bulletId: null,
        action: 'add',
        originalText: '',
        suggestedText: 'Deployed scalable services to AWS EKS with Terraform-managed infrastructure',
        rationale: 'Adding AWS and Terraform experience from bank',
        sourceId: bankEntries[0]?.id ?? 'bank-entry-1',
        keywordsIncorporated: ['aws', 'terraform', 'scalability'],
        confidence: 'medium',
      },
    ],
    swapSuggestions: [
      {
        sectionId: 'sec-exp',
        currentEntryId: 'entry-exp-2',
        suggestedBankEntryId: bankEntries[0]?.id ?? 'bank-entry-1',
        reason: 'Bank entry has more AWS and Kubernetes experience relevant to the JD',
        relevanceScore: 0.85,
      },
    ],
    matchScore: {
      overall: 85,
      breakdown: {
        hardSkills: { score: 90, matched: 5, total: 5, details: [] },
        softSkills: { score: 75, matched: 2, total: 2, details: [] },
        keywords: { score: 86, matched: 6, total: 7, details: [] },
        structure: { score: 80, matched: 5, total: 6, details: [] },
      },
    },
    warnings: [],
  };
}

/** Create a result with hallucinated (invalid) content */
function makeHallucinatedResult(doc: ResumeDocument): TailoringResult {
  return {
    suggestions: [
      // Valid suggestion
      {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'rewrite',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led AWS cloud-native microservices architecture serving 5M daily users',
        rationale: 'Added AWS keyword',
        sourceId: 'bullet-exp-1-1',
        confidence: 'high',
      },
      // Invalid: references non-existent section
      {
        sectionId: 'sec-nonexistent',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-2',
        action: 'rewrite',
        originalText: 'Some text',
        suggestedText: 'Replaced text',
        rationale: 'Hallucinated section reference',
        confidence: 'medium',
      },
      // Invalid: references non-existent entry
      {
        sectionId: 'sec-exp',
        entryId: 'entry-nonexistent',
        bulletId: 'bullet-1',
        action: 'rewrite',
        originalText: 'Some text',
        suggestedText: 'Replaced text',
        rationale: 'Hallucinated entry reference',
        confidence: 'low',
      },
    ],
    swapSuggestions: [],
    matchScore: {
      overall: 70,
      breakdown: {
        hardSkills: { score: 70, matched: 3, total: 5, details: [] },
        softSkills: { score: 60, matched: 1, total: 2, details: [] },
        keywords: { score: 57, matched: 4, total: 7, details: [] },
        structure: { score: 80, matched: 5, total: 6, details: [] },
      },
    },
    warnings: [],
  };
}

// --- Test Suite ---

describe('Tailoring Pipeline Integration', () => {
  let doc: ResumeDocument;
  let analysis: JDAnalysis;
  let bankEntries: ExperienceBankEntry[];

  beforeEach(() => {
    vi.clearAllMocks();
    doc = makeResumeDoc();
    analysis = makeJdAnalysis();
    bankEntries = makeBankEntries(20);
  });

  describe('full pipeline: JD analysis -> pre-filter -> tailoring -> validation -> apply', () => {
    it('should execute full pipeline from JD analysis to applied suggestion', async () => {
      const keywordResult = makeKeywordResult(doc);

      // 1. Pre-filter bank entries by JD keywords
      const keywords = analysis.keywords;
      const filteredBank = preFilterByKeyword(bankEntries, keywords);
      expect(filteredBank.length).toBeGreaterThan(0);
      expect(filteredBank.length).toBeLessThanOrEqual(15);

      // 2. Mock Claude response for tailoring
      const mockCreate = vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: JSON.stringify(keywordResult) }],
      });
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      // 3. Call tailoring service
      const result = await tailorResume({
        document: doc,
        jdAnalysis: analysis,
        jdContent: 'Looking for a senior engineer with AWS and Kubernetes experience...',
        intensity: 'keyword',
        bankEntries: filteredBank,
      });

      // 4. Verify tailoring service called Claude
      expect(mockCreate).toHaveBeenCalledOnce();
      expect(result.suggestions.length).toBeGreaterThan(0);

      // 5. Validate the result
      const validation = validateTailoringResult(result, doc, filteredBank, 'keyword');
      // keyword result should have no errors (all refs valid, no forbidden actions)
      expect(validation.errors).toEqual([]);

      // 6. Apply first suggestion and verify document changed
      const rewriteSuggestion = result.suggestions.find(s => s.action === 'rewrite');
      expect(rewriteSuggestion).toBeDefined();

      const updatedDoc = applySuggestion(doc, rewriteSuggestion!);
      // Find the modified bullet
      const modifiedBullet = updatedDoc.sections[0].entries[0].bullets.find(
        b => b.id === rewriteSuggestion!.bulletId
      );
      expect(modifiedBullet?.text).toBe(rewriteSuggestion!.suggestedText);
      expect(modifiedBullet?.text).not.toBe(rewriteSuggestion!.originalText);

      // 7. Verify match score improves after applying suggestion with JD keywords
      const scoreBefore = computeMatchScore(doc, analysis);
      const scoreAfter = computeMatchScore(updatedDoc, analysis);
      // Score should improve or stay the same (adding relevant keywords)
      expect(scoreAfter.overall).toBeGreaterThanOrEqual(scoreBefore.overall);
    });
  });

  describe('intensity level differentiation', () => {
    it('should differentiate keyword vs minor vs balanced vs restart output', async () => {
      // Keyword: only rewrite and keep allowed
      const keywordResult = makeKeywordResult(doc);
      for (const s of keywordResult.suggestions) {
        expect(['rewrite', 'keep']).toContain(s.action);
      }
      expect(keywordResult.swapSuggestions).toEqual([]);

      // Validate keyword level: no add/remove actions
      const keywordValidation = validateTailoringResult(keywordResult, doc, [], 'keyword');
      expect(keywordValidation.errors).toEqual([]);

      // Balanced: includes swap suggestions and add actions with sourceId
      const balancedResult = makeBalancedResult(doc, bankEntries);
      const hasSwaps = balancedResult.swapSuggestions.length > 0;
      expect(hasSwaps).toBe(true);

      // Balanced: add actions should have sourceId
      const addSuggestions = balancedResult.suggestions.filter(s => s.action === 'add');
      for (const addSug of addSuggestions) {
        expect(addSug.sourceId).toBeDefined();
      }

      // Validate balanced level: swaps require valid bank entry refs
      const balancedValidation = validateTailoringResult(balancedResult, doc, bankEntries, 'balanced');
      expect(balancedValidation.errors).toEqual([]);

      // Swaps at keyword level should be rejected
      const keywordWithSwaps: TailoringResult = {
        ...keywordResult,
        swapSuggestions: balancedResult.swapSuggestions,
      };
      const invalidValidation = validateTailoringResult(keywordWithSwaps, doc, bankEntries, 'keyword');
      expect(invalidValidation.errors.length).toBeGreaterThan(0);
      expect(invalidValidation.errors[0]).toContain('not allowed at "keyword"');
    });
  });

  describe('anti-hallucination validation', () => {
    it('should catch hallucinated content and strip invalid suggestions', async () => {
      const hallucinatedResult = makeHallucinatedResult(doc);

      // Validate against the document
      const validation = validateTailoringResult(hallucinatedResult, doc, [], 'keyword');

      // Should catch the 2 invalid suggestions
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThanOrEqual(2);
      // Check for specific error messages
      expect(validation.errors.some(e => e.includes('sec-nonexistent'))).toBe(true);
      expect(validation.errors.some(e => e.includes('entry-nonexistent'))).toBe(true);
    });

    it('should strip invalid suggestions while preserving valid ones via tailoring service', async () => {
      const hallucinatedResult = makeHallucinatedResult(doc);

      // Mock Claude to return the hallucinated result
      const mockCreate = vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: JSON.stringify(hallucinatedResult) }],
      });
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      const result = await tailorResume({
        document: doc,
        jdAnalysis: analysis,
        jdContent: 'Senior engineer role',
        intensity: 'keyword',
      });

      // The valid suggestion should be preserved
      expect(result.suggestions.length).toBe(1);
      expect(result.suggestions[0].sectionId).toBe('sec-exp');
      expect(result.suggestions[0].entryId).toBe('entry-exp-1');

      // Warnings should mention the stripped suggestions
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some(w => w.includes('stripped'))).toBe(true);
    });
  });

  describe('match score lifecycle', () => {
    it('should update match score after accepting keyword-adding suggestion', () => {
      // Compute initial score
      const initialScore = computeMatchScore(doc, analysis);

      // Apply a rewrite suggestion that adds JD keywords (AWS, Kubernetes, cloud-native)
      const suggestion: BulletSuggestion = {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'rewrite',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led development of cloud-native distributed systems on AWS with Kubernetes, serving 5M daily users across scalable microservices',
        rationale: 'Added cloud-native, AWS, Kubernetes, distributed systems, scalability',
        sourceId: 'bullet-exp-1-1',
        keywordsIncorporated: ['aws', 'kubernetes', 'cloud-native', 'distributed systems', 'scalability'],
        confidence: 'high',
      };

      const updatedDoc = applySuggestion(doc, suggestion);
      const updatedScore = computeMatchScore(updatedDoc, analysis);

      // Score should increase (we added multiple relevant keywords)
      expect(updatedScore.overall).toBeGreaterThan(initialScore.overall);
    });

    it('should revert match score after reverting suggestion', () => {
      const suggestion: BulletSuggestion = {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'rewrite',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led development of cloud-native distributed systems on AWS with Kubernetes serving 5M users',
        rationale: 'Added keywords',
        sourceId: 'bullet-exp-1-1',
        confidence: 'high',
      };

      const initialScore = computeMatchScore(doc, analysis);
      const updatedDoc = applySuggestion(doc, suggestion);
      const revertedDoc = revertSuggestion(updatedDoc, suggestion);
      const revertedScore = computeMatchScore(revertedDoc, analysis);

      // Score should return to original after revert
      expect(revertedScore.overall).toBe(initialScore.overall);
    });
  });

  describe('bank pre-filter accuracy', () => {
    it('should pre-filter bank entries by JD keyword relevance', () => {
      const keywords = ['kubernetes', 'aws', 'terraform', 'distributed systems', 'cloud-native'];
      const filtered = preFilterByKeyword(bankEntries, keywords);

      // Should return entries with the most keyword overlap
      expect(filtered.length).toBeGreaterThan(0);
      expect(filtered.length).toBeLessThanOrEqual(15);

      // Top entries should be the most relevant (AWS, Kubernetes, Terraform content)
      const topEntry = filtered[0];
      const topScore = scoreEntryRelevance(topEntry, keywords);
      expect(topScore).toBeGreaterThan(0.5);

      // Entries with zero overlap should be excluded
      const gameDevEntry = bankEntries.find(e => e.title === 'Game Developer');
      expect(gameDevEntry).toBeDefined();
      const gameScore = scoreEntryRelevance(gameDevEntry!, keywords);
      expect(gameScore).toBe(0);
      expect(filtered.find(e => e.title === 'Game Developer')).toBeUndefined();
    });

    it('should rank entries by relevance score (highest first)', () => {
      const keywords = ['kubernetes', 'aws', 'terraform'];
      const filtered = preFilterByKeyword(bankEntries, keywords);

      // Verify descending relevance ordering
      for (let i = 1; i < filtered.length; i++) {
        const prevScore = scoreEntryRelevance(filtered[i - 1], keywords);
        const currScore = scoreEntryRelevance(filtered[i], keywords);
        expect(prevScore).toBeGreaterThanOrEqual(currScore);
      }
    });
  });

  describe('rate limiting', () => {
    it('should handle rapid successive tailoring calls', async () => {
      // This tests that the service can handle multiple calls without crashing.
      // Actual rate limiting is at the API layer; here we verify the service
      // handles multiple sequential calls gracefully.
      const keywordResult = makeKeywordResult(doc);
      const mockCreate = vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: JSON.stringify(keywordResult) }],
      });
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      const request = {
        document: doc,
        jdAnalysis: analysis,
        jdContent: 'Senior engineer role',
        intensity: 'keyword' as const,
      };

      // Make 5 rapid sequential calls
      const results = [];
      for (let i = 0; i < 5; i++) {
        results.push(await tailorResume(request));
      }

      // All calls should succeed with valid results
      expect(results).toHaveLength(5);
      for (const result of results) {
        expect(result.suggestions.length).toBeGreaterThan(0);
      }
      expect(mockCreate).toHaveBeenCalledTimes(5);
    });
  });

  describe('error recovery', () => {
    it('should handle Claude returning invalid JSON', async () => {
      const mockCreate = vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: 'This is not valid JSON at all' }],
      });
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      await expect(
        tailorResume({
          document: doc,
          jdAnalysis: analysis,
          jdContent: 'Senior engineer role',
          intensity: 'keyword',
        })
      ).rejects.toThrow('invalid JSON');
    });

    it('should handle Claude API timeout/error gracefully', async () => {
      const mockCreate = vi.fn().mockRejectedValue(
        new Error('Request timeout after 60000ms')
      );
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      await expect(
        tailorResume({
          document: doc,
          jdAnalysis: analysis,
          jdContent: 'Senior engineer role',
          intensity: 'keyword',
        })
      ).rejects.toThrow('Tailoring failed');
    });

    it('should handle empty response from Claude', async () => {
      const mockCreate = vi.fn().mockResolvedValue({
        content: [],
      });
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      await expect(
        tailorResume({
          document: doc,
          jdAnalysis: analysis,
          jdContent: 'Senior engineer role',
          intensity: 'keyword',
        })
      ).rejects.toThrow();
    });
  });

  describe('empty bank at balanced level', () => {
    it('should handle empty bank at balanced level by producing no swap suggestions', async () => {
      // Create a balanced result with no swaps (since bank is empty)
      const balancedNoSwap: TailoringResult = {
        suggestions: [
          {
            sectionId: 'sec-exp',
            entryId: 'entry-exp-1',
            bulletId: 'bullet-exp-1-1',
            action: 'rewrite',
            originalText: 'Led development of microservices architecture serving 5M daily users',
            suggestedText: 'Led development of cloud-native microservices on AWS with Kubernetes',
            rationale: 'Rewrite with JD keywords',
            sourceId: 'bullet-exp-1-1',
            confidence: 'high',
          },
        ],
        swapSuggestions: [],
        matchScore: {
          overall: 75,
          breakdown: {
            hardSkills: { score: 80, matched: 4, total: 5, details: [] },
            softSkills: { score: 60, matched: 1, total: 2, details: [] },
            keywords: { score: 71, matched: 5, total: 7, details: [] },
            structure: { score: 80, matched: 5, total: 6, details: [] },
          },
        },
        warnings: [],
      };

      const mockCreate = vi.fn().mockResolvedValue({
        content: [{ type: 'text', text: JSON.stringify(balancedNoSwap) }],
      });
      vi.mocked(getAnthropicClient).mockReturnValue({
        messages: { create: mockCreate },
      } as unknown as ReturnType<typeof getAnthropicClient>);

      const result = await tailorResume({
        document: doc,
        jdAnalysis: analysis,
        jdContent: 'Senior engineer role',
        intensity: 'balanced',
        bankEntries: [], // empty bank
      });

      // Should still return suggestions but no swaps
      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.swapSuggestions).toEqual([]);

      // Validation should pass (no swaps to validate against empty bank)
      const validation = validateTailoringResult(result, doc, [], 'balanced');
      expect(validation.errors).toEqual([]);
    });
  });

  describe('diff engine integration', () => {
    it('should compute word-level diffs for rewrite suggestions', () => {
      const original = 'Led development of microservices architecture serving 5M daily users';
      const suggested = 'Led development of cloud-native microservices architecture on AWS serving 5M daily users';

      const diff = computeBulletDiff(original, suggested);
      expect(diff.length).toBeGreaterThan(0);

      // Should have at least one added segment (cloud-native, on AWS)
      const addedParts = diff.filter(d => d.type === 'added');
      expect(addedParts.length).toBeGreaterThan(0);

      // Should have unchanged segments for common text
      const unchangedParts = diff.filter(d => d.type === 'unchanged');
      expect(unchangedParts.length).toBeGreaterThan(0);
    });
  });

  describe('suggestion applier integration', () => {
    it('should apply rewrite and verify document integrity', () => {
      const suggestion: BulletSuggestion = {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'rewrite',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led AWS cloud-native microservices development serving 5M daily users',
        rationale: 'Added AWS and cloud-native',
        sourceId: 'bullet-exp-1-1',
        confidence: 'high',
      };

      const updated = applySuggestion(doc, suggestion);

      // Document should be a different object (immutability)
      expect(updated).not.toBe(doc);

      // Original document should be unchanged
      expect(doc.sections[0].entries[0].bullets[0].text).toBe(
        'Led development of microservices architecture serving 5M daily users'
      );

      // Updated document should have new text
      expect(updated.sections[0].entries[0].bullets[0].text).toBe(suggestion.suggestedText);
    });

    it('should apply add action and verify new bullet exists', () => {
      const suggestion: BulletSuggestion = {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: null,
        action: 'add',
        originalText: '',
        suggestedText: 'Deployed scalable services to AWS EKS with Terraform',
        rationale: 'Adding relevant experience',
        sourceId: 'bank-entry-1',
        confidence: 'medium',
      };

      const updated = applySuggestion(doc, suggestion);
      const entry = updated.sections[0].entries[0];

      // Original had 3 bullets, now should have 4
      expect(entry.bullets).toHaveLength(4);
      expect(entry.bullets[3].text).toBe(suggestion.suggestedText);
    });

    it('should apply remove action (soft delete via visible=false)', () => {
      const suggestion: BulletSuggestion = {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-3',
        action: 'remove',
        originalText: 'Mentored team of 5 junior developers on best practices',
        suggestedText: '',
        rationale: 'Less relevant to this JD',
        confidence: 'low',
      };

      const updated = applySuggestion(doc, suggestion);
      const removedBullet = updated.sections[0].entries[0].bullets.find(
        b => b.id === 'bullet-exp-1-3'
      );

      // Bullet should still exist but be invisible
      expect(removedBullet).toBeDefined();
      expect(removedBullet!.visible).toBe(false);
    });

    it('should handle keep action (no change)', () => {
      const suggestion: BulletSuggestion = {
        sectionId: 'sec-exp',
        entryId: 'entry-exp-1',
        bulletId: 'bullet-exp-1-1',
        action: 'keep',
        originalText: 'Led development of microservices architecture serving 5M daily users',
        suggestedText: 'Led development of microservices architecture serving 5M daily users',
        rationale: 'Already good',
        confidence: 'high',
      };

      const updated = applySuggestion(doc, suggestion);
      expect(updated.sections[0].entries[0].bullets[0].text).toBe(doc.sections[0].entries[0].bullets[0].text);
    });
  });

  describe('validator scope enforcement', () => {
    it('should reject add/remove actions at keyword intensity', () => {
      const addResult: TailoringResult = {
        suggestions: [
          {
            sectionId: 'sec-exp',
            entryId: 'entry-exp-1',
            bulletId: null,
            action: 'add',
            originalText: '',
            suggestedText: 'New bullet text',
            rationale: 'Adding content',
            confidence: 'medium',
          },
        ],
        swapSuggestions: [],
        matchScore: { overall: 70, breakdown: { hardSkills: { score: 70, matched: 3, total: 5, details: [] }, softSkills: { score: 60, matched: 1, total: 2, details: [] }, keywords: { score: 60, matched: 4, total: 7, details: [] }, structure: { score: 80, matched: 5, total: 6, details: [] } } },
        warnings: [],
      };

      const validation = validateTailoringResult(addResult, doc, [], 'keyword');
      expect(validation.valid).toBe(false);
      expect(validation.errors.some(e => e.includes('not allowed at keyword'))).toBe(true);
    });

    it('should require sourceId on add actions at balanced/restart levels', () => {
      const addNoSource: TailoringResult = {
        suggestions: [
          {
            sectionId: 'sec-exp',
            entryId: 'entry-exp-1',
            bulletId: null,
            action: 'add',
            originalText: '',
            suggestedText: 'New bullet without source',
            rationale: 'Adding content',
            confidence: 'medium',
            // No sourceId -- should produce warning
          },
        ],
        swapSuggestions: [],
        matchScore: { overall: 70, breakdown: { hardSkills: { score: 70, matched: 3, total: 5, details: [] }, softSkills: { score: 60, matched: 1, total: 2, details: [] }, keywords: { score: 60, matched: 4, total: 7, details: [] }, structure: { score: 80, matched: 5, total: 6, details: [] } } },
        warnings: [],
      };

      const validation = validateTailoringResult(addNoSource, doc, [], 'balanced');
      expect(validation.warnings.some(w => w.includes('sourceId'))).toBe(true);
    });
  });
});
