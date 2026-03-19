/**
 * Tailoring API Route
 *
 * POST /api/tailor - Tailor a resume for a target job description.
 *
 * Accepts a resume document, JD analysis, JD content, intensity level,
 * and optional bank entries. Returns a TailoringResult with suggestions.
 *
 * Requires authentication via requireAuth().
 * This is an AI route -- uses the Anthropic API.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { tailorResume } from '@/lib/ai/tailoring-service';
import { resumeDocumentSchema } from '@/lib/resume/schema';
import type { TailoringRequest } from '@/types/tailoring';

/** Zod schema for JDRequirement */
const jdRequirementSchema = z.object({
  term: z.string(),
  importance: z.enum(['required', 'preferred', 'nice-to-have']),
  context: z.string(),
});

/** Zod schema for JDPriority */
const jdPrioritySchema = z.object({
  category: z.string(),
  weight: z.number(),
});

/** Zod schema for JDAnalysis */
const jdAnalysisSchema = z.object({
  hardSkills: z.array(jdRequirementSchema),
  softSkills: z.array(jdRequirementSchema),
  keywords: z.array(z.string()),
  experienceLevel: z.string(),
  educationRequirements: z.array(z.string()),
  industryTerms: z.array(z.string()),
  priorities: z.array(jdPrioritySchema),
});

/** Zod schema for ExperienceBankBullet */
const bankBulletSchema = z.object({
  id: z.string(),
  text: z.string(),
  skills: z.array(z.string()),
});

/** Zod schema for ExperienceBankEntry */
const bankEntrySchema = z.object({
  id: z.string(),
  category: z.enum(['job', 'project', 'education', 'certification', 'skill', 'award', 'volunteer', 'publication']),
  title: z.string(),
  organization: z.string().optional(),
  location: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  url: z.string().optional(),
  description: z.string().optional(),
  bullets: z.array(bankBulletSchema),
  skills: z.array(z.string()),
  relevanceContext: z.string().optional(),
  sourceResumeId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archived: z.boolean(),
});

/** Zod schema for the tailoring request body */
const tailorRequestSchema = z.object({
  document: resumeDocumentSchema,
  jdAnalysis: jdAnalysisSchema,
  jdContent: z.string().min(1, 'Job description content is required'),
  intensity: z.enum(['keyword', 'minor', 'balanced', 'restart']),
  bankEntries: z.array(bankEntrySchema).optional(),
  deepAnalysisContext: z.string().optional(),
});

/**
 * POST /api/tailor
 *
 * Tailor a resume for a target job description.
 *
 * @returns 200 with TailoringResult on success
 * @returns 400 for invalid input
 * @returns 401 for unauthenticated requests
 * @returns 502 for Claude API errors
 */
export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = tailorRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const tailoringRequest: TailoringRequest = {
      document: parsed.data.document,
      jdAnalysis: parsed.data.jdAnalysis,
      jdContent: parsed.data.jdContent,
      intensity: parsed.data.intensity,
      bankEntries: parsed.data.bankEntries,
      deepAnalysisContext: parsed.data.deepAnalysisContext,
    };

    console.log(
      `[tailor-api] POST /api/tailor: intensity=${parsed.data.intensity}, ` +
      `sections=${parsed.data.document.sections.length}, ` +
      `bankEntries=${parsed.data.bankEntries?.length ?? 0}, ` +
      `deepAnalysis=${!!parsed.data.deepAnalysisContext}`
    );

    const result = await tailorResume(tailoringRequest);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('[tailor-api] POST /api/tailor error:', error);

    // Claude API errors return 502
    if (
      error instanceof Error &&
      (error.message.includes('Tailoring failed') ||
        error.message.includes('invalid JSON'))
    ) {
      return NextResponse.json(
        { error: 'AI tailoring service error', message: error.message },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
