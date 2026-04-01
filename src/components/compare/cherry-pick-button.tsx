'use client';

/**
 * CherryPickButton component
 *
 * Small icon button that appears on hover of a diff row.
 * Copies a bullet from one resume to the other.
 * Shows ArrowLeft or ArrowRight based on direction.
 */

import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';

interface CherryPickButtonProps {
  direction: 'left-to-right' | 'right-to-left';
  onClick: () => void;
  loading?: boolean;
}

export function CherryPickButton({
  direction,
  onClick,
  loading = false,
}: CherryPickButtonProps) {
  const Icon = direction === 'left-to-right' ? ArrowRight : ArrowLeft;
  const label =
    direction === 'left-to-right'
      ? 'Copy to right resume'
      : 'Copy to left resume';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      title={label}
      aria-label={label}
      className="flex h-6 w-6 items-center justify-center rounded-md border border-border bg-background text-muted-foreground opacity-0 shadow-sm transition-all hover:bg-accent hover:text-accent-foreground group-hover:opacity-100 disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Icon className="h-3 w-3" />
      )}
    </button>
  );
}
