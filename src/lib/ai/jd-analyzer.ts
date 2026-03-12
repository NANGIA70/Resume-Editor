/**
 * JD Analysis Orchestration
 *
 * Calls Claude Haiku to analyze a job description and extract
 * structured requirements. Returns the analysis and a flat
 * deduplicated list of keywords.
 */
import { getAnthropicClient } from './client';
import { JD_ANALYZE_SYSTEM_PROMPT, jdAnalyzeJsonSchema } from './prompts/jd-analyze';
import type { JDAnalysis } from '@/types/job-description';

/**
 * Analyze a job description using Claude Haiku.
 *
 * @param content - The full job description text
 * @returns An object with the structured analysis and a flat keyword list
 * @throws Error if the Claude API call fails or returns invalid data
 */
export async function analyzeJobDescription(
  content: string
): Promise<{ analysis: JDAnalysis; keywords: string[] }> {
  try {
    const client = getAnthropicClient();

    const schemaPrompt = `\n\nYou MUST respond with valid JSON matching this schema exactly:\n${JSON.stringify(jdAnalyzeJsonSchema, null, 2)}\n\nRespond with ONLY the JSON object, no additional text.`;

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      system: [
        {
          type: 'text',
          text: JD_ANALYZE_SYSTEM_PROMPT + schemaPrompt,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: content,
        },
      ],
    });

    // Extract text from response
    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('No text block in Claude response');
    }

    const responseText = textBlock.text.trim();

    // Parse JSON from response (handle potential markdown code blocks)
    let jsonText = responseText;
    const codeBlockMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      jsonText = codeBlockMatch[1].trim();
    }

    let analysis: JDAnalysis;
    try {
      analysis = JSON.parse(jsonText) as JDAnalysis;
    } catch {
      console.error('[jd-analyzer] Failed to parse Claude response as JSON:', responseText.slice(0, 200));
      throw new Error('Claude returned invalid JSON for JD analysis');
    }

    // Extract flat deduplicated keyword list from analysis
    const keywords = extractKeywords(analysis);

    console.log(
      `[jd-analyzer] Analysis complete: ${analysis.hardSkills.length} hard skills, ` +
      `${analysis.softSkills.length} soft skills, ${keywords.length} keywords`
    );

    return { analysis, keywords };
  } catch (err) {
    console.error('[jd-analyzer] JD analysis failed:', err);
    if (err instanceof Error && err.message.includes('invalid JSON')) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    throw new Error(`JD analysis failed: ${message}`);
  }
}

/**
 * Extract a flat, deduplicated keyword list from a JDAnalysis.
 * Combines hard skills, soft skills, and keywords from the analysis.
 */
export function extractKeywords(analysis: JDAnalysis): string[] {
  const keywordSet = new Set<string>();

  // Add hard skill terms
  for (const skill of analysis.hardSkills) {
    keywordSet.add(skill.term.toLowerCase());
  }

  // Add soft skill terms
  for (const skill of analysis.softSkills) {
    keywordSet.add(skill.term.toLowerCase());
  }

  // Add keywords from the analysis
  for (const keyword of analysis.keywords) {
    keywordSet.add(keyword.toLowerCase());
  }

  return Array.from(keywordSet).sort();
}
