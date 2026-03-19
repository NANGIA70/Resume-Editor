'use client';

/**
 * EmptyBoardOverlay component
 *
 * Centered overlay shown when the kanban board has no applications.
 * Displays a kanban icon, heading, description, and a "New Application"
 * button that triggers the create flow.
 */

import { Kanban } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyBoardOverlayProps {
  onNewApplication: () => void;
}

export function EmptyBoardOverlay({ onNewApplication }: EmptyBoardOverlayProps) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
      <div className="flex max-w-sm flex-col items-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <Kanban className="h-10 w-10 text-muted-foreground/50" />
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-foreground">
            Start tracking your applications
          </h3>
          <p className="text-sm text-muted-foreground">
            Add your first application to visualize your job search pipeline from saved to offer.
          </p>
        </div>
        <Button onClick={onNewApplication} className="mt-1">
          New Application
        </Button>
      </div>
    </div>
  );
}
