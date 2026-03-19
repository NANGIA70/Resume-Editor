'use client';

/**
 * StatusTimeline component
 *
 * Renders a vertical timeline of application events: status changes,
 * interview rounds, and notes. Each entry shows a dot (colored by type),
 * label, and editable date.
 */

import { useState } from 'react';
import { CalendarCheck, MessageSquare } from 'lucide-react';
import { formatRelativeDate } from '@/lib/utils';
import type { ApplicationEventRow } from '@/lib/db/application-repository';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface StatusTimelineProps {
  events: ApplicationEventRow[];
  onEditDate: (eventId: string, newDate: string) => void;
}

/** Convert snake_case status to display name (e.g. "phone_screen" -> "Phone Screen") */
function formatStatusLabel(status: string): string {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function StatusTimeline({ events, onEditDate }: StatusTimelineProps) {
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingDate, setEditingDate] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleDateClick = (event: ApplicationEventRow) => {
    setEditingEventId(event.id);
    // Format to datetime-local input value
    const date = new Date(event.occurredAt);
    setEditingDate(date.toISOString().slice(0, 16));
  };

  const handleDateChange = (newValue: string) => {
    setEditingDate(newValue);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    if (editingEventId && editingDate) {
      onEditDate(editingEventId, new Date(editingDate).toISOString());
    }
    setConfirmOpen(false);
    setEditingEventId(null);
  };

  const handleCancel = () => {
    setConfirmOpen(false);
    setEditingEventId(null);
  };

  if (events.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">No status changes yet.</p>
    );
  }

  return (
    <>
      <div className="relative space-y-0">
        {events.map((event, index) => {
          const isLast = index === events.length - 1;
          const eventType = event.eventType ?? 'status_change';
          const isInterviewRound = eventType === 'interview_round';
          const isNote = eventType === 'note';

          let label: string;
          if (isInterviewRound || isNote) {
            label = event.label ?? (isInterviewRound ? 'Interview Round' : 'Note');
          } else {
            label = event.fromStatus
              ? `${formatStatusLabel(event.fromStatus)} \u2192 ${formatStatusLabel(event.toStatus)}`
              : `Created as ${formatStatusLabel(event.toStatus)}`;
          }

          const dateStr = new Date(event.occurredAt).toLocaleDateString(
            'en-US',
            {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            }
          );

          return (
            <div key={event.id} className="relative flex gap-3 pb-4">
              {/* Vertical line */}
              {!isLast && (
                <div className="absolute left-[5px] top-3 h-full w-px bg-border" />
              )}

              {/* Dot / Icon */}
              {isInterviewRound ? (
                <div className="relative z-10 mt-1 flex h-[14px] w-[14px] flex-shrink-0 items-center justify-center rounded-full bg-amber-500 dark:bg-amber-400">
                  <CalendarCheck className="h-2.5 w-2.5 text-white dark:text-amber-950" />
                </div>
              ) : isNote ? (
                <div className="relative z-10 mt-1 flex h-[14px] w-[14px] flex-shrink-0 items-center justify-center rounded-full bg-blue-500 dark:bg-blue-400">
                  <MessageSquare className="h-2.5 w-2.5 text-white dark:text-blue-950" />
                </div>
              ) : (
                <div className="relative z-10 mt-1.5 h-[11px] w-[11px] flex-shrink-0 rounded-full border-2 border-primary bg-background" />
              )}

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-medium ${isInterviewRound ? 'text-amber-700 dark:text-amber-400' : isNote ? 'text-blue-700 dark:text-blue-400' : 'text-foreground'}`}>{label}</p>
                {editingEventId === event.id ? (
                  <Input
                    type="datetime-local"
                    value={editingDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="mt-1 h-6 text-[10px]"
                    autoFocus
                    onBlur={() => {
                      // Cancel if no confirm dialog open
                      if (!confirmOpen) setEditingEventId(null);
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleDateClick(event)}
                    className="mt-0.5 text-[10px] text-muted-foreground hover:text-foreground hover:underline"
                    title={`Click to edit date (${dateStr})`}
                  >
                    {formatRelativeDate(event.occurredAt)}
                    <span className="ml-1 opacity-60">({dateStr})</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation dialog for date changes */}
      <Dialog open={confirmOpen} onOpenChange={(open) => !open && handleCancel()}>
        <DialogContent showCloseButton={false} className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Change date?</DialogTitle>
            <DialogDescription>
              Are you sure you want to change this date?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
