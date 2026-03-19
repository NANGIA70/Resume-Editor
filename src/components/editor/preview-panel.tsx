'use client';

/**
 * PreviewPanel component
 *
 * Right panel with iframe PDF preview, loading state, and error display.
 * Uses useDebouncedCompile to automatically compile the resume document
 * after 800ms of inactivity. When LaTeX diff toggle is on, shows the
 * LatexDiffView below the PDF preview.
 */

import { useParams } from 'next/navigation';
import { useResumeStore } from '@/lib/store/resume-store';
import { useTailoringStore } from '@/lib/store/tailoring-store';
import { useDebouncedCompile } from '@/hooks/use-debounced-compile';
import { LatexDiffView } from '@/components/tailoring/latex-diff-view';
import { PreviewToolbar } from './preview-toolbar';

export function PreviewPanel() {
  const params = useParams<{ id: string }>();
  const resumeId = params?.id ?? null;

  const document = useResumeStore((s) => s.document);
  const showLatexDiff = useTailoringStore((s) => s.showLatexDiff);
  const originalRawLatex = useTailoringStore((s) => s.originalRawLatex);
  const currentJd = useTailoringStore((s) => s.currentJd);
  const matchScore = useTailoringStore((s) => s.matchScore);
  const { pdfUrl, isCompiling, error } = useDebouncedCompile(document);

  const fileName = `${document.metadata.firstName || 'Resume'}_${document.metadata.lastName || ''}_Resume.pdf`.replace(/\s+/g, '_');

  // For LaTeX diff, we need the current rawLatex from the document (modified by accepted suggestions)
  // and the original rawLatex captured before tailoring started
  const rawLatex = (document as unknown as Record<string, unknown>).rawLatex as string | undefined;

  return (
    <div className="flex h-full flex-col" data-testid="preview-panel">
      <PreviewToolbar
        isCompiling={isCompiling}
        error={error}
        pdfUrl={pdfUrl}
        fileName={fileName}
        jdCompanyName={currentJd?.companyName ?? null}
        jdRoleTitle={currentJd?.roleTitle ?? null}
        resumeId={resumeId ?? null}
        jdId={currentJd?.id ?? null}
        matchScore={matchScore?.overall ?? null}
      />
      <div className="flex-1 overflow-auto bg-muted">
        {error ? (
          <div className="flex h-full items-center justify-center p-4">
            <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-800/50 dark:bg-red-950/30 p-4 text-center">
              <p className="text-sm font-medium text-red-700 dark:text-red-400">Compilation Error</p>
              <p className="mt-1 text-xs text-red-600 dark:text-red-300">{error}</p>
            </div>
          </div>
        ) : pdfUrl ? (
          <iframe
            src={pdfUrl}
            className={showLatexDiff && rawLatex ? 'h-1/2 w-full border-0' : 'h-full w-full border-0'}
            title="Resume Preview"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <div className="text-center text-muted-foreground">
              {isCompiling ? (
                <>
                  <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
                  <p className="text-sm">Compiling preview...</p>
                </>
              ) : (
                <p className="text-sm">Preview will appear here</p>
              )}
            </div>
          </div>
        )}
        {showLatexDiff && rawLatex && (
          <div className="border-t p-2">
            <LatexDiffView
              originalLatex={originalRawLatex || rawLatex}
              modifiedLatex={rawLatex}
            />
          </div>
        )}
      </div>
    </div>
  );
}
