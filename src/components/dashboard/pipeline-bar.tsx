'use client';

/**
 * PipelineBar component
 *
 * Horizontal colored bar with proportional segments for each application status.
 * Clicking a segment navigates to /applications?status=X.
 * Visual centerpiece of the dashboard.
 */

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { APPLICATION_STATUSES } from '@/lib/db/schema';

interface PipelineBarProps {
  counts: Record<string, number>;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; textColor: string }> = {
  saved: { label: 'Saved', color: 'bg-blue-500', textColor: 'text-blue-600 dark:text-blue-400' },
  applied: { label: 'Applied', color: 'bg-indigo-500', textColor: 'text-indigo-600 dark:text-indigo-400' },
  phone_screen: { label: 'Phone Screen', color: 'bg-amber-500', textColor: 'text-amber-600 dark:text-amber-400' },
  onsite: { label: 'Onsite', color: 'bg-purple-500', textColor: 'text-purple-600 dark:text-purple-400' },
  offer: { label: 'Offer', color: 'bg-emerald-500', textColor: 'text-emerald-600 dark:text-emerald-400' },
  rejected: { label: 'Rejected', color: 'bg-rose-400', textColor: 'text-rose-500 dark:text-rose-400' },
};

export function PipelineBar({ counts }: PipelineBarProps) {
  const router = useRouter();

  const total = APPLICATION_STATUSES.reduce(
    (sum, status) => sum + (counts[status] ?? 0),
    0
  );

  const segments = APPLICATION_STATUSES.map((status) => ({
    status,
    count: counts[status] ?? 0,
    pct: total > 0 ? ((counts[status] ?? 0) / total) * 100 : 0,
    ...STATUS_CONFIG[status],
  })).filter((s) => s.count > 0);

  const handleClick = (status: string) => {
    router.push(`/applications?status=${status}`);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Application Pipeline</CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex h-12 items-center justify-center rounded-full bg-muted">
            <p className="text-sm text-muted-foreground">No applications yet</p>
          </div>
        ) : (
          <>
            {/* Bar */}
            <div className="flex h-8 w-full overflow-hidden rounded-full">
              {segments.map((seg, i) => (
                <button
                  key={seg.status}
                  type="button"
                  onClick={() => handleClick(seg.status)}
                  className={`${seg.color} h-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    i === 0 && segments.length === 1
                      ? 'rounded-full'
                      : i === 0
                        ? 'rounded-l-full'
                        : i === segments.length - 1
                          ? 'rounded-r-full'
                          : ''
                  }`}
                  style={{ width: `${Math.max(seg.pct, 3)}%` }}
                  title={`${seg.label}: ${seg.count}`}
                  aria-label={`${seg.label}: ${seg.count} application${seg.count !== 1 ? 's' : ''}`}
                />
              ))}
            </div>

            {/* Labels */}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {APPLICATION_STATUSES.map((status) => {
                const config = STATUS_CONFIG[status];
                const statusCount = counts[status] ?? 0;
                if (statusCount === 0) return null;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleClick(status)}
                    className="flex items-center gap-1.5 text-xs hover:underline"
                  >
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-full ${config.color}`}
                    />
                    <span className={`font-medium ${config.textColor}`}>
                      {config.label}
                    </span>
                    <span className="text-muted-foreground">{statusCount}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
