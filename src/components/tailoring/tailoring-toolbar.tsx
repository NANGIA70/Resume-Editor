'use client';

/**
 * TailoringToolbar component
 *
 * Horizontal toolbar shown at the top of the editor when tailoring is active.
 * Contains: MatchScoreBadge, Accept All, Reject All, Re-tailor button,
 * LaTeX diff toggle, and intensity level display.
 */

import { useRouter } from 'next/navigation';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { useResumeStore } from '@/lib/store/resume-store';
import { useAnalysisStore } from '@/lib/store/analysis-store';
import { MatchScoreBadge } from './match-score-badge';
import { ATSScoreBadge } from '@/components/analysis/ats-score-badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const intensityLabels: Record<string, string> = {
  keyword: 'Keyword',
  minor: 'Minor',
  balanced: 'Balanced',
  restart: 'Restart',
};

export function TailoringToolbar() {
  const router = useRouter();
  const suggestions = useTailoringStore((s) => s.suggestions);
  const isTailoring = useTailoringStore((s) => s.isTailoring);
  const tailoringError = useTailoringStore((s) => s.tailoringError);
  const acceptAllSuggestions = useTailoringStore((s) => s.acceptAllSuggestions);
  const rejectAllSuggestions = useTailoringStore((s) => s.rejectAllSuggestions);
  const clearTailoring = useTailoringStore((s) => s.clearTailoring);
  const toggleLatexDiff = useTailoringStore((s) => s.toggleLatexDiff);
  const showLatexDiff = useTailoringStore((s) => s.showLatexDiff);
  const intensity = useTailoringStore((s) => s.tailoringIntensity);
  const document = useResumeStore((s) => s.document);
  const atsResult = useAnalysisStore((s) => s.atsResult);

  const hasRawLatex = typeof (document as unknown as Record<string, unknown>).rawLatex === 'string';

  // Debug: trace toolbar rendering
  console.log('[TailoringToolbar] render: suggestions=%d, isTailoring=%s, error=%s',
    suggestions.length, isTailoring, tailoringError);

  // Show loading state when tailoring is in progress
  if (isTailoring) {
    return (
      <div
        className="flex items-center gap-2 border-b bg-primary/10 px-3 py-1.5"
        data-testid="tailoring-toolbar-loading"
      >
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
        <span className="text-xs font-medium text-primary">
          Tailoring in progress...
        </span>
        <span className="inline-flex items-center rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
          {intensityLabels[intensity] ?? intensity}
        </span>
      </div>
    );
  }

  // Show error state
  if (tailoringError) {
    return (
      <div
        className="flex items-center gap-2 border-b bg-red-50 dark:bg-red-900/20 px-3 py-1.5"
        data-testid="tailoring-toolbar-error"
      >
        <span className="text-xs font-medium text-red-700 dark:text-red-400">
          Tailoring failed: {tailoringError}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/jd')}
          className="text-xs text-red-700"
        >
          Re-try
        </Button>
      </div>
    );
  }

  if (suggestions.length === 0) return null;

  return (
    <div
      className="flex items-center gap-2 border-b bg-muted/50 px-3 py-1.5 flex-wrap"
      data-testid="tailoring-toolbar"
    >
      {atsResult && <ATSScoreBadge result={atsResult} />}
      <MatchScoreBadge />

      <Separator orientation="vertical" className="mx-1 h-5" />

      <Button
        variant="ghost"
        size="sm"
        onClick={() => acceptAllSuggestions()}
        aria-label="Accept All"
        className="text-xs"
      >
        Accept All
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => rejectAllSuggestions()}
        aria-label="Reject All"
        className="text-xs"
      >
        Reject All
      </Button>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push('/jd')}
        aria-label="Re-tailor"
        className="text-xs"
      >
        Re-tailor
      </Button>

      {hasRawLatex && (
        <Button
          variant={showLatexDiff ? 'default' : 'ghost'}
          size="sm"
          onClick={() => toggleLatexDiff()}
          aria-label="LaTeX Diff"
          className="text-xs"
        >
          LaTeX Diff
        </Button>
      )}

      <Separator orientation="vertical" className="mx-1 h-5" />

      <Button
        variant="ghost"
        size="sm"
        onClick={() => clearTailoring()}
        aria-label="Done Reviewing"
        className="text-xs text-muted-foreground hover:text-destructive"
      >
        Done Reviewing
      </Button>

      <div className="ml-auto">
        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {intensityLabels[intensity] ?? intensity}
        </span>
      </div>
    </div>
  );
}
