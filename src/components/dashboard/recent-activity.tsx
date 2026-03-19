'use client';

/**
 * Recent activity components for the dashboard.
 *
 * RecentResumes: Compact list of up to 5 recent resumes with relative timestamps.
 * RecentApplications: Compact list of up to 5 recent applications with status badges.
 *
 * Uses a simple relative time helper to avoid adding date-fns as a dependency.
 */

import Link from 'next/link';
import { FileText, Briefcase } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/* ---------- Relative time helper ---------- */

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;

  if (diffMs < 0) return 'just now';

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;

  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

/* ---------- Status badge config ---------- */

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  saved: {
    label: 'Saved',
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  applied: {
    label: 'Applied',
    className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  },
  phone_screen: {
    label: 'Phone Screen',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  onsite: {
    label: 'Onsite',
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  },
  offer: {
    label: 'Offer',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  },
};

/* ---------- RecentResumes ---------- */

interface RecentResume {
  id: string;
  name: string;
  updatedAt: string;
}

interface RecentResumesProps {
  items: RecentResume[];
}

export function RecentResumes({ items }: RecentResumesProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">Recent Resumes</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No resumes yet
          </p>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/editor/${item.id}`}
                  className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted"
                >
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate text-foreground">
                    {item.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(item.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------- RecentApplications ---------- */

interface RecentApplication {
  id: string;
  companyName: string;
  roleTitle: string;
  status: string;
  updatedAt: string;
}

interface RecentApplicationsProps {
  items: RecentApplication[];
}

export function RecentApplications({ items }: RecentApplicationsProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">
          Recent Applications
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No applications yet
          </p>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => {
              const badge = STATUS_BADGE[item.status] ?? {
                label: item.status,
                className: 'bg-muted text-muted-foreground',
              };
              return (
                <li key={item.id}>
                  <Link
                    href="/applications"
                    className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted"
                  >
                    <Briefcase className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <span className="truncate text-foreground">
                        {item.companyName}
                      </span>
                      <span className="ml-1 text-xs text-muted-foreground">
                        {item.roleTitle}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatRelativeTime(item.updatedAt)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
