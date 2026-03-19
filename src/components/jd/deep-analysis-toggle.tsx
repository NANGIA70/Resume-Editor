'use client';

/**
 * DeepAnalysisToggle - Toggle switch to enable/disable deep analysis mode.
 *
 * Shows a card with label, description, and a custom toggle switch.
 * When enabled, the multi-persona AI pipeline runs before standard tailoring.
 */

import { cn } from '@/lib/utils';

export interface DeepAnalysisToggleProps {
  /** Whether deep analysis is currently enabled */
  enabled: boolean;
  /** Callback when the toggle state changes */
  onChange: (enabled: boolean) => void;
}

export function DeepAnalysisToggle({
  enabled,
  onChange,
}: DeepAnalysisToggleProps) {
  return (
    <div
      className="flex items-center justify-between rounded-lg border border-border bg-card p-4"
      data-testid="deep-analysis-toggle"
    >
      {/* Left: Label + description */}
      <div className="mr-4">
        <span className="text-sm font-medium text-foreground">
          Deep Analysis
        </span>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Multi-perspective AI review for richer suggestions. Takes ~30s longer.
        </p>
      </div>

      {/* Right: Toggle switch */}
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Toggle deep analysis"
        onClick={() => onChange(!enabled)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200',
          enabled ? 'bg-primary' : 'bg-muted'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
            enabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
          )}
        />
      </button>
    </div>
  );
}
