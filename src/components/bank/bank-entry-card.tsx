'use client';

/**
 * Expandable card displaying a single experience bank entry.
 * Collapsed: title, organization, date range, and skill badges.
 * Expanded: full details including description, bullets, location, url.
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ExperienceBankEntry } from '@/types/experience-bank';

interface BankEntryCardProps {
  entry: ExperienceBankEntry;
  onEdit: (entry: ExperienceBankEntry) => void;
  onArchive: (id: string) => void;
}

/**
 * Format a YYYY-MM date string to "Mon YYYY" (e.g., "Jan 2020").
 * Returns the original string if it doesn't match the expected format.
 */
function formatDate(dateStr?: string): string {
  if (!dateStr) return '';
  if (dateStr.toLowerCase() === 'present') return 'Present';

  const match = dateStr.match(/^(\d{4})-(\d{2})$/);
  if (!match) return dateStr;

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthIndex = parseInt(match[2], 10) - 1;
  if (monthIndex < 0 || monthIndex > 11) return dateStr;

  return `${months[monthIndex]} ${match[1]}`;
}

function formatDateRange(startDate?: string, endDate?: string): string {
  const start = formatDate(startDate);
  const end = formatDate(endDate);

  if (start && end) return `${start} - ${end}`;
  if (start) return `${start} - Present`;
  if (end) return end;
  return '';
}

export function BankEntryCard({ entry, onEdit, onArchive }: BankEntryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const dateRange = formatDateRange(entry.startDate, entry.endDate);

  return (
    <div
      className="rounded-lg border border-border bg-card transition-shadow hover:shadow-sm"
      data-testid={`bank-entry-card-${entry.id}`}
    >
      {/* Collapsed header */}
      <div
        className="flex cursor-pointer items-center gap-3 px-4 py-3"
        onClick={() => setExpanded(!expanded)}
        data-testid={`bank-entry-header-${entry.id}`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-foreground truncate" data-testid="entry-title">
              {entry.title}
            </h3>
            <Badge variant="outline" className="shrink-0 text-[10px]">
              {entry.category}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
            {entry.organization && (
              <span data-testid="entry-organization">{entry.organization}</span>
            )}
            {entry.organization && dateRange && <span>-</span>}
            {dateRange && <span data-testid="entry-dates">{dateRange}</span>}
          </div>
          {entry.skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {entry.skills.slice(0, 5).map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="text-[10px] h-4 px-1.5"
                  data-testid="skill-tag"
                >
                  {skill}
                </Badge>
              ))}
              {entry.skills.length > 5 && (
                <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                  +{entry.skills.length - 5}
                </Badge>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(entry);
            }}
            data-testid={`edit-btn-${entry.id}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          {!confirmArchive ? (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmArchive(true);
              }}
              data-testid={`archive-btn-${entry.id}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground/70" />
            </Button>
          ) : (
            <Button
              variant="destructive"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onArchive(entry.id);
                setConfirmArchive(false);
              }}
              data-testid={`confirm-archive-btn-${entry.id}`}
            >
              Confirm
            </Button>
          )}
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground/70" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground/70" />
          )}
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border px-4 py-3 space-y-2" data-testid={`bank-entry-details-${entry.id}`}>
          {entry.location && (
            <div className="text-sm text-muted-foreground">
              <span className="font-medium">Location:</span> {entry.location}
            </div>
          )}
          {entry.url && (
            <div className="text-sm text-muted-foreground">
              <span className="font-medium">URL:</span>{' '}
              <a href={entry.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                {entry.url}
              </a>
            </div>
          )}
          {entry.description && (
            <div className="text-sm text-foreground">
              <span className="font-medium">Description:</span> {entry.description}
            </div>
          )}
          {entry.bullets.length > 0 && (
            <div>
              <span className="text-sm font-medium text-foreground">Bullets:</span>
              <ul className="list-disc list-inside mt-1 space-y-1" data-testid="entry-bullets">
                {entry.bullets.map((bullet) => (
                  <li key={bullet.id} className="text-sm text-muted-foreground">
                    {bullet.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {entry.skills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {entry.skills.map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="text-xs"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
