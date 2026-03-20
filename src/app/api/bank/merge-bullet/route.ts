/**
 * AI Bullet Merge API - POST /api/bank/merge-bullet
 *
 * Uses Claude Haiku to combine two similar bullet point versions
 * into a single superior version with the strongest action verb,
 * most specific metrics, and clearest impact statement.
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-helpers';
import { getAnthropicClientForUser } from '@/lib/ai/client';

const mergeBulletSchema = z.object({
  bulletA: z.string().min(1, 'Bullet A is required'),
  bulletB: z.string().min(1, 'Bullet B is required'),
});

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const body = await request.json();
    const parsed = mergeBulletSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { bulletA, bulletB } = parsed.data;

    const client = await getAnthropicClientForUser(userId);

    const response = await client.messages.create({
      model: 'claude-haiku-4-20250414',
      max_tokens: 256,
      system:
        'You are a resume writing expert. Combine these two bullet point versions into a single superior version. Use the strongest action verb, the most specific metrics/numbers, and the clearest impact statement. Return ONLY the merged bullet text, nothing else.',
      messages: [
        {
          role: 'user',
          content: `Bullet A: ${bulletA}\n\nBullet B: ${bulletB}`,
        },
      ],
    });

    // Extract text from the response
    const textBlock = response.content.find((block) => block.type === 'text');
    const mergedText = textBlock?.text?.trim() ?? bulletA;

    return NextResponse.json({ mergedText });
  } catch (err) {
    console.error('POST /api/bank/merge-bullet error:', err);
    return NextResponse.json(
      { error: 'Failed to merge bullets' },
      { status: 500 }
    );
  }
}
