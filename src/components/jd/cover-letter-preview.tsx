'use client';

/**
 * Cover Letter Preview
 *
 * Displays the generated cover letter content in an editable textarea.
 * User can edit the text and download as PDF.
 *
 * PDF flow:
 * 1. Import buildCoverLetterLatex to rebuild LaTeX with edited content
 * 2. POST the updated LaTeX to /api/cover-letter/pdf
 * 3. Receive PDF binary, trigger browser download
 */

import { useState, useCallback } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { buildCoverLetterLatex, type CoverLetterResult, type CoverLetterFormat } from '@/lib/ai/cover-letter-service';

interface CoverLetterPreviewProps {
  result: CoverLetterResult;
  /** User details needed to rebuild LaTeX when content is edited */
  userName: string;
  userEmail: string;
  userPhone: string;
  companyName: string;
  recipientName: string;
  onClose: () => void;
}

export function CoverLetterPreview({
  result,
  userName,
  userEmail,
  userPhone,
  companyName,
  recipientName,
  onClose,
}: CoverLetterPreviewProps) {
  const [content, setContent] = useState(result.content);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const formatLabel = result.format === 'table' ? 'Table Format' : 'Standard Prose';

  const handleDownloadPdf = useCallback(async () => {
    setDownloading(true);
    setDownloadError(null);

    try {
      // Rebuild LaTeX with the (potentially edited) content
      const latex = buildCoverLetterLatex(
        result.format,
        content,
        userName,
        userEmail,
        userPhone,
        companyName,
        recipientName,
      );

      const res = await fetch('/api/cover-letter/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latex }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || `PDF compilation failed (${res.status})`);
      }

      // Download the PDF
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cover-letter.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(false);
    }
  }, [content, result.format, userName, userEmail, userPhone, companyName, recipientName]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            Cover Letter Preview
          </h2>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {formatLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {downloadError && (
            <span className="text-sm text-destructive">{downloadError}</span>
          )}
          <Button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="gap-2"
          >
            {downloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Compiling PDF...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PDF
              </>
            )}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="flex flex-1 flex-col overflow-hidden p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          Edit the cover letter content below. Changes will be reflected in the downloaded PDF.
        </p>
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="flex-1 resize-none font-mono text-sm leading-relaxed"
          style={{ minHeight: '400px', fieldSizing: 'fixed' }}
        />
      </div>
    </div>
  );
}
