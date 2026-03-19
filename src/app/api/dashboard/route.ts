/**
 * Dashboard API - Aggregated stats
 *
 * GET /api/dashboard - Returns resume count, application counts by status,
 *   avg match score, recent resumes, recent applications, and hasApiKey flag.
 *
 * Requires authentication via requireAuth().
 */
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { getDashboardData } from '@/lib/db/dashboard-data';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const userId = session.user.id;

  try {
    const data = await getDashboardData(userId);
    return NextResponse.json(data);
  } catch (err) {
    console.error('GET /api/dashboard error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}
