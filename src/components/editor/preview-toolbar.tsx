'use client';

/**
 * PreviewToolbar component
 *
 * Toolbar above the PDF preview iframe showing compile status
 * (spinning/checkmark/error), status text, and a download button.
 */

import { Loader2, CheckCircle2, AlertCircle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PreviewToolbarProps {
  isCompiling: boolean;
  error: string | null;
  pdfUrl: string | null;
  fileName: string;
}

export function PreviewToolbar({
  isCompiling,
  error,
  pdfUrl,
  fileName,
}: PreviewToolbarProps) {
  const handleDownload = () => {
    if (!pdfUrl) return;
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="flex h-10 items-center justify-between border-b bg-white px-3"
      data-testid="preview-toolbar"
    >
      <div className="flex items-center gap-2 text-sm">
        {isCompiling ? (
          <>
            <Loader2 className="size-4 animate-spin text-blue-600" />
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
  );
}
