/**
 * Dashboard data aggregation logic.
 *
 * Extracts dashboard stats from the database using Drizzle ORM.
 * Separated from the API route for testability.
 */
import { eq, count, desc, and, isNotNull, sql } from 'drizzle-orm';
import { getDb } from './index';
import { resumes, applications } from './schema';
import { settingsRepository } from './settings-repository';

export interface DashboardData {
  resumeCount: number;
  applicationCounts: Record<string, number>;
  activeApplications: number;
  avgMatchScore: number;
  recentResumes: Array<{
    id: string;
    name: string;
    updatedAt: string;
  }>;
  recentApplications: Array<{
    id: string;
    companyName: string;
    roleTitle: string;
    status: string;
    updatedAt: string;
  }>;
  hasApiKey: boolean;
}

/**
 * Fetch all dashboard data for a user in one call.
 * Runs 5 Drizzle queries + 1 settings check.
 */
export async function getDashboardData(userId: string): Promise<DashboardData> {
  const db = getDb();

  // 1. Resume count
  const [resumeCountResult] = await db
    .select({ count: count() })
    .from(resumes)
    .where(eq(resumes.userId, userId));
  const resumeCount = resumeCountResult?.count ?? 0;

  // 2. Application counts by status
  const statusCounts = await db
    .select({
      status: applications.status,
      count: count(),
    })
    .from(applications)
    .where(eq(applications.userId, userId))
    .groupBy(applications.status);

  const applicationCounts: Record<string, number> = {};
  let totalApplications = 0;
  let rejectedCount = 0;
  for (const row of statusCounts) {
    applicationCounts[row.status] = row.count;
    totalApplications += row.count;
    if (row.status === 'rejected') {
      rejectedCount = row.count;
    }
  }
  const activeApplications = totalApplications - rejectedCount;

  // 3. Avg match score (rounded integer, 0 when no data)
  const [avgResult] = await db
    .select({
      avg: sql<number>`avg(${applications.matchScore})`,
    })
    .from(applications)
    .where(
      and(
        eq(applications.userId, userId),
        isNotNull(applications.matchScore)
      )
    );
  const avgMatchScore = avgResult?.avg != null ? Math.round(avgResult.avg) : 0;

  // 4. Recent 5 resumes ordered by updatedAt desc
  const recentResumes = await db
    .select({
      id: resumes.id,
      name: resumes.name,
      updatedAt: resumes.updatedAt,
    })
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(desc(resumes.updatedAt))
    .limit(5);

  // 5. Recent 5 applications ordered by updatedAt desc
  const recentApplications = await db
    .select({
      id: applications.id,
      companyName: applications.companyName,
      roleTitle: applications.roleTitle,
      status: applications.status,
      updatedAt: applications.updatedAt,
    })
    .from(applications)
    .where(eq(applications.userId, userId))
    .orderBy(desc(applications.updatedAt))
    .limit(5);

  // 6. Check if user has API key
  const hasApiKey = await settingsRepository.getApiKeyExists(userId);

  return {
    resumeCount,
    applicationCounts,
    activeApplications,
    avgMatchScore,
    recentResumes,
    recentApplications,
    hasApiKey,
  };
}
