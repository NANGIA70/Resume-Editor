'use client';

/**
 * TrackApplicationPrompt component
 *
 * A floating banner that appears after PDF download in the preview panel.
 * Shows "Track this application?" with company/role info and Track/Dismiss buttons.
 * Auto-dismisses after 15 seconds if no interaction.
 */

import { useEffect, useRef } from 'react';
import { Briefcase, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TrackApplicationPromptProps {
  companyName: string;
  roleTitle: string;
  resumeId: string;
  jdId: string | null;
  matchScore: number | null;
  onTrack: () => void;
  onDismiss: () => void;
}

export function TrackApplicationPrompt({
  companyName,
  roleTitle,
  onTrack,
  onDismiss,
}: TrackApplicationPromptProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-dismiss after 15 seconds
  useEffect(() => {
    timerRef.current = setTimeout(onDismiss, 15000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [onDismiss]);

  return (
    <div className="absolute bottom-4 left-4 right-4 z-20 animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-lg ring-1 ring-foreground/5">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Briefcase className="h-4 w-4 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">
            Track this application?
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {companyName} &mdash; {roleTitle}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Button size="sm" onClick={onTrack}>
            Track
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDismiss}
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
