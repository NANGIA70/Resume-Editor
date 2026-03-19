'use client';

/**
 * PreviewToolbar component
 *
 * Toolbar above the PDF preview iframe showing compile status
 * (spinning/checkmark/error), status text, and a download button.
 *
 * After PDF download, shows a "Track this application?" prompt
 * if JD company/role info is available.
 */

import { useState, useCallback } from 'react';
import { Loader2, CheckCircle2, AlertCircle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TrackApplicationPrompt } from '@/components/applications/track-application-prompt';
import { CreateApplicationDialog } from '@/components/applications/create-application-dialog';

interface PreviewToolbarProps {
  isCompiling: boolean;
  error: string | null;
  pdfUrl: string | null;
  fileName: string;
  /** JD-derived company name (null if no JD or not analyzed) */
  jdCompanyName?: string | null;
  /** JD-derived role title (null if no JD or not analyzed) */
  jdRoleTitle?: string | null;
  /** Resume ID for linking to application */
  resumeId?: string | null;
  /** JD ID for linking to application */
  jdId?: string | null;
  /** Match score from tailoring */
  matchScore?: number | null;
}

export function PreviewToolbar({
  isCompiling,
  error,
  pdfUrl,
  fileName,
  jdCompanyName,
  jdRoleTitle,
  resumeId,
  jdId,
  matchScore,
}: PreviewToolbarProps) {
  const [showTrackPrompt, setShowTrackPrompt] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const handleDownload = () => {
    if (!pdfUrl) return;
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Show track prompt if JD has company/role info
    if (jdCompanyName && jdRoleTitle) {
      setShowTrackPrompt(true);
    }
  };

  const handleTrack = useCallback(() => {
    setShowTrackPrompt(false);
    setShowCreateDialog(true);
  }, []);

  const handleDismiss = useCallback(() => {
    setShowTrackPrompt(false);
  }, []);

  return (
    <>
      <div
        className="flex h-10 items-center justify-between border-b bg-card px-3"
        data-testid="preview-toolbar"
      >
        <div className="flex items-center gap-2 text-sm">
          {isCompiling ? (
            <>
              <Loader2 className="size-4 animate-spin text-primary" />
              <span className="text-muted-foreground">Compiling...</span>
            </>
          ) : error ? (
            <>
              <AlertCircle className="size-4 text-red-500" />
              <span className="max-w-[200px] truncate text-red-600" title={error}>
                {error}
              </span>
            </>
          ) : pdfUrl ? (
            <>
              <CheckCircle2 className="size-4 text-green-600" />
              <span className="text-muted-foreground">Preview ready</span>
            </>
          ) : (
            <span className="text-muted-foreground">Waiting for changes...</span>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleDownload}
          disabled={!pdfUrl || isCompiling}
          title="Download PDF"
        >
          <Download className="size-4" />
          <span className="ml-1">Download</span>
        </Button>
      </div>

      {/* Post-download tracking prompt */}
      {showTrackPrompt && jdCompanyName && jdRoleTitle && (
        <TrackApplicationPrompt
          companyName={jdCompanyName}
          roleTitle={jdRoleTitle}
          resumeId={resumeId ?? ''}
          jdId={jdId ?? null}
          matchScore={matchScore ?? null}
          onTrack={handleTrack}
          onDismiss={handleDismiss}
        />
      )}

      {/* Create application dialog (opened from track prompt) */}
      <CreateApplicationDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        defaultStatus="applied"
        prefill={{
          companyName: jdCompanyName ?? undefined,
          roleTitle: jdRoleTitle ?? undefined,
          resumeId: resumeId ?? undefined,
          jdId: jdId ?? undefined,
          matchScore: matchScore ?? undefined,
        }}
      />
    </>
  );
}
