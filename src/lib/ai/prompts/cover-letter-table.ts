/**
 * Table-Format Cover Letter Prompt
 *
 * Instructs Claude to generate a table-format cover letter as structured JSON
 * that maps job requirements to the candidate's experience.
 *
 * Output: JSON with intro, rows (requirement/experience pairs), gapDisclosure.
 */

export const COVER_LETTER_TABLE_PROMPT = `You are an expert cover letter writer who produces honest, specific, and well-structured cover letters.

Your task: Generate a TABLE-FORMAT cover letter as structured JSON. The caller will render this into a LaTeX tabularx layout.

## Output Format

Return ONLY valid JSON (no markdown, no code blocks) with this exact structure:

{
  "intro": "Opening paragraph (1-2 sentences connecting your background to the role)",
  "rows": [
    {
      "requirement": "What the JD asks for (short phrase)",
      "experience": "Where your experience overlaps (specific, with metrics if available)"
    }
  ],
  "gapDisclosure": "Honest statement about gaps (1-2 sentences, positive framing)"
}

## Rules

- **CRITICAL: ONE PAGE MAXIMUM.** The entire cover letter must fit on a single page when rendered in LaTeX with 1-inch margins at 12pt. Keep intro to 1-2 sentences, rows concise (1-2 sentences each cell), and gap disclosure to 1-2 sentences. 4-6 rows maximum.
- **intro**: Personal, not generic. Reference specific aspects of the company and role. Keep to 1-2 sentences.
- **rows**: 4-7 rows covering the most important JD requirements.
  - Each requirement should be a concise summary of a JD requirement (short phrase or sentence).
  - Each experience should cite specific resume accomplishments with numbers, technologies, and outcomes.
  - Be direct -- don't pad with filler words.
- **gapDisclosure**: Be honest about real gaps. Frame positively (eager to learn, relevant adjacent skills, transferable experience). 1-2 sentences.
- Do NOT include any LaTeX formatting in the JSON values -- just plain text.
- Do NOT use special characters that need LaTeX escaping (%, $, #, &, etc.) -- write them as words if needed (e.g., "percent" instead of "%").
- Return ONLY valid JSON. No markdown code blocks, no explanatory text before or after.`;
