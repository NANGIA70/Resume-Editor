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
import { MatchScoreBadge } from './match-score-badge';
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
  const acceptAllSuggestions = useTailoringStore((s) => s.acceptAllSuggestions);
  const rejectAllSuggestions = useTailoringStore((s) => s.rejectAllSuggestions);
  const toggleLatexDiff = useTailoringStore((s) => s.toggleLatexDiff);
  const showLatexDiff = useTailoringStore((s) => s.showLatexDiff);
  const intensity = useTailoringStore((s) => s.tailoringIntensity);
  const document = useResumeStore((s) => s.document);

  const hasRawLatex = !!(document as Record<string, unknown>).rawLatex;

  if (suggestions.length === 0) return null;

  return (
    <div
      className="flex items-center gap-2 border-b bg-slate-50 px-3 py-1.5 flex-wrap"
      data-testid="tailoring-toolbar"
    >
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

      <div className="ml-auto">
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
          {intensityLabels[intensity] ?? intensity}
        </span>
      </div>
    </div>
  );
}
