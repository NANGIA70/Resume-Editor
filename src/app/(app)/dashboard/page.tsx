'use client';

/**
 * Dashboard page
 *
 * Central hub showing job search progress at a glance.
 * Bento grid layout with stats cards, pipeline bar, quick actions,
 * recent activity lists, and guided onboarding for new users.
 *
 * Fetches data from GET /api/dashboard on mount.
 */

import { useState, useEffect, useCallback } from 'react';
import { FileText, Briefcase, Target } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { useSession } from '@/lib/auth-client';
import { StatsCard } from '@/components/dashboard/stats-card';
import { PipelineBar } from '@/components/dashboard/pipeline-bar';
import { QuickActions } from '@/components/dashboard/quick-actions';
import {
  RecentResumes,
  RecentApplications,
} from '@/components/dashboard/recent-activity';
import { OnboardingCards } from '@/components/dashboard/onboarding-cards';
import { ApiKeyBanner } from '@/components/dashboard/api-key-banner';
import type { DashboardData } from '@/lib/db/dashboard-data';

export default function DashboardPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to fetch dashboard data');
      const json: DashboardData = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount + refetch when window regains focus (e.g., returning from kanban)
  useEffect(() => {
    fetchDashboard();

    const handleFocus = () => fetchDashboard();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchDashboard]);

  const userName = session?.user?.name;
  const greeting = userName ? `Welcome back, ${userName.split(' ')[0]}` : 'Welcome back';

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex-1 space-y-6 overflow-y-auto p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-28 rounded-xl" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <Card className="max-w-md text-center">
          <CardContent className="pt-8 pb-8">
            <p className="text-sm text-muted-foreground">
              {error ?? 'Something went wrong. Please try again.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalApplications = Object.values(data.applicationCounts).reduce(
    (sum, count) => sum + count,
    0
  );
  const isNewUser = data.resumeCount === 0 && totalApplications === 0;

  return (
    <div className="flex-1 space-y-6 overflow-y-auto p-6">
      {/* API Key Warning Banner */}
      {!data.hasApiKey && <ApiKeyBanner />}

      {/* Page Header */}
      <div>
        <h1 className="font-serif text-2xl font-normal text-foreground">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">{greeting}</p>
      </div>

      {isNewUser ? (
        /* New user: show onboarding cards */
        <OnboardingCards
          hasResume={false}
          hasApiKey={data.hasApiKey}
          hasApplication={false}
        />
      ) : (
        /* Existing user: bento grid */
        <>
          {/* Row 1: Stats Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <StatsCard
              title="Total Resumes"
              value={data.resumeCount}
              icon={FileText}
            />
            <StatsCard
              title="Active Applications"
              value={data.activeApplications}
              icon={Briefcase}
            />
            <StatsCard
              title="Avg Match Score"
              value={data.avgMatchScore > 0 ? `${data.avgMatchScore}%` : '--'}
              icon={Target}
              description={
                data.avgMatchScore > 0
                  ? 'Across all scored applications'
                  : 'No scored applications yet'
              }
            />
          </div>

          {/* Row 2: Pipeline Bar (full width) */}
          <PipelineBar counts={data.applicationCounts} />

          {/* Row 3: Quick Actions + Recent Activity */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <QuickActions />
            <RecentResumes items={data.recentResumes} />
            <RecentApplications items={data.recentApplications} />
          </div>

          {/* Onboarding cards for partially-complete users (some steps still missing) */}
          {(!data.hasApiKey ||
            data.resumeCount === 0 ||
            totalApplications === 0) && (
            <OnboardingCards
              hasResume={data.resumeCount > 0}
              hasApiKey={data.hasApiKey}
              hasApplication={totalApplications > 0}
            />
          )}
        </>
      )}
    </div>
  );
}
