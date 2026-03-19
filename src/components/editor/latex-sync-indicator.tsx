'use client';

/**
 * LatexSyncIndicator - Shows a subtle "Syncing formatting..." indicator
 * while Claude is processing a rawLatex patch request.
 *
 * Only visible when isSyncing is true. Rendered next to the SaveIndicator
 * in the editor header.
 */

interface LatexSyncIndicatorProps {
  syncing: boolean;
}

export function LatexSyncIndicator({ syncing }: LatexSyncIndicatorProps) {
  if (!syncing) return null;

  return (
    <div
      className="flex items-center gap-1.5 text-xs transition-opacity duration-300"
      role="status"
      aria-live="polite"
    >
      <span className="inline-block h-3 w-3 animate-spin rounded-full border-[1.5px] border-brand/30 border-t-brand" />
      <span className="text-muted-foreground">Syncing formatting...</span>
    </div>
  );
}
